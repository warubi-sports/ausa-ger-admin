/**
 * ScoreIndicator - Visual score display
 *
 * Shows a score (0-10) with:
 * - Progress bar visualization
 * - Color coding
 * - Compact label
 */

import { memo } from 'react'

export const ScoreIndicator = memo(function ScoreIndicator({
  value,
  label,
  color = 'var(--accent-primary)',
  size = 'md'
}) {
  const score = parseFloat(value) || 0
  const percentage = Math.min(100, Math.max(0, (score / 10) * 100))
  const hasValue = value != null && value !== ''

  const sizeClasses = {
    sm: 'score-indicator-sm',
    md: 'score-indicator-md',
    lg: 'score-indicator-lg'
  }

  if (!hasValue) {
    return (
      <div className={`score-indicator ${sizeClasses[size]} no-value`}>
        <span className="score-label">{label}</span>
        <span className="score-value">—</span>
      </div>
    )
  }

  return (
    <div className={`score-indicator ${sizeClasses[size]}`}>
      <span className="score-label">{label}</span>
      <div className="score-bar-container">
        <div
          className="score-bar"
          style={{
            width: `${percentage}%`,
            backgroundColor: color
          }}
        />
      </div>
      <span className="score-value" style={{ color }}>
        {score.toFixed(1)}
      </span>
    </div>
  )
})

export default ScoreIndicator
