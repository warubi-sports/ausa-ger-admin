/**
 * Stats Summary
 *
 * Utilities for generating human-readable summaries from stats data.
 */

/**
 * Generate summary text from seasons data
 * @param {Array} seasons - Array of season objects
 * @param {'home'|'college'} type - Type of stats
 * @returns {string} - Formatted summary string
 */
export function generateStatsSummary(seasons, type = 'home') {
    if (!seasons || seasons.length === 0) return ''

    const totalGames = seasons.reduce((sum, s) => sum + (s.gamesPlayed || s.gamesTotal || 0), 0)
    const totalGoals = seasons.reduce((sum, s) => sum + (s.goals || 0), 0)
    const totalAssists = seasons.reduce((sum, s) => sum + (s.assists || 0), 0)

    if (type === 'college') {
        const totalStarts = seasons.reduce((sum, s) => sum + (s.gamesStarted || 0), 0)
        return `${seasons.length} seasons: ${totalGames} GP, ${totalStarts} GS, ${totalGoals} G, ${totalAssists} A`
    }

    return `${seasons.length} seasons: ${totalGames} games, ${totalGoals} goals, ${totalAssists} assists`
}
