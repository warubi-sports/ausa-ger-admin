/**
 * StatsOverview - Compact stats display for athlete evaluation
 *
 * Shows at-a-glance:
 * - Germany stats (last 4 years) with league tier
 * - College stats (all seasons)
 * - Key links (video, profile, stats)
 * - Score breakdown with position context
 */

import { memo, useMemo } from 'react'
import { Icon } from '../ui'
import {
  getAthleticScore,
  getPositionCategory,
  calculateStatsScore
} from '../../lib/scoringService'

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
 * Score Breakdown Card - Shows subjective vs objective breakdown
 */
const ScoreBreakdown = memo(function ScoreBreakdown({ athlete, homeStats = [] }) {
  const position = getPositionCategory(athlete.position_primary)
  const score = getAthleticScore(athlete, homeStats)

  // Destructure the new breakdown structure
  const { subjective, objective, physical, scoreSource, scoreExplanation, confidence } = score

  return (
    <div className="score-breakdown">
      {/* Header with position and confidence */}
      <div className="breakdown-header">
        <span className="position-badge">{position.toUpperCase()}</span>
        <span className={`confidence-badge ${confidence}`}>
          {confidence === 'high' ? '●●●' : confidence === 'medium' ? '●●○' : '●○○'} {confidence}
        </span>
      </div>

      {/* Final Score Display */}
      <div className="final-score-display">
        <div className="score-ring large">
          <span className="score-value">{score.displayScore}</span>
          <span className="score-label">Final</span>
        </div>
        <span className="score-explanation">{scoreExplanation}</span>
      </div>

      {/* Subjective vs Objective Breakdown */}
      <div className="score-components">
        {/* Subjective: Manual Assessment */}
        <div className={`component-card subjective ${subjective.hasManual ? 'has-data' : 'no-data'}`}>
          <div className="component-header">
            <Icon name="Eye" size="xs" />
            <span>Your Assessment</span>
          </div>
          <div className="component-value">
            {subjective.hasManual ? (
              <>
                <span className="big-number">{subjective.rawManual}</span>
                <span className="scale">/10</span>
                <span className="converted">({subjective.manualScore})</span>
              </>
            ) : (
              <span className="missing">Not rated</span>
            )}
          </div>
        </div>

        {/* Objective: Stats-based */}
        <div className={`component-card objective ${objective.statsScore !== null ? 'has-data' : 'no-data'}`}>
          <div className="component-header">
            <Icon name="BarChart2" size="xs" />
            <span>Stats Score</span>
          </div>
          <div className="component-value">
            {objective.statsScore !== null ? (
              <>
                <span className="big-number">{objective.statsScore}</span>
                <span className="scale">/100</span>
              </>
            ) : (
              <span className="missing">No stats</span>
            )}
          </div>
          {objective.breakdown?.seasonCount > 0 && (
            <div className="component-meta">
              {objective.breakdown.seasonCount} seasons • {objective.breakdown.goalsPerGame} G/gm
            </div>
          )}
        </div>
      </div>

      {/* Stats Modifier (only if both manual and stats exist) */}
      {scoreSource === 'combined' && (
        <div className="stats-modifier">
          <span className="modifier-label">Stats adjustment:</span>
          <span className={`modifier-value ${objective.statsModifier > 0 ? 'positive' : objective.statsModifier < 0 ? 'negative' : 'neutral'}`}>
            {objective.statsModifier > 0 ? '+' : ''}{objective.statsModifier}
          </span>
          <span className="modifier-cap">(max ±15)</span>
        </div>
      )}

      {/* Physical Bonuses */}
      {physical.totalBonus !== 0 && (
        <div className="physical-bonuses">
          <span className="bonus-label">Physical:</span>
          {physical.heightBonus !== 0 && (
            <span className={`bonus ${physical.heightBonus > 0 ? 'positive' : 'negative'}`}>
              Height {physical.heightBonus > 0 ? '+' : ''}{physical.heightBonus}
            </span>
          )}
          {physical.speedBonus !== 0 && (
            <span className="bonus positive">
              Speed +{physical.speedBonus}
            </span>
          )}
        </div>
      )}

      {/* Data Quality */}
      {objective.dataQuality && (
        <div className="data-quality">
          <span className={`quality-badge ${objective.dataQuality}`}>
            {objective.dataQuality} quality data
          </span>
        </div>
      )}
    </div>
  )
})

/**
 * Main StatsOverview Component
 */
export const StatsOverview = memo(function StatsOverview({
  athlete,
  homeStats = [],
  loading = false,
  error = null,
  compact = false
}) {
  // Process college stats from athlete record
  const collegeStats = useMemo(() => {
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
  }, [athlete])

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
  const hasCollegeStats = collegeStats.length > 0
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
          <h4 className="section-title">
            <Icon name="Flag" size="sm" />
            <span>Home Stats ({recentHomeStats.length} seasons)</span>
          </h4>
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
            <span>College Stats ({collegeStats.length} seasons)</span>
          </h4>
          <table className="stats-table">
            <thead>
              <tr>
                <th>Year</th>
                <th>School</th>
                <th>GP</th>
                <th>G</th>
                <th>A</th>
                <th>Min</th>
              </tr>
            </thead>
            <tbody>
              {collegeStats.map((season, i) => (
                <StatsRow key={i} season={season} />
              ))}
              <StatsTotals stats={collegeStats} label="College Total" />
            </tbody>
          </table>
        </div>
      )}

      {/* Score Breakdown */}
      {hasAnyStats && (
        <ScoreBreakdown athlete={athlete} homeStats={homeStats} />
      )}
    </div>
  )
})

export default StatsOverview
