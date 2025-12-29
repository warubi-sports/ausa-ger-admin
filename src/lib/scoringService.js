/**
 * Scoring Service V2
 *
 * Calculates Athletic, Academic, Eligibility scores with:
 * - Position-aware athletic scoring (stats + height + speed)
 * - Weighted academic scoring (SAT/TOEFL/GPA)
 * - Division confidence with red flags
 * - Profile completeness tracking
 */

// ============================================================================
// POSITION CONFIGURATION
// ============================================================================

/**
 * Position categories for stat weighting
 * Maps common position names to a category
 */
const POSITION_CATEGORIES = {
  // Forwards
  'forward': 'forward',
  'striker': 'forward',
  'st': 'forward',
  'cf': 'forward',
  'center forward': 'forward',
  'lf': 'forward',
  'rf': 'forward',

  // Wingers
  'winger': 'winger',
  'lw': 'winger',
  'rw': 'winger',
  'left wing': 'winger',
  'right wing': 'winger',
  'lm': 'winger',
  'rm': 'winger',
  'left mid': 'winger',
  'right mid': 'winger',
  'outside mid': 'winger',

  // Midfielders
  'midfielder': 'midfielder',
  'midfield': 'midfielder',
  'cm': 'midfielder',
  'cam': 'midfielder',
  'cdm': 'midfielder',
  'dm': 'midfielder',
  'central mid': 'midfielder',
  'attacking mid': 'midfielder',
  'defensive mid': 'midfielder',

  // Defenders
  'defender': 'defender',
  'cb': 'defender',
  'center back': 'defender',
  'lb': 'defender',
  'rb': 'defender',
  'left back': 'defender',
  'right back': 'defender',
  'lwb': 'defender',
  'rwb': 'defender',
  'fullback': 'defender',
  'sweeper': 'defender',

  // Goalkeeper
  'goalkeeper': 'goalkeeper',
  'gk': 'goalkeeper',
  'goalie': 'goalkeeper',
  'keeper': 'goalkeeper'
}

/**
 * Get position category from position string
 */
function getPositionCategory(position) {
  if (!position) return 'midfielder' // Default
  const normalized = position.toLowerCase().trim()
  return POSITION_CATEGORIES[normalized] || 'midfielder'
}

/**
 * Stat weights by position category
 * Higher weight = more important for that position
 */
const STAT_WEIGHTS = {
  forward: { goals: 5, assists: 3, games: 2, minutes: 1, goalsPerGame: 2 },
  winger: { goals: 3, assists: 4, games: 2, minutes: 1, goalsPerGame: 1 },
  midfielder: { goals: 2, assists: 3, games: 3, minutes: 2, goalsPerGame: 1 },
  defender: { goals: 1, assists: 1, games: 4, minutes: 3, goalsPerGame: 0 },
  goalkeeper: { goals: 0, assists: 0, games: 5, minutes: 3, cleanSheets: 4, savePercentage: 3 }
}

/**
 * Height requirements by position (in cm)
 * { ideal: minimum for full bonus, good: minimum for partial bonus }
 */
const HEIGHT_REQUIREMENTS = {
  goalkeeper: { ideal: 188, good: 183, importance: 'high' },  // 6'2"+ ideal, 6'0"+ good
  defender: { ideal: 185, good: 180, importance: 'medium' },  // 6'1"+ for CBs
  midfielder: { ideal: 178, good: 173, importance: 'low' },   // Slight advantage if tall
  forward: { ideal: 180, good: 175, importance: 'low' },      // Nice to have
  winger: { ideal: 0, good: 0, importance: 'none' }           // Doesn't matter
}

/**
 * Speed importance by position
 */
const SPEED_IMPORTANCE = {
  forward: 'high',
  winger: 'very_high',
  defender: 'high',
  midfielder: 'medium',
  goalkeeper: 'low'
}

// ============================================================================
// LEGACY FIELD WEIGHTS (for confidence calculation)
// ============================================================================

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

// ============================================================================
// ENHANCED ATHLETIC SCORING (Position-Aware)
// ============================================================================

/**
 * Calculate stats-based athletic score component
 * Uses position-specific weights to evaluate performance
 *
 * @param {Object} athlete - Athlete data
 * @param {Array} seasonStats - Array of season stats from athlete_season_stats
 * @returns {Object} { score: 0-100, breakdown: {...}, dataQuality: 'high'|'medium'|'low' }
 */
export function calculateStatsScore(athlete, seasonStats = []) {
  const position = getPositionCategory(athlete.position_primary)
  const weights = STAT_WEIGHTS[position]

  // Aggregate stats from all seasons
  let totalGames = 0
  let totalGoals = 0
  let totalAssists = 0
  let totalMinutes = 0
  let seasonCount = 0

  // Home country stats (Germany, etc.)
  for (const season of seasonStats) {
    totalGames += season.games_played || 0
    totalGoals += season.goals || 0
    totalAssists += season.assists || 0
    totalMinutes += season.minutes_played || 0
    if (season.games_played > 0) seasonCount++
  }

  // Add college stats from athlete record
  for (let year = 1; year <= 5; year++) {
    const games = athlete[`college_year_${year}_games`] || 0
    const goals = athlete[`college_year_${year}_goals`] || 0
    const assists = athlete[`college_year_${year}_assists`] || 0
    const minutes = athlete[`college_year_${year}_minutes`] || 0
    if (games > 0) {
      totalGames += games
      totalGoals += goals
      totalAssists += assists
      totalMinutes += minutes
      seasonCount++
    }
  }

  // Calculate derived metrics
  const goalsPerGame = totalGames > 0 ? totalGoals / totalGames : 0
  const minutesPerGame = totalGames > 0 ? totalMinutes / totalGames : 0

  // Normalize each stat to 0-100 based on position expectations
  const normalizedStats = {
    goals: normalizeStatByPosition(totalGoals, position, 'goals', seasonCount),
    assists: normalizeStatByPosition(totalAssists, position, 'assists', seasonCount),
    games: normalizeGames(totalGames, seasonCount),
    minutes: normalizeMinutes(minutesPerGame),
    goalsPerGame: normalizeGoalsPerGame(goalsPerGame, position)
  }

  // Calculate weighted score
  let totalWeight = 0
  let weightedSum = 0

  for (const [stat, weight] of Object.entries(weights)) {
    if (weight > 0 && normalizedStats[stat] !== undefined) {
      totalWeight += weight
      weightedSum += normalizedStats[stat] * weight
    }
  }

  const statsScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : null
  const dataQuality = seasonCount >= 3 ? 'high' : seasonCount >= 1 ? 'medium' : 'low'

  return {
    score: statsScore,
    breakdown: {
      totalGames,
      totalGoals,
      totalAssists,
      totalMinutes,
      goalsPerGame: goalsPerGame.toFixed(2),
      seasonCount
    },
    dataQuality,
    normalizedStats
  }
}

/**
 * Normalize stats based on position expectations
 */
function normalizeStatByPosition(value, position, statType, seasons) {
  if (!value || seasons === 0) return 0

  // Expected stats per season by position
  const expectations = {
    forward: { goals: 12, assists: 5 },
    winger: { goals: 6, assists: 8 },
    midfielder: { goals: 4, assists: 6 },
    defender: { goals: 1, assists: 2 },
    goalkeeper: { goals: 0, assists: 0 }
  }

  const expected = expectations[position]?.[statType] || 5
  const expectedTotal = expected * Math.max(seasons, 1)

  // Score based on meeting/exceeding expectations (capped at 100)
  return Math.min(100, Math.round((value / expectedTotal) * 70) + 30)
}

/**
 * Normalize total games played
 */
function normalizeGames(games, seasons) {
  if (!games) return 0
  // ~20 games per season is good, scale accordingly
  const expectedPerSeason = 20
  const expected = expectedPerSeason * Math.max(seasons, 1)
  return Math.min(100, Math.round((games / expected) * 70) + 30)
}

/**
 * Normalize minutes per game
 */
function normalizeMinutes(minutesPerGame) {
  if (!minutesPerGame) return 50 // Neutral if unknown
  // 70+ min/game = starter, 45+ = rotation, <30 = bench
  if (minutesPerGame >= 80) return 100
  if (minutesPerGame >= 70) return 90
  if (minutesPerGame >= 60) return 80
  if (minutesPerGame >= 45) return 65
  if (minutesPerGame >= 30) return 50
  return 35
}

/**
 * Normalize goals per game by position
 */
function normalizeGoalsPerGame(gpg, position) {
  if (position === 'goalkeeper' || position === 'defender') return 50 // Not relevant

  // Position expectations for goals per game
  const targets = {
    forward: 0.6,   // 0.6+ goals per game is excellent
    winger: 0.35,
    midfielder: 0.2
  }
  const target = targets[position] || 0.3

  if (gpg >= target) return 100
  if (gpg >= target * 0.7) return 85
  if (gpg >= target * 0.5) return 70
  if (gpg >= target * 0.3) return 55
  return 40
}

/**
 * Calculate height bonus/penalty based on position
 *
 * @returns {number} -10 to +15 bonus points
 */
export function calculateHeightBonus(heightCm, position) {
  if (!heightCm) return 0

  const req = HEIGHT_REQUIREMENTS[position]
  if (!req || req.importance === 'none') return 0

  const height = Number(heightCm)

  // Calculate bonus based on importance level
  if (req.importance === 'high') {
    // Goalkeeper, CB - height matters a lot
    if (height >= req.ideal) return 15
    if (height >= req.good) return 8
    if (height >= req.good - 5) return 0
    return -10 // Penalty for being short
  } else if (req.importance === 'medium') {
    // Defender - height helps
    if (height >= req.ideal) return 10
    if (height >= req.good) return 5
    return 0
  } else {
    // Low importance - slight bonus only
    if (height >= req.ideal) return 5
    return 0
  }
}

/**
 * Calculate speed/athleticism bonus
 * Uses sprint times if available, falls back to physical_score
 *
 * @returns {number} 0 to +15 bonus points
 */
export function calculateSpeedBonus(athlete, position) {
  const importance = SPEED_IMPORTANCE[position]
  if (importance === 'low') return 0

  // Try sprint times first (lower is better)
  const sprint10m = athlete.sprint_10m_time
  const sprint30m = athlete.sprint_30m_time

  let speedRating = null

  if (sprint30m) {
    // 30m sprint: 4.0s = elite, 4.3s = good, 4.6s = average, 5.0s = slow
    if (sprint30m <= 4.0) speedRating = 100
    else if (sprint30m <= 4.2) speedRating = 90
    else if (sprint30m <= 4.4) speedRating = 75
    else if (sprint30m <= 4.7) speedRating = 60
    else speedRating = 40
  } else if (sprint10m) {
    // 10m sprint: 1.6s = elite, 1.75s = good, 1.9s = average
    if (sprint10m <= 1.6) speedRating = 100
    else if (sprint10m <= 1.7) speedRating = 90
    else if (sprint10m <= 1.8) speedRating = 75
    else if (sprint10m <= 1.95) speedRating = 60
    else speedRating = 40
  } else if (athlete.physical_score) {
    // Fall back to subjective physical_score (1-10)
    speedRating = athlete.physical_score * 10
  }

  if (speedRating === null) return 0

  // Apply bonus based on importance
  const maxBonus = {
    very_high: 15,  // Wingers
    high: 12,       // Forwards, Defenders
    medium: 8       // Midfielders
  }

  const bonus = maxBonus[importance] || 0
  return Math.round((speedRating / 100) * bonus)
}

/**
 * Get athletic score with confidence (ENHANCED VERSION)
 *
 * Combines:
 * - Manual athletic_score (if available)
 * - Stats-based score (from seasonStats)
 * - Height bonus/penalty
 * - Speed bonus
 */
export function getAthleticScore(athlete, seasonStats = []) {
    const category = calculateCategoryScore(athlete, ATHLETIC_FIELDS)
    const position = getPositionCategory(athlete.position_primary)

    // Calculate component scores
    const statsResult = calculateStatsScore(athlete, seasonStats)
    const heightBonus = calculateHeightBonus(athlete.height_cm, position)
    const speedBonus = calculateSpeedBonus(athlete, position)

    // Determine base score
    let baseScore = null
    let scoreSource = 'none'

    // Priority 1: Manual athletic_score (1-10 scale)
    if (hasValue(athlete.athletic_score)) {
        baseScore = Math.round(athlete.athletic_score * 10)
        scoreSource = 'manual'
    }
    // Priority 2: Stats-based calculation
    else if (statsResult.score !== null) {
        baseScore = statsResult.score
        scoreSource = 'calculated'
    }

    // Apply bonuses (capped at 100)
    let finalScore = baseScore
    if (baseScore !== null) {
        finalScore = Math.min(100, Math.max(0, baseScore + heightBonus + speedBonus))
    }

    return {
        score: finalScore,
        displayScore: finalScore !== null ? finalScore : '—',
        baseScore,
        heightBonus,
        speedBonus,
        statsBreakdown: statsResult.breakdown,
        dataQuality: statsResult.dataQuality,
        scoreSource,
        position,
        ...category,
        label: 'Athletic'
    }
}

// ============================================================================
// ENHANCED ACADEMIC SCORING
// ============================================================================

/**
 * Academic score thresholds and weights
 * English (TOEFL/Duolingo) is weighted highest as it's the biggest barrier for German athletes
 */
const ACADEMIC_THRESHOLDS = {
  sat: {
    excellent: 1400,  // 100 points
    good: 1200,       // 80 points
    acceptable: 1000, // 60 points
    minimum: 850,     // 40 points (NCAA minimum for full qualifier)
    weight: 25        // 25% of total score
  },
  toefl: {
    excellent: 90,    // 100 points
    good: 80,         // 80 points
    acceptable: 61,   // 60 points (NCAA minimum)
    minimum: 45,      // 40 points
    weight: 35        // 35% of total score (highest - biggest barrier)
  },
  duolingo: {
    excellent: 120,   // 100 points
    good: 105,        // 80 points
    acceptable: 90,   // 60 points
    minimum: 75,      // 40 points
    weight: 35        // Same as TOEFL (alternative)
  },
  gpa: {
    excellent: 3.5,   // 100 points
    good: 3.0,        // 80 points
    acceptable: 2.5,  // 60 points
    minimum: 2.0,     // 40 points (NCAA minimum)
    weight: 30        // 30% of total score
  },
  // IELTS uses different scale (0-9)
  ielts: {
    excellent: 7.0,
    good: 6.5,
    acceptable: 6.0,
    minimum: 5.5,
    weight: 35
  }
}

/**
 * Normalize a score based on thresholds
 * @returns {number} 0-100 normalized score
 */
function normalizeAcademicScore(value, thresholds) {
  if (!value || value <= 0) return null

  if (value >= thresholds.excellent) return 100
  if (value >= thresholds.good) {
    // Linear interpolation between good and excellent
    const range = thresholds.excellent - thresholds.good
    const above = value - thresholds.good
    return 80 + Math.round((above / range) * 20)
  }
  if (value >= thresholds.acceptable) {
    const range = thresholds.good - thresholds.acceptable
    const above = value - thresholds.acceptable
    return 60 + Math.round((above / range) * 20)
  }
  if (value >= thresholds.minimum) {
    const range = thresholds.acceptable - thresholds.minimum
    const above = value - thresholds.minimum
    return 40 + Math.round((above / range) * 20)
  }
  // Below minimum
  return Math.max(20, Math.round((value / thresholds.minimum) * 40))
}

/**
 * Calculate academic score from test scores and GPA
 * @returns {Object} { score: 0-100, breakdown: {...}, flags: [...] }
 */
export function calculateAcademicScore(athlete) {
  const scores = {}
  const weights = {}
  const flags = []

  // SAT Score
  if (hasValue(athlete.sat_score)) {
    scores.sat = normalizeAcademicScore(athlete.sat_score, ACADEMIC_THRESHOLDS.sat)
    weights.sat = ACADEMIC_THRESHOLDS.sat.weight

    // Check for flags
    if (athlete.sat_score < ACADEMIC_THRESHOLDS.sat.minimum) {
      flags.push({ type: 'warning', field: 'SAT', message: 'Below NCAA minimum' })
    }
  }

  // English proficiency (TOEFL, Duolingo, or IELTS)
  let englishScore = null
  let englishSource = null

  if (hasValue(athlete.toefl_score)) {
    englishScore = normalizeAcademicScore(athlete.toefl_score, ACADEMIC_THRESHOLDS.toefl)
    englishSource = 'TOEFL'

    if (athlete.toefl_score < ACADEMIC_THRESHOLDS.toefl.acceptable) {
      flags.push({ type: 'warning', field: 'TOEFL', message: 'Below NCAA minimum (61)' })
    }
  } else if (hasValue(athlete.duolingo_score)) {
    englishScore = normalizeAcademicScore(athlete.duolingo_score, ACADEMIC_THRESHOLDS.duolingo)
    englishSource = 'Duolingo'
  } else if (hasValue(athlete.ielts_score)) {
    englishScore = normalizeAcademicScore(athlete.ielts_score, ACADEMIC_THRESHOLDS.ielts)
    englishSource = 'IELTS'
  }

  if (englishScore !== null) {
    scores.english = englishScore
    weights.english = ACADEMIC_THRESHOLDS.toefl.weight
  } else {
    // English missing is a critical gap for German athletes
    flags.push({ type: 'critical', field: 'English', message: 'No English test score' })
  }

  // GPA
  if (hasValue(athlete.gpa_overall)) {
    scores.gpa = normalizeAcademicScore(athlete.gpa_overall, ACADEMIC_THRESHOLDS.gpa)
    weights.gpa = ACADEMIC_THRESHOLDS.gpa.weight

    if (athlete.gpa_overall < ACADEMIC_THRESHOLDS.gpa.minimum) {
      flags.push({ type: 'warning', field: 'GPA', message: 'Below NCAA minimum (2.0)' })
    }
  }

  // Calculate weighted average
  let totalWeight = 0
  let weightedSum = 0

  for (const [key, score] of Object.entries(scores)) {
    if (score !== null && weights[key]) {
      totalWeight += weights[key]
      weightedSum += score * weights[key]
    }
  }

  const calculatedScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : null

  return {
    score: calculatedScore,
    breakdown: {
      sat: { raw: athlete.sat_score, normalized: scores.sat },
      english: { raw: athlete.toefl_score || athlete.duolingo_score || athlete.ielts_score, normalized: scores.english, source: englishSource },
      gpa: { raw: athlete.gpa_overall, normalized: scores.gpa }
    },
    flags,
    dataCompleteness: Object.keys(scores).length === 3 ? 'complete' : Object.keys(scores).length >= 2 ? 'partial' : 'minimal'
  }
}

/**
 * Get academic score with confidence (ENHANCED VERSION)
 */
export function getAcademicScore(athlete) {
    const category = calculateCategoryScore(athlete, ACADEMIC_FIELDS)
    const calculated = calculateAcademicScore(athlete)

    // Priority 1: Use manual academic_score if available (1-10 scale)
    let score = null
    let scoreSource = 'none'

    if (hasValue(athlete.academic_score)) {
        score = Math.round(athlete.academic_score * 10)
        scoreSource = 'manual'
    }
    // Priority 2: Use calculated score
    else if (calculated.score !== null) {
        score = calculated.score
        scoreSource = 'calculated'
    }

    return {
        score,
        displayScore: score !== null ? score : '—',
        scoreSource,
        breakdown: calculated.breakdown,
        flags: calculated.flags,
        dataCompleteness: calculated.dataCompleteness,
        ...category,
        label: 'Academic'
    }
}

// ============================================================================
// ENHANCED ELIGIBILITY SCORING
// ============================================================================

/**
 * Division requirements for eligibility assessment
 */
const DIVISION_REQUIREMENTS = {
  d1: {
    label: 'NCAA D1',
    gpaMin: 2.3,
    satMin: 900,
    toeflMin: 61,
    coreCredits: 16,
    slidingScale: true // GPA/SAT sliding scale applies
  },
  d2: {
    label: 'NCAA D2',
    gpaMin: 2.2,
    satMin: 840,
    toeflMin: 61,
    coreCredits: 16,
    slidingScale: true
  },
  d3: {
    label: 'NCAA D3',
    gpaMin: 2.0, // School-specific, but generally lower
    satMin: null, // Not required
    toeflMin: 61,
    coreCredits: null,
    slidingScale: false
  },
  naia: {
    label: 'NAIA',
    gpaMin: 2.0,
    satMin: 860,
    toeflMin: 61,
    coreCredits: null,
    slidingScale: false
  },
  njcaa: {
    label: 'NJCAA',
    gpaMin: 1.75, // Most lenient
    satMin: null,
    toeflMin: 45,
    coreCredits: null,
    slidingScale: false
  }
}

/**
 * Calculate eligibility confidence for each division
 * @returns {Object} { divisions: {...}, redFlags: [...], greenFlags: [...], overallConfidence: 'high'|'medium'|'low' }
 */
export function calculateEligibility(athlete) {
  const divisions = {}
  const redFlags = []
  const greenFlags = []

  const gpa = athlete.gpa_overall
  const sat = athlete.sat_score
  const toefl = athlete.toefl_score || athlete.duolingo_score // Duolingo as fallback
  const eligStatus = athlete.eligibility_status?.toLowerCase() || ''
  const budget = athlete.budget_max || athlete.budget_min

  // Check each division
  for (const [divKey, req] of Object.entries(DIVISION_REQUIREMENTS)) {
    let confidence = 'unknown'
    const issues = []
    const strengths = []

    // Check GPA requirement
    if (hasValue(gpa)) {
      if (gpa >= req.gpaMin + 0.5) {
        strengths.push('GPA exceeds requirement')
      } else if (gpa >= req.gpaMin) {
        // Meets requirement
      } else {
        issues.push(`GPA below ${req.gpaMin}`)
      }
    }

    // Check SAT requirement (if applicable)
    if (req.satMin && hasValue(sat)) {
      if (sat >= req.satMin + 100) {
        strengths.push('SAT exceeds requirement')
      } else if (sat >= req.satMin) {
        // Meets requirement
      } else {
        issues.push(`SAT below ${req.satMin}`)
      }
    }

    // Check TOEFL requirement
    if (hasValue(toefl)) {
      if (toefl >= req.toeflMin + 10) {
        strengths.push('English exceeds requirement')
      } else if (toefl >= req.toeflMin) {
        // Meets requirement
      } else {
        issues.push(`English below ${req.toeflMin}`)
      }
    }

    // Determine confidence level
    if (issues.length === 0 && strengths.length > 0) {
      confidence = 'high'
    } else if (issues.length === 0) {
      confidence = 'medium' // Missing data
    } else if (issues.length === 1 && req.slidingScale) {
      confidence = 'conditional' // May qualify with sliding scale
    } else {
      confidence = 'low'
    }

    divisions[divKey] = {
      label: req.label,
      confidence,
      issues,
      strengths,
      prediction: athlete[`pred_ncaa_${divKey}`] || athlete[`pred_${divKey}`]
    }
  }

  // Analyze red flags
  if (eligStatus.includes('issue') || eligStatus.includes('problem') || eligStatus.includes('ineligible')) {
    redFlags.push({ type: 'eligibility', message: 'Eligibility issues noted', severity: 'high' })
  }

  if (gpa && gpa < 2.0) {
    redFlags.push({ type: 'gpa', message: 'GPA below NCAA/NAIA minimums', severity: 'high' })
  }

  if (!hasValue(toefl) && !hasValue(athlete.duolingo_score) && !hasValue(athlete.ielts_score)) {
    redFlags.push({ type: 'english', message: 'No English test score', severity: 'medium' })
  }

  if (budget && budget < 10000) {
    redFlags.push({ type: 'budget', message: 'Very limited budget (<$10k)', severity: 'medium' })
  }

  // Green flags
  if (eligStatus.includes('clear') || eligStatus.includes('eligible') || eligStatus.includes('approved')) {
    greenFlags.push({ type: 'eligibility', message: 'Eligibility cleared' })
  }

  if (athlete.transcripts_status?.toLowerCase().includes('received') ||
      athlete.transcripts_status?.toLowerCase().includes('complete')) {
    greenFlags.push({ type: 'documents', message: 'Transcripts received' })
  }

  if (sat && sat >= 1200) {
    greenFlags.push({ type: 'sat', message: 'Strong SAT score' })
  }

  // Calculate overall confidence
  const highConfCount = Object.values(divisions).filter(d => d.confidence === 'high').length
  const lowConfCount = Object.values(divisions).filter(d => d.confidence === 'low').length

  let overallConfidence = 'medium'
  if (highConfCount >= 3 && redFlags.length === 0) {
    overallConfidence = 'high'
  } else if (lowConfCount >= 3 || redFlags.filter(f => f.severity === 'high').length > 0) {
    overallConfidence = 'low'
  }

  return {
    divisions,
    redFlags,
    greenFlags,
    overallConfidence
  }
}

/**
 * Get eligibility status (ENHANCED VERSION)
 */
export function getEligibilityScore(athlete) {
    const category = calculateCategoryScore(athlete, ELIGIBILITY_FIELDS)
    const eligibility = calculateEligibility(athlete)

    // Determine status from eligibility_status field
    const status = athlete.eligibility_status?.toLowerCase() || ''
    const hasRedFlag = status.includes('issue') || status.includes('problem') || status.includes('not eligible')
    const isCleared = status.includes('clear') || status.includes('eligible') || status.includes('ok')

    // Get eligible divisions
    const eligibleDivisions = Object.entries(eligibility.divisions)
      .filter(([_, div]) => div.confidence === 'high' || div.confidence === 'medium')
      .map(([key, div]) => div.label.replace('NCAA ', ''))

    return {
        status: hasRedFlag ? 'issue' : isCleared ? 'clear' : 'unknown',
        statusLabel: hasRedFlag ? 'Issues' : isCleared ? 'Clear' : 'Pending',
        divisions: eligibility.divisions,
        eligibleDivisions,
        redFlags: eligibility.redFlags,
        greenFlags: eligibility.greenFlags,
        overallConfidence: eligibility.overallConfidence,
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
 * @param {Object} athlete - Athlete data
 * @param {Array} seasonStats - Optional array of season stats for enhanced athletic scoring
 */
export function getAllScores(athlete, seasonStats = []) {
    return {
        athletic: getAthleticScore(athlete, seasonStats),
        academic: getAcademicScore(athlete),
        eligibility: getEligibilityScore(athlete),
        budget: getBudgetInfo(athlete),
        division: getDivisionFit(athlete),
        profile: getProfileReadiness(athlete)
    }
}

// Export position helper for UI components
export { getPositionCategory }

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

// ============================================================================
// SIMILAR ATHLETES COMPARISON
// ============================================================================

/**
 * Find similar placed athletes for comparison
 * Matches on position category and athletic score range
 *
 * @param {Object} athlete - Current athlete to compare
 * @param {Array} allAthletes - All athletes in database
 * @param {Object} options - Configuration options
 * @returns {Array} Similar placed athletes (max 5)
 */
export function findSimilarPlacedAthletes(athlete, allAthletes, options = {}) {
    const {
        scoreRange = 1.5,    // ±1.5 athletic score points
        maxResults = 5,       // Maximum similar athletes to return
        includeNoScore = false // Include placed athletes without scores
    } = options

    // Get current athlete's position category
    const currentPosition = getPositionCategory(athlete.position_primary)
    const currentScore = parseFloat(athlete.athletic_score) || 0

    // Filter to placed athletes only
    const placedAthletes = allAthletes.filter(a =>
        a.process_status === 'Placed' &&
        a.athlete_id !== athlete.athlete_id &&
        !a.deleted_at
    )

    // Score each placed athlete for similarity
    const scored = placedAthletes.map(placed => {
        let similarity = 0
        const reasons = []

        // Position match (highest weight)
        const placedPosition = getPositionCategory(placed.position_primary)
        if (placedPosition === currentPosition) {
            similarity += 50
            reasons.push('Same position')
        } else if (isRelatedPosition(currentPosition, placedPosition)) {
            similarity += 25
            reasons.push('Related position')
        }

        // Athletic score similarity
        const placedScore = parseFloat(placed.athletic_score) || 0
        if (placedScore > 0 && currentScore > 0) {
            const scoreDiff = Math.abs(currentScore - placedScore)
            if (scoreDiff <= scoreRange) {
                // Closer score = higher similarity
                const scoreBonus = Math.max(0, 30 - (scoreDiff * 20))
                similarity += scoreBonus
                if (scoreDiff <= 0.5) {
                    reasons.push('Very similar athletic level')
                } else if (scoreDiff <= 1.0) {
                    reasons.push('Similar athletic level')
                }
            }
        } else if (includeNoScore && placedPosition === currentPosition) {
            // Still include if position matches and no score filter
            similarity += 10
        }

        // Bonus for having placement details
        if (placed.placement_season) {
            similarity += 5
            reasons.push(placed.placement_season)
        }

        return {
            ...placed,
            similarity,
            matchReasons: reasons
        }
    })

    // Filter to minimum similarity and sort
    return scored
        .filter(a => a.similarity >= 25) // Minimum threshold
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, maxResults)
}

/**
 * Check if two positions are related (attack vs defense)
 */
function isRelatedPosition(pos1, pos2) {
    const attackPositions = ['forward', 'winger']
    const midPositions = ['midfielder']
    const defensePositions = ['defender', 'goalkeeper']

    const isAttack1 = attackPositions.includes(pos1)
    const isAttack2 = attackPositions.includes(pos2)
    const isMid1 = midPositions.includes(pos1)
    const isMid2 = midPositions.includes(pos2)
    const isDef1 = defensePositions.includes(pos1)
    const isDef2 = defensePositions.includes(pos2)

    // Same general area
    if (isAttack1 && isAttack2) return true
    if (isDef1 && isDef2) return true
    // Mids relate to both attack and non-GK defense
    if ((isMid1 && (isAttack2 || pos2 === 'defender')) ||
        (isMid2 && (isAttack1 || pos1 === 'defender'))) return true

    return false
}

/**
 * Get comparison summary text for AI
 */
export function getComparisonSummary(athlete, similarAthletes) {
    if (similarAthletes.length === 0) {
        return null
    }

    const position = getPositionCategory(athlete.position_primary)
    const count = similarAthletes.length
    const avgScore = similarAthletes
        .filter(a => a.athletic_score)
        .reduce((sum, a) => sum + parseFloat(a.athletic_score), 0) / count

    return {
        count,
        position: position.charAt(0).toUpperCase() + position.slice(1),
        avgScore: avgScore.toFixed(1),
        athletes: similarAthletes.map(a => ({
            name: `${a.first_name} ${a.last_name}`,
            position: a.position_primary,
            score: a.athletic_score,
            season: a.placement_season,
            reasons: a.matchReasons
        }))
    }
}
