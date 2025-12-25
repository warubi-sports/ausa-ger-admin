/**
 * Risk Analyzer
 *
 * Automatic early warning system for athlete profiles.
 * Calculates risk flags based on profile completeness, staleness, and academic status.
 */

/**
 * Calculate days since last update
 */
export function daysSinceUpdate(athlete) {
    if (!athlete.updated_at) return Infinity
    const updated = new Date(athlete.updated_at)
    const now = new Date()
    return Math.floor((now - updated) / (1000 * 60 * 60 * 24))
}

/**
 * Check if athlete is in active pipeline stages
 */
export function isActiveStatus(status) {
    const activeStatuses = [
        'new',
        'building profile',
        'ready to promote',
        'in conversation',
        'offer received'
    ]
    return activeStatuses.includes(status?.toLowerCase())
}

/**
 * Calculate risk flags for an athlete
 * @param {object} athlete - Athlete record
 * @returns {Array<{type: string, severity: string, message: string}>}
 */
export function calculateRiskFlags(athlete) {
    const flags = []
    const status = athlete.process_status?.toLowerCase()

    // 1. STALE - No updates in 14+ days while in active status
    if (isActiveStatus(status)) {
        const days = daysSinceUpdate(athlete)
        if (days >= 21) {
            flags.push({
                type: 'stale',
                severity: 'danger',
                message: `No updates for ${days} days`
            })
        } else if (days >= 14) {
            flags.push({
                type: 'stale',
                severity: 'warning',
                message: `No updates for ${days} days`
            })
        }
    }

    // 2. INCOMPLETE - Missing critical fields for current stage
    if (status === 'ready to promote' || status === 'in conversation') {
        const missingCritical = []
        if (!athlete.highlight_video_url) missingCritical.push('video')
        if (!athlete.sat_score && !athlete.duolingo_score && !athlete.toefl_score) {
            missingCritical.push('test scores')
        }
        if (!athlete.athletic_score) missingCritical.push('athletic rating')
        if (missingCritical.length > 0) {
            flags.push({
                type: 'incomplete',
                severity: 'warning',
                message: `Missing: ${missingCritical.join(', ')}`
            })
        }
    }

    // 3. ACADEMIC RISK - Low scores for target division
    const satScore = parseInt(athlete.sat_score) || 0
    const targetD1 = athlete.pred_ncaa_d1 === 'Yes' || athlete.pred_ncaa_d1 === 'Maybe'
    if (targetD1 && satScore > 0 && satScore < 1000) {
        flags.push({
            type: 'academic',
            severity: 'warning',
            message: 'SAT below D1 threshold'
        })
    }
    if (satScore > 0 && satScore < 800) {
        flags.push({
            type: 'academic',
            severity: 'danger',
            message: 'SAT very low - eligibility risk'
        })
    }

    // 4. NO VIDEO - Critical for promotion
    if ((status === 'building profile' || status === 'ready to promote') && !athlete.highlight_video_url) {
        flags.push({
            type: 'video',
            severity: 'warning',
            message: 'No highlight video'
        })
    }

    // 5. RESPONSIVE CONCERN - Low responsiveness score
    if (athlete.responsive_score && athlete.responsive_score < 4) {
        flags.push({
            type: 'unresponsive',
            severity: 'warning',
            message: 'Low responsiveness'
        })
    }

    return flags
}

/**
 * Get the highest severity flag for an athlete
 * @param {object} athlete - Athlete record
 * @returns {object|null} - Highest severity flag or null
 */
export function getHighestSeverityFlag(athlete) {
    const flags = calculateRiskFlags(athlete)
    if (flags.length === 0) return null

    const dangerFlag = flags.find(f => f.severity === 'danger')
    if (dangerFlag) return dangerFlag

    return flags.find(f => f.severity === 'warning') || flags[0]
}
