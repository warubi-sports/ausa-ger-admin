/**
 * DivisionPrediction - Shows which divisions athlete is competitive for
 */

import { memo, useMemo } from 'react'
import { Icon } from '../../ui'
import { getDivisionPrediction } from '../../../lib/scoringService'

// Fit badge color classes
const FIT_COLORS = {
  strong: 'fit-strong',
  good: 'fit-good',
  possible: 'fit-possible',
  stretch: 'fit-stretch',
  unlikely: 'fit-unlikely',
  unknown: 'fit-unknown'
}

// Division display order
const DIVISION_ORDER = ['d1', 'd2', 'naia', 'njcaa']

// Fit label display
const FIT_LABELS = {
  strong: '★ Strong',
  good: '✓ Good',
  possible: '○ Possible',
  stretch: '↓ Stretch',
  unlikely: '✗ Unlikely'
}

export const DivisionPredictionSection = memo(function DivisionPredictionSection({ score }) {
  const prediction = useMemo(() => getDivisionPrediction(score), [score])

  if (!prediction.canPredict) return null

  const { predictions, bestFit, summary } = prediction

  return (
    <div className="breakdown-section division-prediction-section">
      <div className="section-header-edu">
        <Icon name="Target" size="sm" />
        <span>Division Fit</span>
        <span className={`division-fit-badge ${FIT_COLORS[bestFit.fit]}`}>
          {bestFit.label}
        </span>
      </div>
      <div className="section-content-edu">
        {/* Summary Text */}
        <p className="division-summary">{summary}</p>

        {/* Division Grid */}
        <div className="division-grid">
          {DIVISION_ORDER.map(divKey => {
            const div = predictions[divKey]
            if (!div) return null
            return (
              <div key={divKey} className={`division-card ${FIT_COLORS[div.fit]}`}>
                <span className="division-label">{div.label}</span>
                <span className={`division-fit ${div.fit}`}>
                  {FIT_LABELS[div.fit] || ''}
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
