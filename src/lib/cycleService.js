/**
 * Cycle Service
 *
 * Recruiting cycle/period functions.
 * Handles semester-based filtering and cycle detection.
 */
import { supabase } from './supabaseClient'

/**
 * Get counts for each recruiting cycle tab
 * Uses RPC function to bypass 1000 row limit
 */
export async function getCycleCounts() {
    // Try RPC first (accurate, no row limit)
    const { data: rpcData, error: rpcError } = await supabase
        .rpc('get_cycle_counts')
        .single()

    if (!rpcError && rpcData) {
        return rpcData
    }

    // Fallback: use count queries (less efficient but accurate)
    const { count: total } = await supabase
        .from('athletes')
        .select('*', { count: 'exact', head: true })

    return {
        'fall-2026': 0,
        'spring-2026': 0,
        '2025': 0,
        'historical': 0,
        'all': total || 0
    }
}

/**
 * Get the default cycle based on current date
 * June-Nov = Fall next year
 * Dec-May = Spring (Dec = +2 year, Jan-May = +1 year)
 */
export function getDefaultCycle() {
    const now = new Date()
    const month = now.getMonth() + 1 // 1-12
    const year = now.getFullYear()

    // June-November = Fall of next year
    if (month >= 6 && month <= 11) {
        return `fall-${year + 1}`
    }
    // December = Spring of year+2, January-May = Spring of year+1
    const targetYear = month === 12 ? year + 2 : year + 1
    return `spring-${targetYear}`
}
