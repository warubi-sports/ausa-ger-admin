/**
 * Version Service
 *
 * Version control for athlete records.
 * Handles change history, snapshots, and restoration.
 */
import { supabase } from './supabaseClient'

/**
 * Log individual field changes to change_history table
 */
export async function logFieldChanges(entityType, entityId, oldData, updates) {
    const changes = []

    for (const [field, newValue] of Object.entries(updates)) {
        if (field === 'updated_at') continue

        const oldValue = oldData[field]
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
                changed_by: 'system',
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
export async function createVersionSnapshot(athleteId, athleteData, changedFields) {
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
    const { id: _id, created_at: _created_at, updated_at: _updated_at, full_name: _full_name, ...restorableFields } = snapshot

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
