import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log('[Supabase] Initializing...')
console.log('[Supabase] URL defined:', !!supabaseUrl)
console.log('[Supabase] Key defined:', !!supabaseAnonKey)

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('[Supabase] Missing configuration. Check your environment variables.')
}

console.log('[Supabase] Creating client...')
export const supabase = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder-key',
    {
        auth: {
            // Prevent indefinite lock waiting - timeout after 5 seconds
            lockAcquireTimeout: 5000,
            // Prevent lock issues by using a simpler storage approach
            storageKey: 'sb-auth-token',
            // Auto-refresh token
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        }
    }
)
console.log('[Supabase] Client created:', !!supabase)

// ============================================
// Athlete CRUD Operations
// ============================================

export async function getAthletes(filters = {}) {
    let query = supabase
        .from('athletes')
        .select('*')
        .order('athlete_id', { ascending: true })

    if (filters.sport) {
        query = query.eq('sport', filters.sport)
    }
    if (filters.status) {
        query = query.eq('process_status', filters.status)
    }
    if (filters.search) {
        query = query.or(`first_name.ilike.%${filters.search}%,last_name.ilike.%${filters.search}%`)
    }

    const { data, error } = await query
    if (error) throw error
    return data
}

export async function getAthleteById(id) {
    const { data, error } = await supabase
        .from('athletes')
        .select('*')
        .eq('id', id)
        .single()

    if (error) throw error
    return data
}

export async function updateAthlete(id, updates) {
    // 1. Get current state before update
    const currentAthlete = await getAthleteById(id)

    // 2. Perform the update
    const { data: updatedAthlete, error } = await supabase
        .from('athletes')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

    if (error) throw error

    // 3. Log field-level changes (async, don't block)
    logFieldChanges('athlete', id, currentAthlete, updates).catch(console.error)

    // 4. Create version snapshot
    createVersionSnapshot(id, currentAthlete, Object.keys(updates)).catch(console.error)

    return updatedAthlete
}

export async function getAthleteStats() {
    const { data, error } = await supabase
        .from('athletes')
        .select('sport, process_status, gender')

    if (error) throw error

    const stats = {
        total: data.length,
        bySport: {},
        byStatus: {},
        byGender: {}
    }

    data.forEach(a => {
        stats.bySport[a.sport] = (stats.bySport[a.sport] || 0) + 1
        stats.byStatus[a.process_status] = (stats.byStatus[a.process_status] || 0) + 1
        stats.byGender[a.gender] = (stats.byGender[a.gender] || 0) + 1
    })

    return stats
}

// ============================================
// Version Control Functions
// ============================================

/**
 * Log individual field changes to change_history table
 */
async function logFieldChanges(entityType, entityId, oldData, updates) {
    const changes = []

    for (const [field, newValue] of Object.entries(updates)) {
        // Skip system fields
        if (field === 'updated_at') continue

        const oldValue = oldData[field]
        // Only log if value actually changed
        if (String(oldValue ?? '') !== String(newValue ?? '')) {
            changes.push({
                entity_type: entityType,
                entity_id: entityId,
                field_name: field,
                old_value: oldValue != null ? String(oldValue) : null,
                new_value: newValue != null ? String(newValue) : null,
                changed_by: 'system', // TODO: Replace with actual user when auth is added
            })
        }
    }

    if (changes.length > 0) {
        await supabase.from('change_history').insert(changes)
    }
}

/**
 * Create a full snapshot of the athlete for restoration
 */
async function createVersionSnapshot(athleteId, athleteData, changedFields) {
    // Get current max version number
    const { data: versions } = await supabase
        .from('athlete_versions')
        .select('version_number')
        .eq('athlete_id', athleteId)
        .order('version_number', { ascending: false })
        .limit(1)

    const nextVersion = (versions?.[0]?.version_number ?? 0) + 1

    // Create change summary
    const summary = changedFields
        .filter(f => f !== 'updated_at')
        .join(', ')

    await supabase.from('athlete_versions').insert({
        athlete_id: athleteId,
        version_number: nextVersion,
        snapshot: athleteData,
        change_summary: `Updated: ${summary}`,
        created_by: 'system',
    })
}

/**
 * Get field-level change history for an athlete
 */
export async function getChangeHistory(athleteId, limit = 50) {
    const { data, error } = await supabase
        .from('change_history')
        .select('*')
        .eq('entity_id', athleteId)
        .eq('entity_type', 'athlete')
        .order('changed_at', { ascending: false })
        .limit(limit)

    if (error) throw error
    return data || []
}

/**
 * Get all version snapshots for side-by-side comparison
 */
export async function getVersionSnapshots(athleteId) {
    const { data, error } = await supabase
        .from('athlete_versions')
        .select('*')
        .eq('athlete_id', athleteId)
        .order('version_number', { ascending: false })

    if (error) throw error
    return data || []
}

/**
 * Restore an athlete to a previous version
 */
export async function restoreToVersion(athleteId, versionId) {
    // Get the version to restore
    const { data: version, error: fetchError } = await supabase
        .from('athlete_versions')
        .select('snapshot')
        .eq('id', versionId)
        .single()

    if (fetchError) throw fetchError

    // Extract restorable fields (exclude system fields)
    const snapshot = version.snapshot
    const { id, created_at, updated_at, full_name, ...restorableFields } = snapshot

    // Update the athlete with the snapshot data
    const { data: restored, error: updateError } = await supabase
        .from('athletes')
        .update({ ...restorableFields, updated_at: new Date().toISOString() })
        .eq('id', athleteId)
        .select()
        .single()

    if (updateError) throw updateError

    // Log the restoration in change history
    await supabase.from('change_history').insert({
        entity_type: 'athlete',
        entity_id: athleteId,
        field_name: '_restoration',
        old_value: null,
        new_value: `Restored to version ${version.snapshot.version_number || 'previous'}`,
        changed_by: 'system',
    })

    return restored
}
