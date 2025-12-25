/**
 * Cycle Service
 *
 * Recruiting cycle/period functions.
 * Handles semester-based filtering and cycle detection.
 */
import { supabase } from './supabaseClient'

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
