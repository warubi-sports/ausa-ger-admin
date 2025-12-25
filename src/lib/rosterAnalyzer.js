/**
 * Roster Analyzer
 *
 * Generates actionable insights from the athlete roster.
 * No API calls - all computed locally for instant results.
 */

import { daysSinceUpdate, isActiveStatus } from './riskAnalyzer'

/**
 * Generate roster insights (computed locally, no API call)
 * @param {Array} athletes - Array of athlete records
 * @returns {Array<{type: string, priority: string, message: string, filter: object}>}
 */
export function generateRosterInsights(athletes) {
    const insights = []

    // 1. Stale profiles count
    const staleCount = athletes.filter(a => {
        const days = daysSinceUpdate(a)
        return isActiveStatus(a.process_status) && days >= 14
    }).length
    if (staleCount > 0) {
        insights.push({
            type: 'stale',
            priority: 'high',
            message: `${staleCount} athlete${staleCount > 1 ? 's' : ''} need${staleCount === 1 ? 's' : ''} attention - no updates in 14+ days`,
            filter: { stale: true }
        })
    }

    // 2. Ready but not promoted
    const readyCount = athletes.filter(a =>
        a.process_status?.toLowerCase() === 'ready to promote'
    ).length
    if (readyCount > 0) {
        insights.push({
            type: 'ready',
            priority: 'medium',
            message: `${readyCount} athlete${readyCount > 1 ? 's' : ''} ready to promote to coaches`,
            filter: { status: 'ready to promote' }
        })
    }

    // 3. D1 candidates in early stages
    const d1InProgress = athletes.filter(a => {
        const status = a.process_status?.toLowerCase()
        return (a.pred_ncaa_d1 === 'Yes' || a.athletic_score >= 8) &&
            (status === 'new' || status === 'building profile')
    }).length
    if (d1InProgress > 0) {
        insights.push({
            type: 'd1',
            priority: 'medium',
            message: `${d1InProgress} potential D1 candidate${d1InProgress > 1 ? 's' : ''} still in early pipeline`,
            filter: { division: 'D1', early: true }
        })
    }

    // 4. Missing videos
    const noVideoCount = athletes.filter(a => {
        const status = a.process_status?.toLowerCase()
        return !a.highlight_video_url &&
            (status === 'building profile' || status === 'ready to promote')
    }).length
    if (noVideoCount > 0) {
        insights.push({
            type: 'video',
            priority: 'medium',
            message: `${noVideoCount} athlete${noVideoCount > 1 ? 's' : ''} missing highlight video`,
            filter: { noVideo: true }
        })
    }

    // 5. Academic concerns
    const academicRisk = athletes.filter(a => {
        const sat = parseInt(a.sat_score) || 0
        return sat > 0 && sat < 900
    }).length
    if (academicRisk > 0) {
        insights.push({
            type: 'academic',
            priority: 'high',
            message: `${academicRisk} athlete${academicRisk > 1 ? 's' : ''} with academic eligibility concerns`,
            filter: { academicRisk: true }
        })
    }

    // 6. Total in active pipeline
    const activeCount = athletes.filter(a => isActiveStatus(a.process_status)).length
    if (activeCount > 0) {
        insights.push({
            type: 'active',
            priority: 'low',
            message: `${activeCount} active athlete${activeCount > 1 ? 's' : ''} in pipeline`,
            filter: { active: true }
        })
    }

    // Sort by priority
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    return insights.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
}
