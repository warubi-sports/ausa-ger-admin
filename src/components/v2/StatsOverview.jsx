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
import { detectSource } from '../../lib/scrapeClient'
import {
  formatRelativeTime,
  getDivisionClass,
  formatDivision,
  StatsRow,
  StatsTotals,
  KeyLinks,
  ScoreBreakdown
} from './stats-overview'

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
        <HomeStatsSection
          recentHomeStats={recentHomeStats}
          statsUrl={statsUrl}
          source={source}
          lastScraped={lastScraped}
          isEditingUrl={isEditingUrl}
          editUrlValue={editUrlValue}
          setEditUrlValue={setEditUrlValue}
          setIsEditingUrl={setIsEditingUrl}
          handleSaveUrl={handleSaveUrl}
          handleUrlKeyDown={handleUrlKeyDown}
          onEditUrl={onEditUrl}
          onRefresh={onRefresh}
          refreshing={refreshing}
        />
      )}

      {/* College Stats */}
      {hasCollegeStats && (
        <CollegeStatsSection processedCollegeStats={processedCollegeStats} />
      )}

      {/* Score Breakdown */}
      {hasAnyStats && (
        <ScoreBreakdown athlete={athlete} homeStats={homeStats} onEdit={onEdit} />
      )}
    </div>
  )
})

/**
 * Home Stats Section - Germany/Home country stats with URL editing
 */
const HomeStatsSection = memo(function HomeStatsSection({
  recentHomeStats,
  statsUrl,
  source,
  lastScraped,
  isEditingUrl,
  editUrlValue,
  setEditUrlValue,
  setIsEditingUrl,
  handleSaveUrl,
  handleUrlKeyDown,
  onEditUrl,
  onRefresh,
  refreshing
}) {
  return (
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
  )
})

/**
 * College Stats Section - US college stats with division badges
 */
const CollegeStatsSection = memo(function CollegeStatsSection({ processedCollegeStats }) {
  // Check for transfer indicator (multiple schools)
  const schools = new Set(processedCollegeStats.map(s => s.school_name || s.club_name).filter(Boolean))
  const isTransfer = schools.size > 1

  return (
    <div className="stats-section college-stats">
      <h4 className="section-title">
        <Icon name="GraduationCap" size="sm" />
        <span>College Stats ({processedCollegeStats.length} seasons)</span>
        {isTransfer && <span className="transfer-indicator">Transfer</span>}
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
  )
})

export default StatsOverview
