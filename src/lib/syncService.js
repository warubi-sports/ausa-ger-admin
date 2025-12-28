/**
 * Sync Service
 *
 * Google Sheets sync operations.
 * Handles sync status, triggers, and tab configuration.
 */
import { supabase, supabaseUrl } from './supabaseClient'

/**
 * Available tabs for syncing
 */
export const SYNC_TABS = [
    { id: 'Kopie von Players 2026', label: 'Players 2026', format: 'standard' },
    { id: 'Players 2025', label: 'Players 2025', format: 'standard' },
    { id: 'Sportstipendium Athleten', label: 'Historical (All Years)', format: 'legacy' },
]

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
 * Trigger a manual sync via Edge Function
 * Includes 60-second timeout to prevent UI hanging forever
 * @param {string} tab - The tab/sheet name to sync (default: "Players 2026")
 */
export async function triggerSync(tab = 'Kopie von Players 2026') {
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

        return response.json()
    } catch (err) {
        clearTimeout(timeoutId)
        if (err.name === 'AbortError') {
            throw new Error('Sync timed out after 60 seconds. Please try again.')
        }
        throw err
    }
}
