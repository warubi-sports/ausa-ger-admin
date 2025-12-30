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
 * Based on real data from placed athletes (Dec 2024 analysis)
 * { ideal: minimum for full bonus, good: minimum for partial bonus }
 */
const HEIGHT_REQUIREMENTS = {
  goalkeeper: { ideal: 187, good: 183, importance: 'high' },  // Placed avg: 187.4cm (6'2")
  defender: { ideal: 186, good: 181, importance: 'medium' },  // Placed avg: 185.9cm (6'1")
  midfielder: { ideal: 178, good: 173, importance: 'low' },   // Limited data, kept estimate
  forward: { ideal: 186, good: 180, importance: 'low' },      // Placed avg: 187cm (6'2") - US likes tall strikers
  winger: { ideal: 0, good: 0, importance: 'none' }           // Placed avg: 173cm - height not a factor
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
// NEW ATHLETIC SCORE ALGORITHM (V3)
// ============================================================================
// Philosophy:
// - 30% Readiness (environment + confidence)
// - 50% Performance (match production)
// - 20% Upside (physical + youth bonus)
// ============================================================================

/**
 * LEAGUE MULTIPLIERS (LOCKED)
 * Higher = stronger competition
 */
const LEAGUE_MULTIPLIERS = {
  // Adult leagues
  'bundesliga': 2.00,
  '2. bundesliga': 1.80,
  '3. liga': 1.50,
  'regionalliga': 1.10,
  'oberliga': 0.90,
  'verbandsliga': 0.70,
  'landesliga': 0.70,
  'bezirksliga': 0.50,
  'kreisliga a': 0.30,
  'kreisliga': 0.30,
  'kreisliga b': 0.20,
  'kreisliga c': 0.20,

  // Youth leagues
  'u19 bundesliga': 0.90,
  'u17 bundesliga': 0.80,
  'u19 regionalliga': 0.70,
  'u17 regionalliga': 0.65,
  'u19 landesliga': 0.50,
  'u17 oberliga': 0.45,
  'u19 bezirksliga': 0.30,
  'u17 landesliga': 0.25,

  // Default for unknown
  'default': 0.50
}

/**
 * Get league multiplier from league name
 */
function getLeagueMultiplier(leagueName) {
  if (!leagueName) return LEAGUE_MULTIPLIERS.default
  const normalized = leagueName.toLowerCase().trim()

  // Direct match
  if (LEAGUE_MULTIPLIERS[normalized]) {
    return LEAGUE_MULTIPLIERS[normalized]
  }

  // Partial matches
  for (const [key, value] of Object.entries(LEAGUE_MULTIPLIERS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value
    }
  }

  return LEAGUE_MULTIPLIERS.default
}

/**
 * SPRINT TIME THRESHOLDS -> SpeedScore (0-10)
 */
const SPRINT_THRESHOLDS = {
  '10m': [
    { max: 1.65, score: 10 },
    { max: 1.72, score: 8 },
    { max: 1.80, score: 6 },
    { max: 1.95, score: 4 },
    { max: Infinity, score: 2 }
  ],
  '30m': [
    { max: 3.95, score: 10 },
    { max: 4.10, score: 8 },
    { max: 4.25, score: 6 },
    { max: 4.45, score: 4 },
    { max: Infinity, score: 2 }
  ]
}

// ============================================================================
// PLACEMENT BENCHMARKS (from 683 placed athletes, Dec 2024 analysis)
// ============================================================================

/**
 * Historical placement data for comparison
 * Updated: Dec 2024 based on 683 placed athletes
 */
export const PLACEMENT_BENCHMARKS = {
  athleticScore: {
    avg: 6.51,
    median: 6.5,
    p25: 5.5,    // 25th percentile - below this is "below average"
    p75: 7.5,    // 75th percentile - above this is "top 25%"
    min: 2.0,
    max: 10.0,
    totalPlaced: 683,
    dataPoints: 300  // Athletes with athletic_score filled (44%)
  },
  // Division-specific benchmarks (Dec 2024 analysis of 437 placed athletes with division data)
  byDivision: {
    'd1': {
      label: 'NCAA D1',
      avg: 7.73,
      median: 8.0,
      p25: 7.0,
      p75: 8.5,
      min: 5.0,
      max: 9.5,
      total: 81,
      withScore: 45
    },
    'd2': {
      label: 'NCAA D2',
      avg: 6.85,
      median: 6.75,
      p25: 6.5,
      p75: 7.5,
      min: 4.0,
      max: 10.0,
      total: 140,
      withScore: 64
    },
    'd3': {
      label: 'NCAA D3',
      avg: 6.0,
      median: 6.0,
      p25: 6.0,
      p75: 6.0,
      min: 6.0,
      max: 6.0,
      total: 1,
      withScore: 1  // Very limited data
    },
    'naia': {
      label: 'NAIA',
      avg: 6.09,
      median: 6.0,
      p25: 5.5,
      p75: 7.0,
      min: 3.0,
      max: 8.0,
      total: 95,
      withScore: 43
    },
    'njcaa': {
      label: 'NJCAA',
      avg: 5.74,
      median: 6.0,
      p25: 5.0,
      p75: 6.5,
      min: 3.0,
      max: 9.0,
      total: 120,
      withScore: 45
    }
  }
}

/**
 * Compare athlete score to placement benchmarks
 * @param {number} score - Athlete's athletic score (1-10 scale)
 * @returns {object} Comparison result with percentile, label, and context
 */
export function getPlacementBenchmark(score) {
  if (!score || score < 1 || score > 10) {
    return {
      percentile: null,
      label: 'No score',
      comparison: null,
      context: 'Add athletic score to see placement comparison'
    }
  }

  const { avg, median, p25, p75, totalPlaced, dataPoints } = PLACEMENT_BENCHMARKS.athleticScore

  // Calculate approximate percentile
  let percentile
  let label
  let comparison

  if (score >= p75) {
    // Top 25%: linear interpolation between 75-100%
    percentile = 75 + ((score - p75) / (10 - p75)) * 25
    label = 'Top 25%'
    comparison = 'above'
  } else if (score >= median) {
    // 50-75%: linear interpolation
    percentile = 50 + ((score - median) / (p75 - median)) * 25
    label = 'Above median'
    comparison = 'above'
  } else if (score >= p25) {
    // 25-50%: linear interpolation
    percentile = 25 + ((score - p25) / (median - p25)) * 25
    label = 'Average range'
    comparison = 'average'
  } else {
    // Bottom 25%: linear interpolation
    percentile = (score / p25) * 25
    label = 'Below average'
    comparison = 'below'
  }

  percentile = Math.round(Math.min(99, Math.max(1, percentile)))

  // Generate context text
  let context
  if (score >= p75) {
    context = `Exceeds ${100 - percentile}% of placed athletes`
  } else if (score >= median) {
    context = `Above the median (${median}/10) of placed athletes`
  } else if (score >= p25) {
    context = `Within typical range for placements`
  } else {
    context = `Below typical placement range (median: ${median}/10)`
  }

  return {
    score,
    percentile,
    label,
    comparison,
    context,
    benchmarks: {
      avg,
      median,
      p25,
      p75
    },
    sampleSize: {
      totalPlaced,
      dataPoints
    }
  }
}

/**
 * Get division placement prediction based on athletic score
 * Uses real data from 437 placed athletes with known divisions
 *
 * @param {number} score - Athlete's athletic score (1-10 scale)
 * @returns {object} Division predictions with confidence levels
 */
export function getDivisionPrediction(score) {
  if (!score || score < 1 || score > 10) {
    return {
      canPredict: false,
      message: 'Add athletic score to see division predictions',
      predictions: null
    }
  }

  const { byDivision } = PLACEMENT_BENCHMARKS
  const predictions = {}

  // Calculate fit for each division
  for (const [divKey, data] of Object.entries(byDivision)) {
    // Skip D3 due to very limited data (1 athlete)
    if (divKey === 'd3') {
      predictions[divKey] = {
        label: data.label,
        fit: 'unknown',
        confidence: 'low',
        reason: 'Insufficient data (1 athlete)',
        dataPoints: data.withScore
      }
      continue
    }

    // Calculate where score falls relative to division benchmarks
    const { avg, median, p25, p75, min, max, withScore } = data

    let fit = 'unlikely'
    let confidence = 'medium'
    let reason = ''

    if (score >= p75) {
      // Above 75th percentile for this division
      fit = 'strong'
      confidence = 'high'
      reason = `Above ${75}% of placed ${data.label} athletes`
    } else if (score >= median) {
      // Above median
      fit = 'good'
      confidence = 'high'
      reason = `Above median for ${data.label} placements`
    } else if (score >= p25) {
      // Between 25th and 50th percentile
      fit = 'possible'
      confidence = 'medium'
      reason = `Within typical range for ${data.label}`
    } else if (score >= min) {
      // Below 25th but above minimum placed
      fit = 'stretch'
      confidence = 'low'
      reason = `Below typical, but some ${data.label} placements at this level`
    } else {
      // Below all placed athletes in this division
      fit = 'unlikely'
      confidence = 'high'
      reason = `Below historical ${data.label} placements`
    }

    predictions[divKey] = {
      label: data.label,
      fit,
      confidence,
      reason,
      benchmarks: { avg, median, p25, p75, min, max },
      dataPoints: withScore
    }
  }

  // Determine best fit division(s)
  const fitOrder = ['strong', 'good', 'possible', 'stretch', 'unlikely']
  const sorted = Object.entries(predictions)
    .filter(([key]) => key !== 'd3') // Exclude D3 from recommendations
    .sort((a, b) => {
      const aFit = fitOrder.indexOf(a[1].fit)
      const bFit = fitOrder.indexOf(b[1].fit)
      return aFit - bFit
    })

  const bestFit = sorted[0]
  const alternatives = sorted.slice(1, 3).filter(([_, p]) => p.fit !== 'unlikely')

  // Generate summary text
  let summary = ''
  if (bestFit[1].fit === 'strong' || bestFit[1].fit === 'good') {
    summary = `Strong fit for ${bestFit[1].label}`
    if (alternatives.length > 0) {
      summary += `, also competitive for ${alternatives.map(([_, p]) => p.label).join(', ')}`
    }
  } else if (bestFit[1].fit === 'possible') {
    summary = `Competitive for ${bestFit[1].label}`
    if (alternatives.length > 0) {
      summary += ` and ${alternatives.map(([_, p]) => p.label).join(', ')}`
    }
  } else if (bestFit[1].fit === 'stretch') {
    summary = `May need to target ${bestFit[1].label} or lower divisions`
  } else {
    summary = 'Athletic score suggests limited D1/D2 opportunities'
  }

  return {
    canPredict: true,
    score,
    predictions,
    bestFit: {
      division: bestFit[0],
      label: bestFit[1].label,
      fit: bestFit[1].fit
    },
    alternatives: alternatives.map(([key, p]) => ({
      division: key,
      label: p.label,
      fit: p.fit
    })),
    summary,
    dataSource: '437 placed athletes with division data (Dec 2024)'
  }
}

/**
 * HEIGHT THRESHOLDS BY POSITION -> HeightScore (0-10)
 * Rule: Monotonic - taller never worse
 */
const HEIGHT_THRESHOLDS = {
  goalkeeper: [
    { min: 190, score: 10 },
    { min: 187, score: 9 },
    { min: 184, score: 8 },
    { min: 180, score: 6 },
    { min: 0, score: 4 }
  ],
  defender: [  // Center back
    { min: 188, score: 10 },
    { min: 183, score: 8 },
    { min: 178, score: 6 },
    { min: 0, score: 4 }
  ],
  forward: [  // Striker
    { min: 185, score: 10 },
    { min: 180, score: 8 },
    { min: 175, score: 7 },
    { min: 170, score: 6 },
    { min: 0, score: 4 }
  ],
  midfielder: [  // Central midfielder
    { min: 185, score: 10 },
    { min: 180, score: 8 },
    { min: 172, score: 7 },
    { min: 168, score: 6 },
    { min: 0, score: 4 }
  ],
  fullback: [  // Fullback
    { min: 185, score: 10 },
    { min: 180, score: 8 },
    { min: 172, score: 7 },
    { min: 168, score: 6 },
    { min: 164, score: 5 },
    { min: 0, score: 4 }
  ],
  winger: 'neutral'  // Default 8, extreme (<160) = 6
}

/**
 * MATCH SCORE THRESHOLDS FOR ATTACKERS
 * Maps Adjusted G+A per 90 to Match Score (0-10)
 */
const MATCH_SCORE_THRESHOLDS = {
  attacker: [
    { min: 0.85, score: 10 },
    { min: 0.60, score: 8 },
    { min: 0.40, score: 6 },
    { min: 0.25, score: 4 },
    { min: 0, score: 2 }
  ]
}

// ============================================================================
// ENVIRONMENT SCORE (E)
// ============================================================================

/**
 * Calculate Environment Score
 * E = LeagueMultiplier × 6 (cap at 10)
 * + Training bonus if applicable
 *
 * @param {Object} athlete - Athlete data
 * @param {Array} seasonStats - Season stats for league info
 * @returns {Object} { score, leagueMultiplier, trainingBonus, confidence }
 */
export function calculateEnvironmentScore(athlete, seasonStats = []) {
  // Find highest league from stats
  let highestMultiplier = 0
  let highestLeague = null

  for (const season of seasonStats) {
    const league = season.league || season.division
    const multiplier = getLeagueMultiplier(league)
    if (multiplier > highestMultiplier) {
      highestMultiplier = multiplier
      highestLeague = league
    }
  }

  // Check athlete's current team league if no stats
  if (highestMultiplier === 0 && athlete.current_team_league) {
    highestMultiplier = getLeagueMultiplier(athlete.current_team_league)
    highestLeague = athlete.current_team_league
  }

  // Default to lower league if no data
  if (highestMultiplier === 0) {
    highestMultiplier = LEAGUE_MULTIPLIERS.default
    highestLeague = 'Unknown'
  }

  // Calculate base environment score
  let baseScore = highestMultiplier * 6
  let trainingBonus = 0

  // Training environment bonus (trains with first team)
  if (athlete.trains_with_first_team === true) {
    trainingBonus = 0.5
  }

  // Cap at 10
  const score = Math.min(10, baseScore + trainingBonus)

  return {
    score: Math.round(score * 10) / 10,
    leagueMultiplier: highestMultiplier,
    highestLeague,
    trainingBonus,
    rawScore: baseScore
  }
}

// ============================================================================
// PHYSICAL SCORE (P)
// ============================================================================

/**
 * Get 10m sprint score from time
 */
function get10mSprintScore(time) {
  if (!time || time <= 0) return null
  for (const threshold of SPRINT_THRESHOLDS['10m']) {
    if (time <= threshold.max) return threshold.score
  }
  return 2
}

/**
 * Get 30m sprint score from time
 */
function get30mSprintScore(time) {
  if (!time || time <= 0) return null
  for (const threshold of SPRINT_THRESHOLDS['30m']) {
    if (time <= threshold.max) return threshold.score
  }
  return 2
}

/**
 * Calculate SpeedScore
 * Rule: max(10mScore, 30mScore)
 * Falls back to scout rating or self rating
 *
 * @returns {Object} { score, source, confidence }
 */
export function calculateSpeedScore(athlete) {
  const sprint10m = athlete.sprint_10m_time
  const sprint30m = athlete.sprint_30m_time
  const scoutSpeed = athlete.scout_speed_rating  // 1-10
  const selfSpeed = athlete.self_speed_rating    // 1-10

  const score10m = get10mSprintScore(sprint10m)
  const score30m = get30mSprintScore(sprint30m)

  // If both exist, take max
  if (score10m !== null && score30m !== null) {
    return {
      score: Math.max(score10m, score30m),
      source: 'Measured',
      confidence: 'High',
      details: { score10m, score30m }
    }
  }

  // If only one exists
  if (score10m !== null) {
    return { score: score10m, source: 'Measured (10m)', confidence: 'High' }
  }
  if (score30m !== null) {
    return { score: score30m, source: 'Measured (30m)', confidence: 'High' }
  }

  // Fall back to scout rating
  if (scoutSpeed && scoutSpeed > 0) {
    return { score: Math.min(10, scoutSpeed), source: 'Scout', confidence: 'Medium' }
  }

  // Fall back to self rating
  if (selfSpeed && selfSpeed > 0) {
    return { score: Math.min(10, selfSpeed), source: 'Self', confidence: 'Low' }
  }

  return { score: null, source: 'None', confidence: 'None' }
}

/**
 * Calculate HeightScore based on position
 *
 * @returns {Object} { score, position }
 */
export function calculateHeightScore(heightCm, position) {
  if (!heightCm || heightCm <= 0) return { score: null, position }

  const height = Number(heightCm)
  const posCategory = getPositionCategory(position)

  // Special case: Wingers are neutral
  if (posCategory === 'winger') {
    if (height < 160) return { score: 6, position: posCategory }
    return { score: 8, position: posCategory }
  }

  // Get thresholds for position (use 'defender' for fullbacks if not specified)
  let thresholds = HEIGHT_THRESHOLDS[posCategory]
  if (!thresholds || thresholds === 'neutral') {
    thresholds = HEIGHT_THRESHOLDS.midfielder
  }

  // Find matching threshold (monotonic - taller is never worse)
  for (const threshold of thresholds) {
    if (height >= threshold.min) {
      return { score: threshold.score, position: posCategory }
    }
  }

  return { score: 4, position: posCategory }
}

/**
 * Calculate Physical Score (P)
 * P = 0.70 × SpeedScore + 0.30 × HeightScore
 *
 * @returns {Object} { score, speedScore, heightScore, speedSource, speedConfidence }
 */
export function calculatePhysicalScore(athlete) {
  const speedResult = calculateSpeedScore(athlete)
  const heightResult = calculateHeightScore(athlete.height_cm, athlete.position_primary)

  // If no speed data, can't calculate
  if (speedResult.score === null) {
    return {
      score: null,
      speedScore: null,
      heightScore: heightResult.score,
      speedSource: speedResult.source,
      speedConfidence: speedResult.confidence,
      canCalculate: false
    }
  }

  // If no height, use speed only (not ideal but possible)
  const heightScore = heightResult.score !== null ? heightResult.score : 6

  // P = 0.70 × SpeedScore + 0.30 × HeightScore
  const physicalScore = (0.70 * speedResult.score) + (0.30 * heightScore)

  return {
    score: Math.round(physicalScore * 10) / 10,
    speedScore: speedResult.score,
    heightScore: heightResult.score,
    speedSource: speedResult.source,
    speedConfidence: speedResult.confidence,
    canCalculate: true
  }
}

// ============================================================================
// CONFIDENCE SCORE (Based on games/minutes)
// ============================================================================

/**
 * CONFIDENCE LABELS based on sample size
 * High: 20+ games AND 1800+ minutes
 * Medium: 8-19 games OR 600-1799 minutes
 * Low: <8 games OR <600 minutes
 */
function getConfidenceLabel(games, minutes) {
  if (games >= 20 && minutes >= 1800) return 'High'
  if (games >= 8 || minutes >= 600) return 'Medium'
  return 'Low'
}

/**
 * Calculate Confidence Score (0-10) based on sample size
 * More games/minutes = more confidence in the data
 */
export function calculateConfidenceScore(seasonStats = []) {
  let totalGames = 0
  let totalMinutes = 0

  for (const season of seasonStats) {
    totalGames += season.games_played || 0
    totalMinutes += season.minutes_played || 0
  }

  // Games component (max 5 points)
  let gamesScore = 0
  if (totalGames >= 50) gamesScore = 5
  else if (totalGames >= 30) gamesScore = 4
  else if (totalGames >= 20) gamesScore = 3.5
  else if (totalGames >= 10) gamesScore = 2.5
  else if (totalGames >= 5) gamesScore = 1.5
  else gamesScore = 0.5

  // Minutes component (max 5 points)
  let minutesScore = 0
  if (totalMinutes >= 4000) minutesScore = 5
  else if (totalMinutes >= 2500) minutesScore = 4
  else if (totalMinutes >= 1800) minutesScore = 3.5
  else if (totalMinutes >= 1000) minutesScore = 2.5
  else if (totalMinutes >= 500) minutesScore = 1.5
  else minutesScore = 0.5

  const score = gamesScore + minutesScore
  const label = getConfidenceLabel(totalGames, totalMinutes)

  return {
    score: Math.round(score * 10) / 10,
    label,
    totalGames,
    totalMinutes
  }
}

// ============================================================================
// MATCH SCORE (M) - Position-Specific Production
// ============================================================================

/**
 * Calculate Adjusted G+A per 90 with league multiplier
 * Formula: ((Goals + Assists) / Minutes × 90) × LeagueMultiplier
 */
function calculateAdjustedGAPer90(goals, assists, minutes, leagueMultiplier) {
  if (!minutes || minutes <= 0) return 0
  const rawGAPer90 = ((goals + assists) / minutes) * 90
  return rawGAPer90 * leagueMultiplier
}

/**
 * Map Adjusted G+A per 90 to score (0-10) for attackers
 */
function mapAttackerGAToScore(adjustedGA) {
  for (const threshold of MATCH_SCORE_THRESHOLDS.attacker) {
    if (adjustedGA >= threshold.min) {
      return threshold.score
    }
  }
  return 2
}

/**
 * Calculate Reliability Score for non-attackers
 * Based on minutes played relative to availability
 *
 * @returns {number} 0-10 score
 */
function calculateReliabilityScore(seasonStats = []) {
  let totalMinutes = 0
  let totalPossibleMinutes = 0
  let totalStarts = 0
  let totalGames = 0

  for (const season of seasonStats) {
    const games = season.games_played || 0
    const minutes = season.minutes_played || 0
    const starts = season.starts || games // Assume all games are starts if not specified

    totalGames += games
    totalMinutes += minutes
    totalStarts += starts
    // Assume 90 minutes per game as max
    totalPossibleMinutes += games * 90
  }

  if (totalGames === 0) return { score: 0, minutesScore: 0, startsScore: 0 }

  // Minutes per game (max 6 points)
  const avgMinutes = totalMinutes / totalGames
  let minutesScore = 0
  if (avgMinutes >= 80) minutesScore = 6
  else if (avgMinutes >= 70) minutesScore = 5
  else if (avgMinutes >= 60) minutesScore = 4
  else if (avgMinutes >= 45) minutesScore = 3
  else if (avgMinutes >= 30) minutesScore = 2
  else minutesScore = 1

  // Start ratio (max 4 points)
  const startRatio = totalStarts / totalGames
  let startsScore = 0
  if (startRatio >= 0.9) startsScore = 4
  else if (startRatio >= 0.75) startsScore = 3
  else if (startRatio >= 0.5) startsScore = 2
  else startsScore = 1

  // ReliabilityScore = 0.60 × MinutesScore + 0.40 × StartsScore (scaled to 10)
  const reliabilityScore = (0.60 * minutesScore) + (0.40 * startsScore)

  return {
    score: Math.round(reliabilityScore * 10) / 10,
    minutesScore,
    startsScore,
    avgMinutes: Math.round(avgMinutes),
    startRatio: Math.round(startRatio * 100)
  }
}

/**
 * Calculate Match Score (M) based on position
 *
 * Position-specific formulas:
 * - Attackers (ST, W, 10): Adjusted G+A per 90 → 0-10
 * - Central Mids (6/8): ReliabilityScore base (0-8) + production bonus (+2)
 * - Fullbacks: ReliabilityScore base (0-6) + attacking bonus (+4)
 * - Center Backs: ReliabilityScore base (0-7) + production bonus (+3)
 * - Goalkeepers: ReliabilityScore base (0-6) + starter bonus (+2) + performance (+2)
 *
 * @param {Object} athlete - Athlete data
 * @param {Array} seasonStats - Season stats
 * @returns {Object} { score, breakdown, position }
 */
export function calculateMatchScore(athlete, seasonStats = []) {
  const position = getPositionCategory(athlete.position_primary)

  // Aggregate stats
  let totalGoals = 0
  let totalAssists = 0
  let totalMinutes = 0
  let highestLeagueMultiplier = 0

  for (const season of seasonStats) {
    totalGoals += season.goals || 0
    totalAssists += season.assists || 0
    totalMinutes += season.minutes_played || 0

    const multiplier = getLeagueMultiplier(season.league || season.division)
    if (multiplier > highestLeagueMultiplier) {
      highestLeagueMultiplier = multiplier
    }
  }

  // Default multiplier
  if (highestLeagueMultiplier === 0) {
    highestLeagueMultiplier = LEAGUE_MULTIPLIERS.default
  }

  // Calculate reliability (used for non-attackers)
  const reliability = calculateReliabilityScore(seasonStats)

  let score = 0
  let breakdown = {}

  switch (position) {
    case 'forward':
    case 'winger': {
      // Attackers: Use Adjusted G+A per 90
      const adjustedGA = calculateAdjustedGAPer90(
        totalGoals, totalAssists, totalMinutes, highestLeagueMultiplier
      )
      score = mapAttackerGAToScore(adjustedGA)
      breakdown = {
        method: 'Adjusted G+A per 90',
        adjustedGAPer90: Math.round(adjustedGA * 100) / 100,
        rawGAPer90: totalMinutes > 0 ? Math.round(((totalGoals + totalAssists) / totalMinutes * 90) * 100) / 100 : 0,
        leagueMultiplier: highestLeagueMultiplier
      }
      break
    }

    case 'midfielder': {
      // Central Mids: Reliability base (0-8) + production bonus (+2)
      const baseScore = Math.min(8, reliability.score * 0.8)
      const productionBonus = Math.min(2, (totalGoals + totalAssists) / Math.max(1, seasonStats.length) * 0.2)
      score = Math.min(10, baseScore + productionBonus)
      breakdown = {
        method: 'Reliability + Production',
        reliabilityBase: Math.round(baseScore * 10) / 10,
        productionBonus: Math.round(productionBonus * 10) / 10,
        ...reliability
      }
      break
    }

    case 'defender': {
      // Check if fullback or center back based on position string
      const posLower = (athlete.position_primary || '').toLowerCase()
      const isFullback = posLower.includes('lb') || posLower.includes('rb') ||
                        posLower.includes('left back') || posLower.includes('right back') ||
                        posLower.includes('fullback') || posLower.includes('wing back')

      if (isFullback) {
        // Fullbacks: Reliability base (0-6) + attacking bonus (+4)
        const baseScore = Math.min(6, reliability.score * 0.6)
        const attackingBonus = Math.min(4, totalAssists / Math.max(1, seasonStats.length) * 0.5)
        score = Math.min(10, baseScore + attackingBonus)
        breakdown = {
          method: 'Reliability + Attacking',
          reliabilityBase: Math.round(baseScore * 10) / 10,
          attackingBonus: Math.round(attackingBonus * 10) / 10,
          positionType: 'Fullback',
          ...reliability
        }
      } else {
        // Center Backs: Reliability base (0-7) + production bonus (+3)
        const baseScore = Math.min(7, reliability.score * 0.7)
        const productionBonus = Math.min(3, (totalGoals + totalAssists) / Math.max(1, seasonStats.length) * 0.25)
        score = Math.min(10, baseScore + productionBonus)
        breakdown = {
          method: 'Reliability + Production',
          reliabilityBase: Math.round(baseScore * 10) / 10,
          productionBonus: Math.round(productionBonus * 10) / 10,
          positionType: 'Center Back',
          ...reliability
        }
      }
      break
    }

    case 'goalkeeper': {
      // Goalkeepers: Reliability base (0-6) + starter bonus (+2) + performance (+2)
      const baseScore = Math.min(6, reliability.score * 0.6)
      const starterBonus = reliability.startRatio >= 75 ? 2 : reliability.startRatio >= 50 ? 1 : 0
      // Performance bonus based on clean sheets or saves if available
      const cleanSheets = athlete.clean_sheets || 0
      const performanceBonus = Math.min(2, cleanSheets / Math.max(1, seasonStats.length) * 0.3)
      score = Math.min(10, baseScore + starterBonus + performanceBonus)
      breakdown = {
        method: 'Reliability + Starter + Performance',
        reliabilityBase: Math.round(baseScore * 10) / 10,
        starterBonus,
        performanceBonus: Math.round(performanceBonus * 10) / 10,
        ...reliability
      }
      break
    }

    default:
      score = reliability.score
      breakdown = { method: 'Default (Reliability)', ...reliability }
  }

  return {
    score: Math.round(score * 10) / 10,
    position,
    breakdown
  }
}

// ============================================================================
// YOUTH BONUS
// ============================================================================

/**
 * Calculate Youth Bonus (0-3)
 * Only applies if Physical Score >= 7
 *
 * Based on age at recruitment:
 * - 17 or under: +3
 * - 18: +2
 * - 19: +1
 * - 20+: 0
 */
export function calculateYouthBonus(athlete, physicalScore) {
  // Only apply if physical score is good
  if (physicalScore < 7) {
    return { bonus: 0, eligible: false, reason: 'Physical score below 7' }
  }

  const birthDate = athlete.birth_date || athlete.date_of_birth
  if (!birthDate) {
    return { bonus: 0, eligible: true, reason: 'No birth date' }
  }

  // Calculate age
  const birth = new Date(birthDate)
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age--
  }

  let bonus = 0
  if (age <= 17) bonus = 3
  else if (age === 18) bonus = 2
  else if (age === 19) bonus = 1
  else bonus = 0

  return {
    bonus,
    eligible: true,
    age,
    reason: age <= 19 ? `Age ${age} youth bonus` : 'Age 20+ no bonus'
  }
}

// ============================================================================
// FINAL ATHLETIC SCORE (V3)
// ============================================================================

/**
 * Calculate Final Athletic Score using V3 Algorithm
 *
 * Formula:
 * - Readiness = 0.60 × EnvironmentScore + 0.40 × ConfidenceScore
 * - Performance = MatchScore
 * - Upside = 0.70 × PhysicalScore + 0.30 × YouthBonus (if P >= 7)
 * - Final = 0.30 × Readiness + 0.50 × Performance + 0.20 × Upside
 *
 * @param {Object} athlete - Athlete data
 * @param {Array} seasonStats - Season stats from athlete_season_stats
 * @returns {Object} Complete scoring breakdown
 */
export function calculateAthleticScoreV3(athlete, seasonStats = []) {
  // Calculate all component scores
  const environment = calculateEnvironmentScore(athlete, seasonStats)
  const confidence = calculateConfidenceScore(seasonStats)
  const physical = calculatePhysicalScore(athlete)
  const match = calculateMatchScore(athlete, seasonStats)
  const youthBonus = calculateYouthBonus(athlete, physical.score || 0)

  // Calculate composite scores
  // Readiness = 0.60 × E + 0.40 × Confidence
  const readiness = (0.60 * environment.score) + (0.40 * confidence.score)

  // Performance = Match Score
  const performance = match.score

  // Upside = 0.70 × P + 0.30 × YouthBonus (scaled)
  // YouthBonus is 0-3, scale to 0-10 for calculation
  const scaledYouthBonus = (youthBonus.bonus / 3) * 10
  const upside = physical.canCalculate
    ? (0.70 * physical.score) + (0.30 * scaledYouthBonus)
    : null

  // Final Score = 0.30 × Readiness + 0.50 × Performance + 0.20 × Upside
  let finalScore = null
  let canCalculate = false

  if (performance > 0) {
    // Can calculate even without physical/upside
    const readinessComponent = 0.30 * readiness
    const performanceComponent = 0.50 * performance
    const upsideComponent = upside !== null ? 0.20 * upside : 0

    // Adjust weights if upside unavailable
    if (upside === null) {
      // Redistribute upside weight: 37.5% Readiness, 62.5% Performance
      finalScore = (0.375 * readiness) + (0.625 * performance)
    } else {
      finalScore = readinessComponent + performanceComponent + upsideComponent
    }
    canCalculate = true
  }

  // Determine overall confidence label
  const overallConfidence =
    confidence.label === 'High' && physical.canCalculate ? 'High' :
    confidence.label === 'Medium' || physical.canCalculate ? 'Medium' : 'Low'

  return {
    // Final score (0-10)
    score: finalScore !== null ? Math.round(finalScore * 10) / 10 : null,
    displayScore: finalScore !== null ? Math.round(finalScore * 10) / 10 : '—',
    canCalculate,
    overallConfidence,

    // Component scores
    components: {
      readiness: Math.round(readiness * 10) / 10,
      performance: Math.round(performance * 10) / 10,
      upside: upside !== null ? Math.round(upside * 10) / 10 : null
    },

    // Weights applied
    weights: {
      readiness: upside !== null ? 0.30 : 0.375,
      performance: upside !== null ? 0.50 : 0.625,
      upside: upside !== null ? 0.20 : 0
    },

    // Detailed breakdowns
    breakdown: {
      environment,
      confidence,
      physical,
      match,
      youthBonus
    },

    // Position info
    position: match.position,

    // Data quality indicator
    dataQuality: {
      hasStats: seasonStats.length > 0,
      hasPhysical: physical.canCalculate,
      hasYouthBonus: youthBonus.eligible,
      seasonCount: seasonStats.length,
      ...confidence
    }
  }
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
 * Get athletic score with confidence (OPTION B: Manual + Stats Modifier)
 *
 * Philosophy:
 * - Manual score (subjective) = Your video assessment, the anchor
 * - Stats score (objective) = Calculated from FuPa/Transfermarkt data
 * - Stats Modifier = How much objective stats adjust the manual score (capped ±15)
 * - Physical Bonuses = Height + speed advantages
 *
 * Formula:
 *   If manual exists: Final = Manual + StatsModifier + PhysicalBonuses
 *   If no manual:     Final = StatsScore + PhysicalBonuses
 *
 * The modifier ensures stats can validate or challenge your assessment,
 * but can't completely override it.
 */
export function getAthleticScore(athlete, seasonStats = []) {
    const category = calculateCategoryScore(athlete, ATHLETIC_FIELDS)
    const position = getPositionCategory(athlete.position_primary)

    // ═══════════════════════════════════════════════════════════════════
    // SUBJECTIVE: Manual score from video review (1-10 scale → 0-100)
    // ═══════════════════════════════════════════════════════════════════
    const hasManual = hasValue(athlete.athletic_score)
    const manualScore = hasManual ? Math.round(athlete.athletic_score * 10) : null

    // ═══════════════════════════════════════════════════════════════════
    // OBJECTIVE: Stats-based score from scraped data
    // ═══════════════════════════════════════════════════════════════════
    const statsResult = calculateStatsScore(athlete, seasonStats)
    const statsScore = statsResult.score  // 0-100 or null

    // ═══════════════════════════════════════════════════════════════════
    // PHYSICAL: Height and speed bonuses
    // ═══════════════════════════════════════════════════════════════════
    const heightBonus = calculateHeightBonus(athlete.height_cm, position)
    const speedBonus = calculateSpeedBonus(athlete, position)
    const physicalBonus = heightBonus + speedBonus

    // ═══════════════════════════════════════════════════════════════════
    // OPTION B: Manual as Anchor + Stats Modifier
    // ═══════════════════════════════════════════════════════════════════
    let finalScore = null
    let statsModifier = 0
    let scoreSource = 'none'
    let scoreExplanation = ''

    if (hasManual && statsScore !== null) {
        // BOTH available: Manual is anchor, stats adjust it
        // Modifier = 30% of difference between stats and manual, capped at ±15
        const rawDiff = statsScore - manualScore
        statsModifier = Math.round(rawDiff * 0.3)
        statsModifier = Math.max(-15, Math.min(15, statsModifier))  // Cap at ±15

        finalScore = Math.min(100, Math.max(0, manualScore + statsModifier + physicalBonus))
        scoreSource = 'combined'

        if (statsModifier > 0) {
            scoreExplanation = `Stats validate (+${statsModifier})`
        } else if (statsModifier < 0) {
            scoreExplanation = `Stats challenge (${statsModifier})`
        } else {
            scoreExplanation = 'Stats confirm assessment'
        }
    } else if (hasManual) {
        // Only manual: Use it with physical bonuses
        finalScore = Math.min(100, Math.max(0, manualScore + physicalBonus))
        scoreSource = 'manual'
        scoreExplanation = 'Scout assessment only'
    } else if (statsScore !== null) {
        // Only stats: Use calculated score
        finalScore = Math.min(100, Math.max(0, statsScore + physicalBonus))
        scoreSource = 'calculated'
        scoreExplanation = 'Stats-based (no manual score)'
    }

    // ═══════════════════════════════════════════════════════════════════
    // CONFIDENCE LEVEL
    // ═══════════════════════════════════════════════════════════════════
    const dataFactors = {
        hasManualScore: hasManual,
        hasStats: statsScore !== null,
        hasHeight: hasValue(athlete.height_cm),
        hasSpeed: speedBonus > 0
    }
    const factorCount = Object.values(dataFactors).filter(Boolean).length

    let confidence = 'low'
    let confidenceReason = 'Limited data'

    if (hasManual && statsScore !== null) {
        confidence = 'high'
        confidenceReason = 'Manual + objective stats'
    } else if (factorCount >= 3) {
        confidence = 'high'
        confidenceReason = 'Multiple data points'
    } else if (factorCount === 2) {
        confidence = 'medium'
        confidenceReason = 'Partial data'
    } else if (hasManual) {
        confidence = 'medium'
        confidenceReason = 'Scout assessment only'
    }

    // ═══════════════════════════════════════════════════════════════════
    // RETURN: Full breakdown for transparency
    // ═══════════════════════════════════════════════════════════════════
    return {
        // Final combined score
        score: finalScore,
        displayScore: finalScore !== null ? finalScore : '—',

        // SUBJECTIVE breakdown
        subjective: {
            manualScore,           // Your 1-10 converted to 0-100
            rawManual: athlete.athletic_score,  // Original 1-10 value
            hasManual
        },

        // OBJECTIVE breakdown
        objective: {
            statsScore,            // Calculated from FuPa/TM data
            statsModifier,         // How much stats adjusted manual (±15 max)
            breakdown: statsResult.breakdown,
            dataQuality: statsResult.dataQuality
        },

        // PHYSICAL breakdown
        physical: {
            heightBonus,
            speedBonus,
            totalBonus: physicalBonus
        },

        // Meta
        scoreSource,               // 'combined' | 'manual' | 'calculated' | 'none'
        scoreExplanation,          // Human-readable explanation
        position,
        confidence,
        confidenceReason,
        dataFactors,

        // Legacy fields for backwards compatibility
        baseScore: manualScore || statsScore,
        heightBonus,
        speedBonus,
        statsBreakdown: statsResult.breakdown,
        dataQuality: statsResult.dataQuality,

        ...category,
        label: 'Athletic'
    }
}

// ============================================================================
// RED FLAG DETECTION
// ============================================================================

/**
 * Height thresholds for "good" by position (used for red flags)
 */
const HEIGHT_GOOD_THRESHOLDS = {
  goalkeeper: 183,
  defender: 181,
  forward: 180,
  midfielder: 173,
  fullback: 175,
  winger: 170
}

/**
 * Detect potential red flags in athlete data
 * Returns array of { type, message, severity } objects
 *
 * @param {Object} athlete - Athlete record
 * @param {Array} seasonStats - Season-by-season stats from athlete_season_stats
 * @returns {Array} Red flags with type, message, and severity ('warning' | 'concern')
 */
export function detectRedFlags(athlete, seasonStats = []) {
  const redFlags = []
  const position = getPositionCategory(athlete.position_primary)

  // 1. Missing manual score (no video evaluation)
  if (!hasValue(athlete.athletic_score)) {
    redFlags.push({
      type: 'no_manual_score',
      message: 'No video evaluation score',
      severity: 'concern'
    })
  }

  // 2. Missing speed data
  if (!hasValue(athlete.forty_yard_time) && !hasValue(athlete.sprint_time_20m)) {
    redFlags.push({
      type: 'missing_speed',
      message: 'No speed data recorded',
      severity: 'concern'
    })
  }

  // 3. Height below threshold for position
  const heightThreshold = HEIGHT_GOOD_THRESHOLDS[position]
  if (heightThreshold && hasValue(athlete.height_cm)) {
    if (athlete.height_cm < heightThreshold - 5) {
      redFlags.push({
        type: 'height_low',
        message: `Height (${athlete.height_cm}cm) below typical for ${position}`,
        severity: 'concern'
      })
    }
  } else if (!hasValue(athlete.height_cm)) {
    redFlags.push({
      type: 'missing_height',
      message: 'No height recorded',
      severity: 'concern'
    })
  }

  // Stats-based red flags (if we have stats)
  if (seasonStats && seasonStats.length > 0) {
    // Sort by year descending
    const sorted = [...seasonStats].sort((a, b) =>
      (b.season_year || 0) - (a.season_year || 0)
    )

    // 4. Low minutes played (average < 900 per season = ~10 games × 90min)
    const totalMinutes = sorted.reduce((sum, s) => sum + (s.minutes_played || 0), 0)
    const avgMinutes = sorted.length > 0 ? totalMinutes / sorted.length : 0
    if (avgMinutes > 0 && avgMinutes < 600) {
      redFlags.push({
        type: 'low_minutes',
        message: `Limited playing time (avg ${Math.round(avgMinutes)} min/season)`,
        severity: 'warning'
      })
    }

    // 5. Declining performance (goals + assists trending down)
    if (sorted.length >= 2) {
      const recent = sorted[0]
      const previous = sorted[1]
      const recentContrib = (recent.goals || 0) + (recent.assists || 0)
      const prevContrib = (previous.goals || 0) + (previous.assists || 0)

      // Only flag if previous was significant and dropped >50%
      if (prevContrib >= 5 && recentContrib < prevContrib * 0.5) {
        redFlags.push({
          type: 'declining_performance',
          message: `Production dropped: ${prevContrib} → ${recentContrib} (goals+assists)`,
          severity: 'warning'
        })
      }
    }

    // 6. Tier drop (playing at lower level than before)
    if (sorted.length >= 2) {
      const recentTier = sorted[0].league_tier_computed || sorted[0].league_tier
      const prevTier = sorted[1].league_tier_computed || sorted[1].league_tier

      if (recentTier && prevTier) {
        const recentNum = parseInt(String(recentTier).replace(/\D/g, '')) || 0
        const prevNum = parseInt(String(prevTier).replace(/\D/g, '')) || 0

        if (recentNum > 0 && prevNum > 0 && recentNum > prevNum + 1) {
          redFlags.push({
            type: 'tier_drop',
            message: `Dropped league tiers (${prevNum} → ${recentNum})`,
            severity: 'warning'
          })
        }
      }
    }

    // 7. Very few games in most recent season
    if (sorted.length > 0) {
      const recent = sorted[0]
      const recentGames = recent.games_played || recent.games_total || 0
      if (recentGames > 0 && recentGames < 10) {
        redFlags.push({
          type: 'few_games',
          message: `Only ${recentGames} games in most recent season`,
          severity: 'concern'
        })
      }
    }
  } else {
    // 8. No stats available at all
    redFlags.push({
      type: 'no_stats',
      message: 'No performance stats available',
      severity: 'concern'
    })
  }

  return redFlags
}

/**
 * Get a human-readable explanation of what the stats modifier means
 */
export function getStatsModifierExplanation(statsModifier, statsScore, manualScore) {
  if (statsModifier === 0) {
    return 'Stats align with your assessment'
  }

  const diff = Math.abs(statsModifier)

  if (statsModifier > 0) {
    if (diff >= 10) {
      return 'Stats strongly validate your assessment — performance is even better than expected'
    } else if (diff >= 5) {
      return 'Stats validate your assessment — performance exceeds expectations'
    } else {
      return 'Stats slightly support your assessment'
    }
  } else {
    if (diff >= 10) {
      return 'Stats challenge your assessment — consider re-evaluating'
    } else if (diff >= 5) {
      return 'Stats suggest caution — performance below expectations'
    } else {
      return 'Stats slightly below expectations'
    }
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
    const selfReported = athlete.budget_self_reported

    // Check if we have any budget info
    const hasAUSA = hasValue(min) || hasValue(max)
    const hasSelf = hasValue(selfReported)

    if (!hasAUSA && !hasSelf) {
        return {
            display: '—',
            value: null,
            level: 'unknown',
            label: 'Budget'
        }
    }

    // Primary value for calculations (prefer AUSA max, then min, then self-reported)
    const value = max || min || selfReported

    // Build display string
    let display
    if (hasAUSA && hasSelf) {
        // Show both: AUSA range + client self-reported
        const ausaDisplay = max && min && max !== min
            ? `$${(min / 1000).toFixed(0)}-${(max / 1000).toFixed(0)}k`
            : `$${((max || min) / 1000).toFixed(0)}k`
        display = `${ausaDisplay} (self: $${(selfReported / 1000).toFixed(0)}k)`
    } else if (hasAUSA) {
        display = max && min && max !== min
            ? `$${(min / 1000).toFixed(0)}-${(max / 1000).toFixed(0)}k`
            : `$${((max || min) / 1000).toFixed(0)}k`
    } else {
        display = `$${(selfReported / 1000).toFixed(0)}k (self)`
    }

    // Higher budget = more opportunities
    const level = value >= 30000 ? 'high' : value >= 15000 ? 'medium' : 'low'

    return {
        display,
        value,
        min,
        max,
        selfReported,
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
