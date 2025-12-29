/**
 * SimilarAthletes - Shows placed athletes similar to current athlete
 *
 * Displays athletes with:
 * - Same/related position who got placed
 * - Similar athletic score range
 * - Match reasons explaining similarity
 */

import { memo, useMemo } from 'react'
import { Icon } from '../ui'
import { findSimilarPlacedAthletes, getPositionCategory } from '../../lib/scoringService'

/**
 * Individual similar athlete card
 */
const SimilarAthleteCard = memo(function SimilarAthleteCard({ athlete, onClick }) {
  const position = getPositionCategory(athlete.position_primary)

  return (
    <div className="similar-athlete-card" onClick={() => onClick?.(athlete)}>
      <div className="similar-athlete-header">
        <div className="similar-athlete-avatar">
          {athlete.first_name?.[0]}{athlete.last_name?.[0]}
        </div>
        <div className="similar-athlete-info">
          <div className="similar-athlete-name">
            {athlete.first_name} {athlete.last_name}
          </div>
          <div className="similar-athlete-position">
            {athlete.position_primary || position}
          </div>
        </div>
        {athlete.athletic_score && (
          <div className="similar-athlete-score">
            <span className="score-value">{athlete.athletic_score}</span>
            <span className="score-label">ATH</span>
          </div>
        )}
      </div>

      {athlete.matchReasons && athlete.matchReasons.length > 0 && (
        <div className="similar-athlete-reasons">
          {athlete.matchReasons.slice(0, 2).map((reason, i) => (
            <span key={i} className="match-reason">{reason}</span>
          ))}
        </div>
      )}

      <div className="similar-athlete-status">
        <Icon name="CheckCircle" size="xs" className="placed-icon" />
        <span>Placed</span>
        {athlete.placement_season && (
          <span className="placement-season">{athlete.placement_season}</span>
        )}
      </div>
    </div>
  )
})

/**
 * Main SimilarAthletes Component
 */
export const SimilarAthletes = memo(function SimilarAthletes({
  athlete,
  allAthletes = [],
  onAthleteClick,
  loading = false,
  compact = false
}) {
  // Find similar placed athletes
  const similarAthletes = useMemo(() => {
    if (!athlete || !allAthletes.length) return []
    return findSimilarPlacedAthletes(athlete, allAthletes, {
      scoreRange: 2.0,
      maxResults: compact ? 3 : 5,
      includeNoScore: true
    })
  }, [athlete, allAthletes, compact])

  // Stats about similar athletes
  const stats = useMemo(() => {
    if (similarAthletes.length === 0) return null

    const withScore = similarAthletes.filter(a => a.athletic_score)
    const avgScore = withScore.length > 0
      ? (withScore.reduce((sum, a) => sum + parseFloat(a.athletic_score), 0) / withScore.length).toFixed(1)
      : null

    return {
      count: similarAthletes.length,
      avgScore,
      position: getPositionCategory(athlete.position_primary)
    }
  }, [similarAthletes, athlete])

  if (loading) {
    return (
      <div className="similar-athletes loading">
        <div className="loading-spinner" />
        <span>Finding similar athletes...</span>
      </div>
    )
  }

  if (similarAthletes.length === 0) {
    return (
      <div className="similar-athletes empty">
        <Icon name="Users" size="md" />
        <p>No similar placed athletes found</p>
        <span className="hint">Try adjusting position or building more profile data</span>
      </div>
    )
  }

  return (
    <div className={`similar-athletes ${compact ? 'compact' : ''}`}>
      {/* Header with stats */}
      <div className="similar-athletes-header">
        <div className="header-title">
          <Icon name="Users" size="sm" />
          <span>Similar Placed Athletes</span>
        </div>
        {stats && (
          <div className="header-stats">
            <span className="stat-count">{stats.count} matches</span>
            {stats.avgScore && (
              <span className="stat-avg">avg {stats.avgScore} ATH</span>
            )}
          </div>
        )}
      </div>

      {/* Info message */}
      <div className="similar-athletes-info">
        <Icon name="Info" size="xs" />
        <span>Athletes with similar profiles who successfully placed</span>
      </div>

      {/* Athlete cards */}
      <div className="similar-athletes-list">
        {similarAthletes.map(similar => (
          <SimilarAthleteCard
            key={similar.athlete_id}
            athlete={similar}
            onClick={onAthleteClick}
          />
        ))}
      </div>

      {/* Footer hint */}
      {!compact && similarAthletes.length >= 3 && (
        <div className="similar-athletes-footer">
          <span>Based on position and athletic profile</span>
        </div>
      )}
    </div>
  )
})

export default SimilarAthletes
