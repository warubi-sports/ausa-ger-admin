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

// Column definitions for rendering
const COLUMN_DEFS = {
  name: { header: 'Name', className: 'v3-cell-name' },
  position: { header: 'Position', className: 'v3-cell-position' },
  status: { header: 'Status', className: 'v3-cell-status' },
  athletic: { header: 'Athletic', className: 'v3-cell-score' },
  academic: { header: 'Academic', className: 'v3-cell-score' },
  readiness: { header: 'Ready', className: 'v3-cell-readiness' },
  class: { header: 'Class', className: 'v3-cell-class' },
  sport: { header: 'Sport', className: 'v3-cell-sport' },
  budget: { header: 'Budget', className: 'v3-cell-budget' },
  eligibility: { header: 'Eligible', className: 'v3-cell-eligibility' },
  video: { header: 'Video', className: 'v3-cell-video' },
  stats: { header: 'Stats', className: 'v3-cell-stats' }
}

// Table row component
function TableRow({ athlete, isSelected, onSelect, visibleColumns }) {
  // Calculate scores
  const athleticResult = useMemo(() => getAthleticScore(athlete), [athlete])
  const academicResult = useMemo(() => getAcademicScore(athlete), [athlete])
  const readinessResult = useMemo(() => getProfileReadiness(athlete), [athlete])

  const athleticScore = athleticResult?.score || 0
  const academicScore = academicResult?.score || 0
  const readiness = readinessResult?.percentage || 0

  // Helper to check if column is visible
  const show = (col) => visibleColumns.includes(col)

  return (
    <tr
      className={`v3-table-row ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(athlete)}
    >
      {/* Name - always visible */}
      {show('name') && (
        <td className="v3-cell-name">
          <span className="v3-athlete-name">
            {athlete.first_name} {athlete.last_name}
          </span>
        </td>
      )}

      {/* Position */}
      {show('position') && (
        <td className="v3-cell-position">
          {athlete.position_primary || '—'}
        </td>
      )}

      {/* Status */}
      {show('status') && (
        <td className="v3-cell-status">
          <span className={`v3-status-badge ${(athlete.process_status || '').toLowerCase().replace(/\s+/g, '-')}`}>
            {athlete.process_status || '—'}
          </span>
        </td>
      )}

      {/* Athletic Score */}
      {show('athletic') && (
        <td className="v3-cell-score">
          <span className={`v3-score-badge ${getScoreColor(athleticScore)}`}>
            {athleticScore > 0 ? athleticScore.toFixed(0) : '—'}
          </span>
        </td>
      )}

      {/* Academic Score */}
      {show('academic') && (
        <td className="v3-cell-score">
          <span className={`v3-score-badge ${getScoreColor(academicScore)}`}>
            {academicScore > 0 ? academicScore.toFixed(0) : '—'}
          </span>
        </td>
      )}

      {/* Readiness */}
      {show('readiness') && (
        <td className="v3-cell-readiness">
          <div className="v3-readiness-bar">
            <div
              className={`v3-readiness-fill ${getScoreColor(readiness)}`}
              style={{ width: `${readiness}%` }}
            />
          </div>
          <span className="v3-readiness-pct">{readiness}%</span>
        </td>
      )}

      {/* Recruiting Class */}
      {show('class') && (
        <td className="v3-cell-class">
          {athlete.recruiting_class || '—'}
        </td>
      )}

      {/* Sport */}
      {show('sport') && (
        <td className="v3-cell-sport">
          {athlete.sport || '—'}
        </td>
      )}

      {/* Budget */}
      {show('budget') && (
        <td className="v3-cell-budget">
          {formatBudget(athlete.budget_min, athlete.budget_max)}
        </td>
      )}

      {/* Eligibility */}
      {show('eligibility') && (
        <td className="v3-cell-eligibility">
          {getEligibility(athlete)}
        </td>
      )}

      {/* Video */}
      {show('video') && (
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
      )}

      {/* Stats */}
      {show('stats') && (
        <td className="v3-cell-stats">
          {athlete.home_stats_season_1_games ? (
            <span className="v3-stats-summary">
              {athlete.home_stats_season_1_games}G
              {athlete.home_stats_season_1_goals ? ` ${athlete.home_stats_season_1_goals}⚽` : ''}
              {athlete.home_stats_season_1_assists ? ` ${athlete.home_stats_season_1_assists}A` : ''}
            </span>
          ) : '—'}
        </td>
      )}
    </tr>
  )
}

// Loading skeleton
function TableSkeleton({ visibleColumns }) {
  const skeletonWidths = {
    name: '120px',
    position: '60px',
    status: null, // badge
    athletic: null, // badge
    academic: null, // badge
    readiness: null, // bar
    class: '40px',
    sport: '60px',
    budget: '50px',
    eligibility: '60px',
    video: null, // icon
    stats: '70px'
  }

  return (
    <tbody>
      {[...Array(10)].map((_, i) => (
        <tr key={i} className="v3-table-row skeleton">
          {visibleColumns.map(colId => (
            <td key={colId}>
              {colId === 'status' || colId === 'athletic' || colId === 'academic' ? (
                <div className="skeleton-badge" />
              ) : colId === 'readiness' ? (
                <div className="skeleton-bar" />
              ) : colId === 'video' ? (
                <div className="skeleton-icon" />
              ) : (
                <div className="skeleton-text" style={{ width: skeletonWidths[colId] || '60px' }} />
              )}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  )
}

// Default columns if not provided
const DEFAULT_VISIBLE = ['name', 'position', 'status', 'athletic', 'academic', 'readiness', 'class', 'sport', 'budget', 'eligibility', 'video', 'stats']

export function AthleteTable({ athletes, selectedId, onSelect, isLoading, visibleColumns = DEFAULT_VISIBLE }) {
  return (
    <div className="v3-table-container">
      <table className="v3-table">
        <thead>
          <tr>
            {visibleColumns.map(colId => (
              <th key={colId}>{COLUMN_DEFS[colId]?.header || colId}</th>
            ))}
          </tr>
        </thead>

        {isLoading ? (
          <TableSkeleton visibleColumns={visibleColumns} />
        ) : (
          <tbody>
            {athletes.map(athlete => (
              <TableRow
                key={athlete.athlete_id}
                athlete={athlete}
                isSelected={athlete.athlete_id === selectedId}
                onSelect={onSelect}
                visibleColumns={visibleColumns}
              />
            ))}

            {athletes.length === 0 && (
              <tr>
                <td colSpan={visibleColumns.length} className="v3-empty-state">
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
