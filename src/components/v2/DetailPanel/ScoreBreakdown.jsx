/**
 * V3 Score Breakdown Component
 * Shows athletic algorithm components
 */

import { memo } from 'react'
import { Icon } from '../../ui'

/**
 * V3 Score Breakdown Component - Shows algorithm components
 */
export const ScoreBreakdown = memo(function ScoreBreakdown({ athleticV3 }) {
  if (!athleticV3 || !athleticV3.canCalculate) {
    return null
  }

  const { components, breakdown, overallConfidence } = athleticV3

  const confidenceColor = overallConfidence === 'High' ? 'var(--accent-success)' :
                         overallConfidence === 'Medium' ? 'var(--accent-warning)' : 'var(--text-secondary)'

  return (
    <div className="v3-score-breakdown">
      <div className="breakdown-header">
        <span className="breakdown-title">Score Breakdown</span>
        <span className="confidence-badge" style={{ color: confidenceColor }}>
          {overallConfidence} Confidence
        </span>
      </div>

      <div className="breakdown-components">
        {/* Readiness */}
        <div className="breakdown-item">
          <div className="breakdown-label">
            <Icon name="Target" size="xs" />
            <span>Readiness</span>
            <span className="breakdown-weight">30%</span>
          </div>
          <div className="breakdown-bar-container">
            <div
              className="breakdown-bar readiness"
              style={{ width: `${(components.readiness / 10) * 100}%` }}
            />
          </div>
          <span className="breakdown-value">{components.readiness}</span>
        </div>

        {/* Performance */}
        <div className="breakdown-item">
          <div className="breakdown-label">
            <Icon name="Zap" size="xs" />
            <span>Performance</span>
            <span className="breakdown-weight">50%</span>
          </div>
          <div className="breakdown-bar-container">
            <div
              className="breakdown-bar performance"
              style={{ width: `${(components.performance / 10) * 100}%` }}
            />
          </div>
          <span className="breakdown-value">{components.performance}</span>
        </div>

        {/* Upside */}
        <div className="breakdown-item">
          <div className="breakdown-label">
            <Icon name="TrendingUp" size="xs" />
            <span>Upside</span>
            <span className="breakdown-weight">20%</span>
          </div>
          <div className="breakdown-bar-container">
            <div
              className="breakdown-bar upside"
              style={{ width: `${components.upside ? (components.upside / 10) * 100 : 0}%` }}
            />
          </div>
          <span className="breakdown-value">{components.upside ?? '—'}</span>
        </div>
      </div>

      {/* Sub-components */}
      <div className="breakdown-details">
        <span className="detail-item">
          <Icon name="MapPin" size="xs" />
          E: {breakdown.environment?.score ?? '—'}
        </span>
        <span className="detail-item">
          <Icon name="Trophy" size="xs" />
          M: {breakdown.match?.score ?? '—'}
        </span>
        <span className="detail-item">
          <Icon name="Activity" size="xs" />
          P: {breakdown.physical?.score ?? '—'}
        </span>
        {breakdown.youthBonus?.bonus > 0 && (
          <span className="detail-item youth-bonus">
            <Icon name="Sparkles" size="xs" />
            +{breakdown.youthBonus.bonus}
          </span>
        )}
      </div>
    </div>
  )
})
