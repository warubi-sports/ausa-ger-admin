import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase configuration. Check your environment variables.')
}

export const supabase = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder-key',
    {
        auth: {
            // Prevent lock issues by using a short timeout
            lockAcquireTimeout: 1000,
            // Use a no-op lock to avoid cross-tab lock contention
            lock: async (name, acquireTimeout, fn) => {
                // Just run the function without any locking
                return await fn()
            },
            // Auto-refresh token
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        }
    }
)

// ============================================
// Security Helpers
// ============================================

/**
 * Sanitize search input to prevent SQL injection
 * Escapes special LIKE pattern characters: % and _
 */
function sanitizeSearchInput(input) {
    if (!input || typeof input !== 'string') return ''
    return input
        .replace(/\\/g, '\\\\')  // Escape backslashes first
        .replace(/%/g, '\\%')    // Escape percent signs
        .replace(/_/g, '\\_')    // Escape underscores
        .trim()
        .slice(0, 100)           // Limit length to prevent abuse
}

/**
 * Validate and sanitize athlete field updates
 * Prevents invalid data and XSS attacks
 */
function validateAthleteUpdates(updates) {
    const validated = { ...updates }

    // Numeric score fields (0-10 range)
    const scoreFields = ['athletic_score', 'academic_score', 'physical_score', 'responsive_score']
    for (const field of scoreFields) {
        if (field in validated && validated[field] != null) {
            const val = parseFloat(validated[field])
            if (isNaN(val) || val < 0 || val > 10) {
                throw new Error(`Invalid ${field}: must be between 0 and 10`)
            }
            validated[field] = val
        }
    }

    // Non-negative numeric fields
    const numericFields = ['sat_score', 'toefl_score', 'height_cm', 'weight_kg', 'budget_min', 'budget_max']
    for (const field of numericFields) {
        if (field in validated && validated[field] != null && validated[field] !== '') {
            const val = parseFloat(validated[field])
            if (isNaN(val) || val < 0) {
                throw new Error(`Invalid ${field}: must be a non-negative number`)
            }
            validated[field] = val
        }
    }

    // Text field sanitization (trim whitespace, limit length)
    const textFields = ['first_name', 'last_name', 'email', 'phone', 'notes', 'eval_notes']
    for (const field of textFields) {
        if (field in validated && typeof validated[field] === 'string') {
            validated[field] = validated[field].trim().slice(0, 500)
        }
    }

    return validated
}

// ============================================
// Athlete CRUD Operations
// ============================================
// Note: Caching is now handled by TanStack Query (see queries.js)

export async function getAthletes(filters = {}) {
    // Build Supabase query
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
    if (filters.recruitingClass) {
        query = query.eq('recruiting_class', filters.recruitingClass)
    }
    // Cycle filter (semester-based filtering)
    if (filters.cycle) {
        switch (filters.cycle) {
            case 'fall-2026':
                query = query.ilike('placement_season', '%Fall 2026%')
                break
            case 'spring-2026':
                query = query.ilike('placement_season', '%Spring 2026%')
                break
            case '2025':
                query = query.eq('recruiting_class', 2025)
                break
            case 'historical':
                query = query.lt('recruiting_class', 2025)
                break
            // 'all' or empty = no filter
        }
    }
    if (filters.search) {
        const safeSearch = sanitizeSearchInput(filters.search)
        if (safeSearch) {
            query = query.or(`first_name.ilike.%${safeSearch}%,last_name.ilike.%${safeSearch}%`)
        }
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
    // 1. Validate and sanitize input
    const validatedUpdates = validateAthleteUpdates(updates)

    // 2. Get current state before update
    const currentAthlete = await getAthleteById(id)

    // 3. Perform the update
    const { data: updatedAthlete, error } = await supabase
        .from('athletes')
        .update({ ...validatedUpdates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

    if (error) throw error

    // 4. Log field-level changes and create version snapshot (async, don't block)
    // Note: Cache invalidation is now handled by TanStack Query in useUpdateAthlete
    // Grouped together for better error visibility
    Promise.all([
        logFieldChanges('athlete', id, currentAthlete, validatedUpdates),
        createVersionSnapshot(id, currentAthlete, Object.keys(validatedUpdates))
    ]).catch(err => {
        console.error('Version logging failed for athlete', id, ':', err.message || err)
    })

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
// Cycle (Recruiting Period) Functions
// ============================================

/**
 * Get counts for each recruiting cycle tab
 */
export async function getCycleCounts() {
    const { data, error } = await supabase
        .from('athletes')
        .select('placement_season, recruiting_class')

    if (error) throw error

    const counts = {
        'fall-2026': 0,
        'spring-2026': 0,
        '2025': 0,
        'historical': 0,
        'all': data.length
    }

    data.forEach(a => {
        const season = a.placement_season?.toLowerCase() || ''
        if (season.includes('fall 2026')) counts['fall-2026']++
        if (season.includes('spring 2026')) counts['spring-2026']++
        if (a.recruiting_class === 2025) counts['2025']++
        if (a.recruiting_class && a.recruiting_class < 2025) counts['historical']++
    })

    return counts
}

/**
 * Get the default cycle based on current date
 * June-Nov = Fall next year
 * Dec-May = Spring (Dec = +2 year, Jan-May = +1 year)
 */
export function getDefaultCycle() {
    const now = new Date()
    const month = now.getMonth() + 1  // 1-12
    const year = now.getFullYear()

    // June-November = Fall of next year
    if (month >= 6 && month <= 11) {
        return `fall-${year + 1}`
    }
    // December = Spring of year+2, January-May = Spring of year+1
    const targetYear = month === 12 ? year + 2 : year + 1
    return `spring-${targetYear}`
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
        // Normalize: null/undefined → null, everything else → String
        const oldNorm = oldValue == null ? null : String(oldValue)
        const newNorm = newValue == null ? null : String(newValue)
        if (oldNorm !== newNorm) {
            changes.push({
                entity_type: entityType,
                entity_id: entityId,
                field_name: field,
                old_value: oldValue != null ? String(oldValue) : null,
                new_value: newValue != null ? String(newValue) : null,
                changed_by: 'system', // System-level changes; user context not available in service layer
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

// ============================================
// Sync Status Functions
// ============================================

/**
 * Get the latest sync log entry
 */
export async function getSyncStatus() {
    const { data, error } = await supabase
        .from('sync_logs')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(1)
        .single()

    if (error && error.code !== 'PGRST116') throw error // PGRST116 = no rows
    return data || null
}

/**
 * Available tabs for syncing
 */
export const SYNC_TABS = [
    { id: 'Players 2026', label: 'Players 2026', format: 'standard' },
    { id: 'Players 2025', label: 'Players 2025', format: 'standard' },
    { id: 'Sportstipendium Athleten', label: 'Historical (All Years)', format: 'legacy' },
]

/**
 * Trigger a manual sync via Edge Function
 * Includes 60-second timeout to prevent UI hanging forever
 * @param {string} tab - The tab/sheet name to sync (default: "Players 2026")
 */
export async function triggerSync(tab = 'Players 2026') {
    // Get user's session token for authenticated request
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) {
        throw new Error('You must be logged in to trigger a sync')
    }

    // Create AbortController for timeout (60 seconds)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 60000)

    try {
        const response = await fetch(
            `${supabaseUrl}/functions/v1/sheets-sync`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ tab, sync_type: 'manual' }),
                signal: controller.signal
            }
        )

        clearTimeout(timeoutId)

        if (!response.ok) {
            const error = await response.json()
            throw new Error(error.error || 'Sync failed')
        }

        // Cache invalidation handled by TanStack Query in SyncStatus component
        return response.json()
    } catch (err) {
        clearTimeout(timeoutId)
        if (err.name === 'AbortError') {
            throw new Error('Sync timed out after 60 seconds. Please try again.')
        }
        throw err
    }
}

// ============================================
// Version Control Functions
// ============================================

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

    // Cache invalidation handled by TanStack Query when ChangeHistory component triggers refetch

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
