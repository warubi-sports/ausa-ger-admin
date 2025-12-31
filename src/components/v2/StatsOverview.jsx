/**
 * StatsOverview - Compact stats display for athlete evaluation
 *
 * Shows at-a-glance:
 * - Germany stats (last 4 years) with league tier
 * - College stats (all seasons)
 * - Key links (video, profile, stats)
 * - Score breakdown with position context
 */

import { memo, useMemo, useState, useEffect } from 'react'
import { Icon } from '../ui'
import {
  getAthleticScore,
  getPositionCategory,
  calculateStatsScore,
  detectRedFlags,
  getStatsModifierExplanation,
  getPlacementBenchmark,
  getDivisionPrediction
} from '../../lib/scoringService'
import { detectSource } from '../../lib/scrapeClient'

/**
 * Format relative time (e.g., "2 days ago", "3 weeks ago")
 */
function formatRelativeTime(dateStr) {
  if (!dateStr) return null
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now - date
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`
  return `${Math.floor(diffDays / 365)}y ago`
}

/**
 * Format league tier display
 */
function formatLeagueTier(season) {
  if (season.league_tier_computed) {
    return `Tier ${season.league_tier_computed}`
  }
  if (season.league_tier) {
    return season.league_tier
  }
  if (season.league_age_group) {
    return season.league_age_group
  }
  return null
}

/**
 * Get tier color class
 */
function getTierColor(tier) {
  if (!tier) return ''
  const tierNum = parseInt(tier.replace(/\D/g, ''))
  if (tierNum <= 3) return 'tier-pro'      // Professional level
  if (tierNum <= 5) return 'tier-semi'     // Semi-pro
  if (tierNum <= 7) return 'tier-amateur'  // Amateur
  return 'tier-youth'
}

/**
 * Get CSS class for division badge
 */
function getDivisionClass(division) {
  if (!division) return ''
  const div = division.toLowerCase()
  if (div.includes('division i') || div.includes('d1') || div === 'ncaa division i') return 'div-d1'
  if (div.includes('division ii') || div.includes('d2') || div === 'ncaa division ii') return 'div-d2'
  if (div.includes('division iii') || div.includes('d3') || div === 'ncaa division iii') return 'div-d3'
  if (div.includes('naia')) return 'div-naia'
  if (div.includes('njcaa') || div.includes('juco')) return 'div-njcaa'
  return 'div-other'
}

/**
 * Format division for display (short form)
 */
function formatDivision(division) {
  if (!division) return '—'
  const div = division.toLowerCase()
  if (div.includes('division i') && !div.includes('ii') && !div.includes('iii')) return 'D1'
  if (div.includes('d1') && !div.includes('d2') && !div.includes('d3')) return 'D1'
  if (div.includes('division ii') || div.includes('d2')) return 'D2'
  if (div.includes('division iii') || div.includes('d3')) return 'D3'
  if (div.includes('naia')) return 'NAIA'
  if (div.includes('njcaa')) return 'NJCAA'
  if (div.includes('juco')) return 'JUCO'
  return division.slice(0, 6)
}

/**
 * Stats Table Row
 */
const StatsRow = memo(function StatsRow({ season, showClub = true }) {
  const tier = formatLeagueTier(season)

  return (
    <tr className={`stats-row ${getTierColor(tier)}`}>
      <td className="season-year">{season.season_year || season.year || '—'}</td>
      {showClub && (
        <td className="club-name" title={season.club_name}>
          {season.club_name?.slice(0, 20) || '—'}
          {season.club_name?.length > 20 && '...'}
        </td>
      )}
      <td className="stat-cell">{season.games_played ?? season.games ?? '—'}</td>
      <td className="stat-cell">{season.goals ?? '—'}</td>
      <td className="stat-cell">{season.assists ?? '—'}</td>
      <td className="stat-cell minutes">{season.minutes_played ?? season.minutes ?? '—'}</td>
      {tier && <td className="tier-badge">{tier}</td>}
    </tr>
  )
})

/**
 * Stats Totals Row
 */
const StatsTotals = memo(function StatsTotals({ stats, label = 'Total' }) {
  const totals = useMemo(() => {
    return stats.reduce((acc, s) => ({
      games: acc.games + (s.games_played || s.games || 0),
      goals: acc.goals + (s.goals || 0),
      assists: acc.assists + (s.assists || 0),
      minutes: acc.minutes + (s.minutes_played || s.minutes || 0)
    }), { games: 0, goals: 0, assists: 0, minutes: 0 })
  }, [stats])

  if (totals.games === 0) return null

  return (
    <tr className="stats-totals">
      <td className="total-label" colSpan={2}>{label}</td>
      <td className="stat-cell">{totals.games}</td>
      <td className="stat-cell">{totals.goals}</td>
      <td className="stat-cell">{totals.assists}</td>
      <td className="stat-cell minutes">{totals.minutes}</td>
    </tr>
  )
})

/**
 * Key Links Bar
 */
const KeyLinks = memo(function KeyLinks({ athlete }) {
  const links = [
    { key: 'highlight_video_url', icon: 'Play', label: 'Highlight', color: 'primary' },
    { key: 'full_game_url', icon: 'Video', label: 'Full Game', color: 'secondary' },
    { key: 'profile_url', icon: 'User', label: 'Profile', color: 'tertiary' },
    { key: 'home_statistics_url', icon: 'BarChart2', label: 'Stats', color: 'tertiary' },
    { key: 'college_statistics_url', icon: 'GraduationCap', label: 'College Stats', color: 'tertiary' },
    { key: 'transfermarkt_url', icon: 'Globe', label: 'TM', color: 'tertiary' },
    { key: 'pipedrive_deal_url', icon: 'Briefcase', label: 'Deal', color: 'tertiary' }
  ]

  const availableLinks = links.filter(l => athlete[l.key])

  if (availableLinks.length === 0) {
    return (
      <div className="key-links empty">
        <span className="no-links">No links available</span>
      </div>
    )
  }

  return (
    <div className="key-links">
      {availableLinks.map(link => (
        <a
          key={link.key}
          href={athlete[link.key]}
          target="_blank"
          rel="noopener noreferrer"
          className={`key-link ${link.color}`}
          title={link.label}
        >
          <Icon name={link.icon} size="sm" />
          <span>{link.label}</span>
        </a>
      ))}
    </div>
  )
})

/**
 * Height thresholds for display context
 */
const HEIGHT_CONTEXT = {
  goalkeeper: { ideal: 187, good: 183, label: 'GK' },
  defender: { ideal: 186, good: 181, label: 'CB' },
  forward: { ideal: 186, good: 180, label: 'ST' },
  midfielder: { ideal: 178, good: 173, label: 'MF' },
  fullback: { ideal: 180, good: 175, label: 'FB' },
  winger: { ideal: 175, good: 170, label: 'WG' }
}

/**
 * Placement Benchmark Section
 * Shows how athlete's score compares to historically placed athletes
 */
const PlacementBenchmarkSection = memo(function PlacementBenchmarkSection({ score }) {
  const benchmark = useMemo(() => getPlacementBenchmark(score), [score])

  if (!benchmark.percentile) return null

  const { percentile, label, comparison, context, benchmarks } = benchmark

  // Calculate position on the scale (0-100%)
  // Map 1-10 score to percentage position
  const scalePosition = ((score - 1) / 9) * 100

  // Marker positions for benchmarks
  const p25Position = ((benchmarks.p25 - 1) / 9) * 100
  const medianPosition = ((benchmarks.median - 1) / 9) * 100
  const p75Position = ((benchmarks.p75 - 1) / 9) * 100

  return (
    <div className="breakdown-section benchmark-section">
      <div className="section-header-edu">
        <Icon name="TrendingUp" size="sm" />
        <span>Placement Benchmark</span>
        <span className={`benchmark-badge ${comparison}`}>
          {label}
        </span>
      </div>
      <div className="section-content-edu">
        {/* Visual Scale */}
        <div className="benchmark-scale">
          <div className="scale-track">
            {/* Benchmark markers */}
            <div
              className="scale-marker p25"
              style={{ left: `${p25Position}%` }}
              title="25th percentile"
            />
            <div
              className="scale-marker median"
              style={{ left: `${medianPosition}%` }}
              title="Median"
            />
            <div
              className="scale-marker p75"
              style={{ left: `${p75Position}%` }}
              title="75th percentile"
            />
            {/* Athlete position */}
            <div
              className={`scale-athlete ${comparison}`}
              style={{ left: `${scalePosition}%` }}
            >
              <span className="athlete-score">{score}</span>
            </div>
          </div>
          <div className="scale-labels">
            <span>1</span>
            <span className="scale-center">Median {benchmarks.median}</span>
            <span>10</span>
          </div>
        </div>

        {/* Context text */}
        <p className="benchmark-context">{context}</p>

        {/* Sample size note */}
        <p className="benchmark-note">
          Based on {benchmark.sampleSize.dataPoints} placed athletes with ratings
        </p>
      </div>
    </div>
  )
})

/**
 * Division Prediction Section
 * Shows which divisions the athlete is competitive for based on historical data
 */
const DivisionPredictionSection = memo(function DivisionPredictionSection({ score }) {
  const prediction = useMemo(() => getDivisionPrediction(score), [score])

  if (!prediction.canPredict) return null

  const { predictions, bestFit, alternatives, summary } = prediction

  // Fit badge colors
  const fitColors = {
    strong: 'fit-strong',
    good: 'fit-good',
    possible: 'fit-possible',
    stretch: 'fit-stretch',
    unlikely: 'fit-unlikely',
    unknown: 'fit-unknown'
  }

  // Division order for display
  const divisionOrder = ['d1', 'd2', 'naia', 'njcaa']

  return (
    <div className="breakdown-section division-prediction-section">
      <div className="section-header-edu">
        <Icon name="Target" size="sm" />
        <span>Division Fit</span>
        <span className={`division-fit-badge ${fitColors[bestFit.fit]}`}>
          {bestFit.label}
        </span>
      </div>
      <div className="section-content-edu">
        {/* Summary Text */}
        <p className="division-summary">{summary}</p>

        {/* Division Grid */}
        <div className="division-grid">
          {divisionOrder.map(divKey => {
            const div = predictions[divKey]
            if (!div) return null
            return (
              <div key={divKey} className={`division-card ${fitColors[div.fit]}`}>
                <span className="division-label">{div.label}</span>
                <span className={`division-fit ${div.fit}`}>
                  {div.fit === 'strong' && '★ Strong'}
                  {div.fit === 'good' && '✓ Good'}
                  {div.fit === 'possible' && '○ Possible'}
                  {div.fit === 'stretch' && '↓ Stretch'}
                  {div.fit === 'unlikely' && '✗ Unlikely'}
                </span>
                <span className="division-stats">
                  avg {div.benchmarks?.avg?.toFixed(1) || '—'}
                </span>
              </div>
            )
          })}
        </div>

        {/* Data source note */}
        <p className="division-note">
          Based on {prediction.dataSource}
        </p>
      </div>
    </div>
  )
})

/**
 * Score Breakdown Card - Educational Design
 * Shows WHERE they played, HOW they performed, and WHY the score is what it is
 */
const ScoreBreakdown = memo(function ScoreBreakdown({ athlete, homeStats = [], onEdit = null }) {
  // Notes editing state
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [editNotesValue, setEditNotesValue] = useState(athlete.notes_internal || '')

  // Sync notes when athlete changes
  useEffect(() => {
    setEditNotesValue(athlete.notes_internal || '')
    setIsEditingNotes(false)
  }, [athlete.id])

  // Handle notes save
  const handleSaveNotes = () => {
    if (onEdit && editNotesValue !== athlete.notes_internal) {
      onEdit('notes_internal', editNotesValue.trim() || null)
    }
    setIsEditingNotes(false)
  }

  const position = getPositionCategory(athlete.position_primary)
  const score = getAthleticScore(athlete, homeStats)
  const { subjective, objective, physical, scoreSource, confidence } = score

  // Get red flags
  const redFlags = useMemo(() => detectRedFlags(athlete, homeStats), [athlete, homeStats])

  // Filter to show only warnings (not missing data concerns, which can be noisy)
  const significantFlags = redFlags.filter(f => f.severity === 'warning' || f.type === 'declining_performance')

  // Get height context for position
  const heightContext = HEIGHT_CONTEXT[position] || HEIGHT_CONTEXT.midfielder

  // Sort home stats by year (most recent first) for mini display
  const sortedStats = useMemo(() => {
    return [...homeStats].sort((a, b) => (b.season_year || 0) - (a.season_year || 0)).slice(0, 3)
  }, [homeStats])

  // Get stats modifier explanation
  const modifierExplanation = scoreSource === 'combined'
    ? getStatsModifierExplanation(objective.statsModifier, objective.statsScore, subjective.manualScore)
    : null

  // Don't show if no data at all
  if (!subjective.hasManual && objective.statsScore === null) {
    return null
  }

  return (
    <div className="score-breakdown-edu">
      {/* Header */}
      <div className="breakdown-edu-header">
        <span className="position-tag">{position.toUpperCase()}</span>
        <span className={`confidence-tag ${confidence}`}>
          {confidence === 'high' ? '●●●' : confidence === 'medium' ? '●●○' : '●○○'} {confidence}
        </span>
      </div>

      {/* Main Score Display */}
      <div className="score-final-display">
        <div className="final-score-circle">
          <span className="final-number">{score.displayScore}</span>
          <span className="final-label">Final</span>
        </div>
      </div>

      {/* Section: Your Assessment */}
      <div className="breakdown-section">
        <div className="section-header-edu">
          <Icon name="Eye" size="sm" />
          <span>Your Assessment</span>
        </div>
        <div className="section-content-edu">
          {subjective.hasManual ? (
            <>
              <div className="assessment-score">
                <span className="score-value">{subjective.rawManual}</span>
                <span className="score-scale">/10</span>
                <span className="score-converted">→ {subjective.manualScore} points</span>
              </div>
              <p className="assessment-hint">Video evaluation score</p>
            </>
          ) : (
            <p className="not-set-text">No video evaluation yet — add rating above</p>
          )}
        </div>
      </div>

      {/* Section: Placement Benchmark */}
      {subjective.hasManual && (
        <PlacementBenchmarkSection score={subjective.rawManual} />
      )}

      {/* Section: Division Prediction */}
      {subjective.hasManual && (
        <DivisionPredictionSection score={subjective.rawManual} />
      )}

      {/* Section: Stats Performance */}
      {(objective.statsScore !== null || sortedStats.length > 0) && (
        <div className="breakdown-section">
          <div className="section-header-edu">
            <Icon name="BarChart2" size="sm" />
            <span>Stats Performance</span>
            {scoreSource === 'combined' && (
              <span className={`modifier-badge ${objective.statsModifier > 0 ? 'positive' : objective.statsModifier < 0 ? 'negative' : ''}`}>
                {objective.statsModifier > 0 ? '↑' : objective.statsModifier < 0 ? '↓' : '='} {objective.statsModifier > 0 ? '+' : ''}{objective.statsModifier}
              </span>
            )}
          </div>
          <div className="section-content-edu">
            {/* Mini Stats Table */}
            {sortedStats.length > 0 && (
              <div className="mini-stats-table">
                {sortedStats.map((s, i) => (
                  <div key={i} className="mini-stats-row">
                    <span className="mini-year">{s.season_year || '—'}</span>
                    <span className="mini-club" title={s.club_name}>{s.club_name?.slice(0, 15) || '—'}{s.club_name?.length > 15 ? '...' : ''}</span>
                    <span className="mini-stat">{s.goals ?? 0}G</span>
                    <span className="mini-stat">{s.assists ?? 0}A</span>
                    <span className="mini-stat games">{s.games_played ?? s.games_total ?? 0}gp</span>
                  </div>
                ))}
              </div>
            )}

            {/* Stats Score */}
            {objective.statsScore !== null && (
              <div className="stats-score-display">
                <span className="stats-score-value">{objective.statsScore}</span>
                <span className="stats-score-label">/100 stats score</span>
              </div>
            )}

            {/* Modifier Explanation */}
            {modifierExplanation && (
              <p className="modifier-explanation">{modifierExplanation}</p>
            )}
          </div>
        </div>
      )}

      {/* Section: Physical Attributes */}
      <div className="breakdown-section physical-section">
        <div className="section-header-edu">
          <Icon name="Activity" size="sm" />
          <span>Physical</span>
          {physical.totalBonus !== 0 && (
            <span className="modifier-badge positive">+{physical.totalBonus}</span>
          )}
        </div>
        <div className="section-content-edu physical-content">
          {/* Height */}
          <div className="physical-row">
            <span className="physical-label">Height</span>
            {athlete.height_cm ? (
              <span className="physical-value">
                {athlete.height_cm}cm
                {athlete.height_cm >= heightContext.ideal && (
                  <span className="physical-badge good">✓ Ideal for {heightContext.label}</span>
                )}
                {athlete.height_cm >= heightContext.good && athlete.height_cm < heightContext.ideal && (
                  <span className="physical-badge okay">Good for {heightContext.label}</span>
                )}
                {athlete.height_cm < heightContext.good && (
                  <span className="physical-badge low">Below avg for {heightContext.label}</span>
                )}
              </span>
            ) : (
              <span className="physical-value not-set">Not recorded</span>
            )}
          </div>

          {/* Speed */}
          <div className="physical-row">
            <span className="physical-label">Speed</span>
            {athlete.forty_yard_time || athlete.sprint_time_20m ? (
              <span className="physical-value">
                {athlete.forty_yard_time && `${athlete.forty_yard_time}s (40yd)`}
                {athlete.sprint_time_20m && `${athlete.sprint_time_20m}s (20m)`}
                {physical.speedBonus > 0 && <span className="physical-badge good">+{physical.speedBonus} bonus</span>}
              </span>
            ) : (
              <span className="physical-value not-set">Not recorded</span>
            )}
          </div>
        </div>
      </div>

      {/* Section: Red Flags (only if significant) */}
      {significantFlags.length > 0 && (
        <div className="breakdown-section red-flags-section">
          <div className="section-header-edu warning">
            <Icon name="AlertTriangle" size="sm" />
            <span>Red Flags</span>
          </div>
          <div className="section-content-edu">
            <ul className="red-flags-list-edu">
              {significantFlags.map((flag, i) => (
                <li key={i} className={`red-flag-item-edu ${flag.severity}`}>
                  <Icon name="AlertCircle" size="xs" />
                  <span>{flag.message}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Section: Quick Notes */}
      <div className="breakdown-section notes-section">
        <div className="section-header-edu">
          <Icon name="StickyNote" size="sm" />
          <span>Notes</span>
          {onEdit && !isEditingNotes && (
            <button
              className="edit-notes-btn"
              onClick={() => setIsEditingNotes(true)}
              title="Edit notes"
            >
              <Icon name="Edit2" size="xs" />
            </button>
          )}
        </div>
        <div className="section-content-edu notes-content">
          {isEditingNotes ? (
            <div className="notes-edit-group">
              <textarea
                className="notes-textarea"
                value={editNotesValue}
                onChange={(e) => setEditNotesValue(e.target.value)}
                onBlur={handleSaveNotes}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setEditNotesValue(athlete.notes_internal || '')
                    setIsEditingNotes(false)
                  }
                }}
                placeholder="Add notes about this athlete (captain, injuries, attitude, etc.)"
                rows={3}
                autoFocus
                maxLength={500}
              />
              <div className="notes-edit-hint">
                <span>{editNotesValue.length}/500</span>
                <span>Press Escape to cancel</span>
              </div>
            </div>
          ) : (
            <div
              className={`notes-display ${!athlete.notes_internal ? 'empty' : ''} ${onEdit ? 'clickable' : ''}`}
              onClick={() => onEdit && setIsEditingNotes(true)}
            >
              {athlete.notes_internal || 'No notes yet. Click to add.'}
            </div>
          )}
        </div>
      </div>

      {/* Final Calculation Summary */}
      <div className="breakdown-summary">
        <div className="summary-line">
          <span className="summary-label">
            {scoreSource === 'combined' ? 'Your Rating + Stats Adjustment' :
             scoreSource === 'manual' ? 'Your Rating' :
             scoreSource === 'calculated' ? 'Stats-based Score' : '—'}
          </span>
          <span className="summary-value">{score.displayScore}</span>
        </div>
        {objective.dataQuality && (
          <span className={`quality-pill ${objective.dataQuality}`}>
            {objective.dataQuality === 'high' ? 'High' : objective.dataQuality === 'medium' ? 'Medium' : 'Low'} Quality Data
          </span>
        )}
      </div>
    </div>
  )
})

/**
 * Main StatsOverview Component
 */
export const StatsOverview = memo(function StatsOverview({
  athlete,
  homeStats = [],
  collegeStats = [],  // Normalized college stats from college_season_stats table
  loading = false,
  error = null,
  compact = false,
  onRefresh = null,
  refreshing = false,
  onEditUrl = null,
  onEdit = null
}) {
  // Detect source from home_statistics_url
  const statsUrl = athlete.home_statistics_url
  const source = statsUrl ? detectSource(statsUrl) : null
  const lastScraped = athlete.stats_last_scraped_at

  // Editable URL state
  const [isEditingUrl, setIsEditingUrl] = useState(false)
  const [editUrlValue, setEditUrlValue] = useState(statsUrl || '')

  // Handle URL save
  const handleSaveUrl = () => {
    if (onEditUrl && editUrlValue !== statsUrl) {
      onEditUrl('home_statistics_url', editUrlValue.trim() || null)
    }
    setIsEditingUrl(false)
  }

  // Handle URL key events
  const handleUrlKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSaveUrl()
    } else if (e.key === 'Escape') {
      setEditUrlValue(statsUrl || '')
      setIsEditingUrl(false)
    }
  }

  // Sync editUrlValue when athlete changes
  useEffect(() => {
    setEditUrlValue(statsUrl || '')
    setIsEditingUrl(false)
  }, [athlete.id])

  // Process college stats - prefer normalized data, fall back to denormalized columns
  const processedCollegeStats = useMemo(() => {
    // If we have normalized college stats from the table, use those
    if (collegeStats && collegeStats.length > 0) {
      return collegeStats.map(s => ({
        year: s.season_year,
        season_year: s.season_year,
        club_name: s.school_name,
        school_name: s.school_name,
        division: s.division,
        games: s.games_played || 0,
        games_played: s.games_played || 0,
        games_started: s.games_started || 0,
        goals: s.goals || 0,
        assists: s.assists || 0,
        points: s.points || 0,
        minutes: s.minutes_played || 0,
        minutes_played: s.minutes_played || 0
      }))
    }

    // Fall back to denormalized athlete columns
    const stats = []
    for (let year = 1; year <= 5; year++) {
      const games = athlete[`college_year_${year}_games`]
      const goals = athlete[`college_year_${year}_goals`]
      if (games || goals) {
        stats.push({
          year: `Year ${year}`,
          club_name: athlete[`college_year_${year}_club`],
          division: athlete[`college_year_${year}_division`],
          games: games || 0,
          goals: goals || 0,
          assists: athlete[`college_year_${year}_assists`] || 0,
          minutes: athlete[`college_year_${year}_minutes`] || 0
        })
      }
    }
    return stats
  }, [athlete, collegeStats])

  // Sort home stats by year (most recent first)
  const sortedHomeStats = useMemo(() => {
    return [...homeStats].sort((a, b) => (b.season_year || 0) - (a.season_year || 0))
  }, [homeStats])

  // Take last 4 years
  const recentHomeStats = sortedHomeStats.slice(0, 4)

  if (loading) {
    return (
      <div className="stats-overview loading">
        <div className="loading-spinner" />
        <span>Loading stats...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="stats-overview error">
        <Icon name="AlertCircle" size="sm" />
        <span>{error}</span>
      </div>
    )
  }

  const hasHomeStats = recentHomeStats.length > 0
  const hasCollegeStats = processedCollegeStats.length > 0
  const hasAnyStats = hasHomeStats || hasCollegeStats

  return (
    <div className={`stats-overview ${compact ? 'compact' : ''}`}>
      {/* Key Links */}
      <KeyLinks athlete={athlete} />

      {/* No Stats State */}
      {!hasAnyStats && (
        <div className="no-stats">
          <Icon name="BarChart2" size="md" />
          <p>No stats available</p>
          <span className="hint">Add stats via FuPa/Transfermarkt scraping</span>
        </div>
      )}

      {/* Home Country Stats (Germany, etc.) */}
      {hasHomeStats && (
        <div className="stats-section home-stats">
          <div className="stats-header">
            <h4 className="section-title">
              <Icon name="Flag" size="sm" />
              <span>Home Stats ({recentHomeStats.length} seasons)</span>
            </h4>
            <div className="stats-meta-actions">
              {/* Source Link with Edit */}
              {isEditingUrl ? (
                <div className="url-edit-group">
                  <input
                    type="url"
                    className="url-edit-input"
                    value={editUrlValue}
                    onChange={(e) => setEditUrlValue(e.target.value)}
                    onBlur={handleSaveUrl}
                    onKeyDown={handleUrlKeyDown}
                    placeholder="https://fupa.net/player/..."
                    autoFocus
                  />
                  <button
                    className="url-edit-cancel"
                    onClick={() => {
                      setEditUrlValue(statsUrl || '')
                      setIsEditingUrl(false)
                    }}
                    title="Cancel"
                  >
                    <Icon name="X" size="xs" />
                  </button>
                </div>
              ) : (
                <div className="source-badge-group">
                  {statsUrl ? (
                    <a
                      href={statsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`source-badge ${source}`}
                      title={`View on ${source === 'fupa' ? 'FuPa' : source === 'transfermarkt' ? 'Transfermarkt' : 'Source'}`}
                    >
                      {source === 'fupa' ? '⚽' : source === 'transfermarkt' ? '📊' : '🔗'}
                      <span>{source === 'fupa' ? 'FuPa' : source === 'transfermarkt' ? 'TM' : 'Source'}</span>
                    </a>
                  ) : (
                    <span className="source-badge empty">No source</span>
                  )}
                  {onEditUrl && (
                    <button
                      className="edit-url-btn"
                      onClick={() => setIsEditingUrl(true)}
                      title="Edit stats URL"
                    >
                      <Icon name="Edit2" size="xs" />
                    </button>
                  )}
                </div>
              )}
              {/* Last Updated */}
              {lastScraped && !isEditingUrl && (
                <span className="last-updated" title={new Date(lastScraped).toLocaleString()}>
                  {formatRelativeTime(lastScraped)}
                </span>
              )}
              {/* Refresh Button */}
              {onRefresh && !isEditingUrl && (
                <button
                  className={`refresh-btn ${refreshing ? 'refreshing' : ''}`}
                  onClick={onRefresh}
                  disabled={refreshing}
                  title="Refresh stats"
                >
                  <Icon name={refreshing ? 'Loader' : 'RefreshCw'} size="xs" />
                </button>
              )}
            </div>
          </div>
          <table className="stats-table">
            <thead>
              <tr>
                <th>Year</th>
                <th>Club</th>
                <th>GP</th>
                <th>G</th>
                <th>A</th>
                <th>Min</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {recentHomeStats.map((season, i) => (
                <StatsRow key={i} season={season} />
              ))}
              <StatsTotals stats={recentHomeStats} label="Home Total" />
            </tbody>
          </table>
        </div>
      )}

      {/* College Stats */}
      {hasCollegeStats && (
        <div className="stats-section college-stats">
          <h4 className="section-title">
            <Icon name="GraduationCap" size="sm" />
            <span>College Stats ({processedCollegeStats.length} seasons)</span>
            {/* Show transfer badge if multiple schools */}
            {(() => {
              const schools = new Set(processedCollegeStats.map(s => s.school_name || s.club_name).filter(Boolean))
              return schools.size > 1 ? <span className="transfer-indicator">Transfer</span> : null
            })()}
          </h4>
          <table className="stats-table college-stats-table">
            <thead>
              <tr>
                <th>Year</th>
                <th>School</th>
                <th>Div</th>
                <th>GP</th>
                <th>G</th>
                <th>A</th>
                <th>Min</th>
              </tr>
            </thead>
            <tbody>
              {processedCollegeStats.map((season, i) => (
                <tr key={i} className="stats-row college-row">
                  <td className="season-year">{season.year || season.season_year || '—'}</td>
                  <td className="school-name" title={season.school_name || season.club_name}>
                    {(season.school_name || season.club_name)?.slice(0, 18) || '—'}
                    {(season.school_name || season.club_name)?.length > 18 && '...'}
                  </td>
                  <td className="division-cell">
                    {season.division ? (
                      <span className={`division-badge-sm ${getDivisionClass(season.division)}`}>
                        {formatDivision(season.division)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="stat-cell">{season.games_played ?? season.games ?? '—'}</td>
                  <td className="stat-cell">{season.goals ?? '—'}</td>
                  <td className="stat-cell">{season.assists ?? '—'}</td>
                  <td className="stat-cell minutes">{season.minutes_played ?? season.minutes ?? '—'}</td>
                </tr>
              ))}
              <StatsTotals stats={processedCollegeStats} label="College Total" />
            </tbody>
          </table>
        </div>
      )}

      {/* Score Breakdown */}
      {hasAnyStats && (
        <ScoreBreakdown athlete={athlete} homeStats={homeStats} onEdit={onEdit} />
      )}
    </div>
  )
})

export default StatsOverview
