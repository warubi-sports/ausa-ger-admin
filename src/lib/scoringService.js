/**
 * Scoring Service
 *
 * Calculates Athletic, Academic, Eligibility scores with confidence levels.
 * Handles incomplete data gracefully by showing what's missing.
 */

// Field weights for each score category
const ATHLETIC_FIELDS = {
    athletic_score: { weight: 3, label: 'Athletic Score' },
    physical_score: { weight: 2, label: 'Physical Score' },
    height_cm: { weight: 1, label: 'Height' },
    highlight_video_url: { weight: 2, label: 'Highlight Video' },
    stats_total_games: { weight: 1, label: 'Game Stats' },
    position_primary: { weight: 1, label: 'Position' }
}

const ACADEMIC_FIELDS = {
    gpa_overall: { weight: 3, label: 'GPA' },
    sat_score: { weight: 2, label: 'SAT' },
    toefl_score: { weight: 2, label: 'English Score' },
    intended_major: { weight: 1, label: 'Major' },
    academic_score: { weight: 2, label: 'Academic Score' }
}

const ELIGIBILITY_FIELDS = {
    eligibility_status: { weight: 3, label: 'Eligibility Check' },
    transcripts_status: { weight: 2, label: 'Transcripts' },
    sat_score: { weight: 1, label: 'SAT' },
    toefl_score: { weight: 1, label: 'English Score' }
}

/**
 * Check if a field has a valid value
 */
function hasValue(value) {
    if (value === null || value === undefined) return false
    if (typeof value === 'string' && value.trim() === '') return false
    if (typeof value === 'number' && isNaN(value)) return false
    return true
}

/**
 * Calculate score and confidence for a category
 */
function calculateCategoryScore(athlete, fields) {
    let totalWeight = 0
    let earnedWeight = 0
    const missing = []
    const present = []

    for (const [field, config] of Object.entries(fields)) {
        totalWeight += config.weight
        if (hasValue(athlete[field])) {
            earnedWeight += config.weight
            present.push(config.label)
        } else {
            missing.push(config.label)
        }
    }

    const confidence = Math.round((earnedWeight / totalWeight) * 100)
    const confidenceLevel = confidence >= 70 ? 'high' : confidence >= 40 ? 'medium' : 'low'

    return {
        confidence,
        confidenceLevel,
        missing,
        present,
        fieldsComplete: present.length,
        fieldsTotal: Object.keys(fields).length
    }
}

/**
 * Get athletic score with confidence
 */
export function getAthleticScore(athlete) {
    const category = calculateCategoryScore(athlete, ATHLETIC_FIELDS)

    // Primary score is the manual athletic_score (1-10), convert to 0-100
    let score = null
    if (hasValue(athlete.athletic_score)) {
        score = Math.round(athlete.athletic_score * 10)
    }

    return {
        score,
        displayScore: score !== null ? score : '—',
        ...category,
        label: 'Athletic'
    }
}

/**
 * Get academic score with confidence
 */
export function getAcademicScore(athlete) {
    const category = calculateCategoryScore(athlete, ACADEMIC_FIELDS)

    // Primary score is the manual academic_score (1-10), convert to 0-100
    let score = null
    if (hasValue(athlete.academic_score)) {
        score = Math.round(athlete.academic_score * 10)
    }

    return {
        score,
        displayScore: score !== null ? score : '—',
        ...category,
        label: 'Academic'
    }
}

/**
 * Get eligibility status
 */
export function getEligibilityScore(athlete) {
    const category = calculateCategoryScore(athlete, ELIGIBILITY_FIELDS)

    // Eligibility is more binary - check for red flags
    const status = athlete.eligibility_status?.toLowerCase() || ''
    const hasRedFlag = status.includes('issue') || status.includes('problem') || status.includes('not eligible')
    const isCleared = status.includes('clear') || status.includes('eligible') || status.includes('ok')

    return {
        status: hasRedFlag ? 'issue' : isCleared ? 'clear' : 'unknown',
        statusLabel: hasRedFlag ? 'Issues' : isCleared ? 'Clear' : 'Unknown',
        ...category,
        label: 'Eligibility'
    }
}

/**
 * Get budget display info
 */
export function getBudgetInfo(athlete) {
    const min = athlete.budget_min
    const max = athlete.budget_max

    if (!hasValue(min) && !hasValue(max)) {
        return {
            display: '—',
            value: null,
            level: 'unknown',
            label: 'Budget'
        }
    }

    const value = max || min
    const display = `$${(value / 1000).toFixed(0)}k`

    // Higher budget = more opportunities
    const level = value >= 30000 ? 'high' : value >= 15000 ? 'medium' : 'low'

    return {
        display,
        value,
        min,
        max,
        level,
        label: 'Budget'
    }
}

/**
 * Get division fit from predictions
 */
export function getDivisionFit(athlete) {
    const divisions = []

    if (athlete.pred_ncaa_d1 === true || athlete.pred_ncaa_d1 === 'Yes') divisions.push('D1')
    if (athlete.pred_ncaa_d2 === true || athlete.pred_ncaa_d2 === 'Yes') divisions.push('D2')
    if (athlete.pred_ncaa_d3 === true || athlete.pred_ncaa_d3 === 'Yes') divisions.push('D3')
    if (athlete.pred_naia === true || athlete.pred_naia === 'Yes') divisions.push('NAIA')
    if (athlete.pred_njcaa === true || athlete.pred_njcaa === 'Yes') divisions.push('NJCAA')

    return {
        divisions,
        display: divisions.length > 0 ? divisions.join('/') : '—',
        hasPrediction: divisions.length > 0
    }
}

/**
 * Calculate profile readiness percentage
 * Based on critical and important fields being filled
 */
export function getProfileReadiness(athlete) {
    const criticalFields = [
        'first_name', 'last_name', 'sport', 'position_primary', 'gender',
        'highlight_video_url', 'gpa_overall', 'budget_min'
    ]

    const importantFields = [
        'height_cm', 'sat_score', 'toefl_score', 'intended_major',
        'eligibility_status', 'athletic_score', 'academic_score',
        'earliest_placement', 'citizenship'
    ]

    let criticalComplete = 0
    let importantComplete = 0
    const missingCritical = []
    const missingImportant = []

    for (const field of criticalFields) {
        if (hasValue(athlete[field])) {
            criticalComplete++
        } else {
            missingCritical.push(field)
        }
    }

    for (const field of importantFields) {
        if (hasValue(athlete[field])) {
            importantComplete++
        } else {
            missingImportant.push(field)
        }
    }

    // Weighted: critical = 2x, important = 1x
    const totalWeight = criticalFields.length * 2 + importantFields.length
    const earnedWeight = criticalComplete * 2 + importantComplete
    const percent = Math.round((earnedWeight / totalWeight) * 100)

    // Determine readiness level for filtering
    const isReady = percent >= 80 && criticalComplete === criticalFields.length
    const level = isReady ? 'ready' : percent >= 40 ? 'partial' : 'incomplete'

    return {
        percent,
        level,
        criticalComplete,
        criticalTotal: criticalFields.length,
        importantComplete,
        importantTotal: importantFields.length,
        missingCritical,
        missingImportant,
        isReady,
        label: 'Profile'
    }
}

/**
 * Get all scores for an athlete (used by ScoreCard component)
 */
export function getAllScores(athlete) {
    return {
        athletic: getAthleticScore(athlete),
        academic: getAcademicScore(athlete),
        eligibility: getEligibilityScore(athlete),
        budget: getBudgetInfo(athlete),
        division: getDivisionFit(athlete),
        profile: getProfileReadiness(athlete)
    }
}

/**
 * Generate a hash of key fields to detect when AI summary needs refresh
 */
export function generateDataHash(athlete) {
    const keyFields = [
        athlete.athletic_score,
        athlete.academic_score,
        athlete.gpa_overall,
        athlete.sat_score,
        athlete.toefl_score,
        athlete.highlight_video_url,
        athlete.eligibility_status,
        athlete.budget_min,
        athlete.position_primary,
        athlete.pred_ncaa_d1,
        athlete.pred_ncaa_d2
    ]
    return keyFields.map(f => String(f || '')).join('|')
}
