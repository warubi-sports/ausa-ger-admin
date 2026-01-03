/**
 * Unified Score Header Component
 * 4-score system: Athletic, Academic, Readiness, Individual Rating
 */

import { memo } from 'react'
import { ScoreRing, EditableScoreRing } from './ScoreRing'

/**
 * Unified Score Header - 4-score system
 */
export const UnifiedScoreHeader = memo(function UnifiedScoreHeader({
  athleticV3,
  scores,
  athlete,
  onEdit
}) {
  const athleticScore = athleticV3?.displayScore ?? null
  const academicScore = scores.academic.score !== null ? Math.round(scores.academic.score / 10) : null
  const readinessPercent = scores.profile.percent
  const individualRating = athlete.individual_rating

  return (
    <div className="unified-score-header">
      {/* Athletic Score */}
      <div className="score-card athletic">
        <ScoreRing
          value={athleticScore}
          max={100}
          size={56}
          label="Athletic"
          color="var(--accent-primary)"
        />
      </div>

      {/* Academic Score */}
      <div className="score-card academic">
        <ScoreRing
          value={academicScore}
          max={10}
          size={56}
          label="Academic"
          color="var(--accent-tertiary)"
        />
      </div>

      {/* Readiness Score */}
      <div className="score-card readiness">
        <ScoreRing
          value={readinessPercent}
          max={100}
          size={56}
          label="Profile"
          color={scores.profile.level === 'ready' ? 'var(--accent-success)' : 'var(--accent-warning)'}
        />
      </div>

      {/* Individual Rating - Editable */}
      <div className="score-card individual">
        <EditableScoreRing
          value={individualRating}
          max={10}
          size={56}
          label="Your Rating"
          color="var(--accent-amber)"
          field="individual_rating"
          onEdit={onEdit}
        />
      </div>
    </div>
  )
})
