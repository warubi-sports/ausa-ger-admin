/**
 * AthleteTable - Dense table view for scanning athletes
 *
 * Default columns:
 * 1. Name
 * 2. Position
 * 3. Status
 * 4. Athletic Score
 * 5. Academic Score
 * 6. Readiness
 * 7. Recruiting Class
 * 8. Sport
 * 9. Budget
 * 10. Eligibility
 * 11. Video
 * 12. Latest Stats
 */

import { useMemo } from 'react'
import { Icon } from '../ui'
import {
  getAthleticScore,
  getAcademicScore,
  getProfileReadiness
} from '../../lib/scoringService'

// Score badge colors
const getScoreColor = (score, max = 100) => {
  const pct = (score / max) * 100
  if (pct >= 80) return 'green'
  if (pct >= 60) return 'amber'
  if (pct >= 40) return 'orange'
  return 'red'
}

// Format budget
const formatBudget = (min, max) => {
  if (!min && !max) return '—'
  const formatK = (n) => n >= 1000 ? `${Math.round(n/1000)}k` : n
  if (min && max && min !== max) return `${formatK(min)}-${formatK(max)}`
  return formatK(min || max)
}

// Get eligibility badges
const getEligibility = (athlete) => {
  const badges = []
  if (athlete.eligible_ncaa_d1) badges.push('D1')
  if (athlete.eligible_ncaa_d2) badges.push('D2')
  if (athlete.eligible_ncaa_d3) badges.push('D3')
  if (athlete.eligible_naia) badges.push('NAIA')
  if (athlete.eligible_njcaa) badges.push('NJCAA')
  return badges.length ? badges.join(', ') : '—'
}

// Table row component
function TableRow({ athlete, isSelected, onSelect }) {
  // Calculate scores
  const athleticResult = useMemo(() => getAthleticScore(athlete), [athlete])
  const academicResult = useMemo(() => getAcademicScore(athlete), [athlete])
  const readinessResult = useMemo(() => getProfileReadiness(athlete), [athlete])

  const athleticScore = athleticResult?.score || 0
  const academicScore = academicResult?.score || 0
  const readiness = readinessResult?.percentage || 0

  return (
    <tr
      className={`v3-table-row ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(athlete)}
    >
      {/* Name */}
      <td className="v3-cell-name">
        <span className="v3-athlete-name">
          {athlete.first_name} {athlete.last_name}
        </span>
      </td>

      {/* Position */}
      <td className="v3-cell-position">
        {athlete.position_primary || '—'}
      </td>

      {/* Status */}
      <td className="v3-cell-status">
        <span className={`v3-status-badge ${(athlete.process_status || '').toLowerCase().replace(/\s+/g, '-')}`}>
          {athlete.process_status || '—'}
        </span>
      </td>

      {/* Athletic Score */}
      <td className="v3-cell-score">
        <span className={`v3-score-badge ${getScoreColor(athleticScore)}`}>
          {athleticScore > 0 ? athleticScore.toFixed(0) : '—'}
        </span>
      </td>

      {/* Academic Score */}
      <td className="v3-cell-score">
        <span className={`v3-score-badge ${getScoreColor(academicScore)}`}>
          {academicScore > 0 ? academicScore.toFixed(0) : '—'}
        </span>
      </td>

      {/* Readiness */}
      <td className="v3-cell-readiness">
        <div className="v3-readiness-bar">
          <div
            className={`v3-readiness-fill ${getScoreColor(readiness)}`}
            style={{ width: `${readiness}%` }}
          />
        </div>
        <span className="v3-readiness-pct">{readiness}%</span>
      </td>

      {/* Recruiting Class */}
      <td className="v3-cell-class">
        {athlete.recruiting_class || '—'}
      </td>

      {/* Sport */}
      <td className="v3-cell-sport">
        {athlete.sport || '—'}
      </td>

      {/* Budget */}
      <td className="v3-cell-budget">
        {formatBudget(athlete.budget_min, athlete.budget_max)}
      </td>

      {/* Eligibility */}
      <td className="v3-cell-eligibility">
        {getEligibility(athlete)}
      </td>

      {/* Video */}
      <td className="v3-cell-video">
        {athlete.highlight_video_url ? (
          <a
            href={athlete.highlight_video_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="v3-video-link"
          >
            <Icon name="Play" size="sm" />
          </a>
        ) : (
          <span className="v3-no-video">—</span>
        )}
      </td>

      {/* Stats */}
      <td className="v3-cell-stats">
        {athlete.home_stats_season_1_games ? (
          <span className="v3-stats-summary">
            {athlete.home_stats_season_1_games}G
            {athlete.home_stats_season_1_goals ? ` ${athlete.home_stats_season_1_goals}⚽` : ''}
            {athlete.home_stats_season_1_assists ? ` ${athlete.home_stats_season_1_assists}A` : ''}
          </span>
        ) : '—'}
      </td>
    </tr>
  )
}

// Loading skeleton
function TableSkeleton() {
  return (
    <tbody>
      {[...Array(10)].map((_, i) => (
        <tr key={i} className="v3-table-row skeleton">
          <td><div className="skeleton-text" style={{ width: '120px' }} /></td>
          <td><div className="skeleton-text" style={{ width: '60px' }} /></td>
          <td><div className="skeleton-badge" /></td>
          <td><div className="skeleton-badge" /></td>
          <td><div className="skeleton-badge" /></td>
          <td><div className="skeleton-bar" /></td>
          <td><div className="skeleton-text" style={{ width: '40px' }} /></td>
          <td><div className="skeleton-text" style={{ width: '60px' }} /></td>
          <td><div className="skeleton-text" style={{ width: '50px' }} /></td>
          <td><div className="skeleton-text" style={{ width: '60px' }} /></td>
          <td><div className="skeleton-icon" /></td>
          <td><div className="skeleton-text" style={{ width: '70px' }} /></td>
        </tr>
      ))}
    </tbody>
  )
}

export function AthleteTable({ athletes, selectedId, onSelect, isLoading }) {
  return (
    <div className="v3-table-container">
      <table className="v3-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Position</th>
            <th>Status</th>
            <th>Athletic</th>
            <th>Academic</th>
            <th>Ready</th>
            <th>Class</th>
            <th>Sport</th>
            <th>Budget</th>
            <th>Eligible</th>
            <th>Video</th>
            <th>Stats</th>
          </tr>
        </thead>

        {isLoading ? (
          <TableSkeleton />
        ) : (
          <tbody>
            {athletes.map(athlete => (
              <TableRow
                key={athlete.athlete_id}
                athlete={athlete}
                isSelected={athlete.athlete_id === selectedId}
                onSelect={onSelect}
              />
            ))}

            {athletes.length === 0 && (
              <tr>
                <td colSpan={12} className="v3-empty-state">
                  <Icon name="Users" size="xl" />
                  <p>No athletes found</p>
                </td>
              </tr>
            )}
          </tbody>
        )}
      </table>
    </div>
  )
}
