/**
 * Budget Gap Visualization Component
 * Shows AUSA assessment vs self-reported budget
 */

import { memo } from 'react'
import { Icon } from '../../ui'
import { getBudgetInfo } from '../../../lib/scoringService'

/**
 * Budget Gap Visualization - Shows AUSA assessment vs self-reported
 */
export const BudgetGapVisualization = memo(function BudgetGapVisualization({ athlete }) {
  const budget = getBudgetInfo(athlete)
  const min = athlete.budget_min
  const max = athlete.budget_max
  const selfReported = athlete.budget_self_reported

  const hasAUSA = min || max
  const hasSelf = selfReported

  if (!hasAUSA && !hasSelf) {
    return (
      <div className="budget-gap-viz empty">
        <Icon name="DollarSign" size="sm" />
        <span>No budget data</span>
      </div>
    )
  }

  const ausaValue = max || min || 0
  const gap = hasSelf && hasAUSA ? selfReported - ausaValue : 0
  const gapPercent = ausaValue > 0 ? Math.round((gap / ausaValue) * 100) : 0
  const hasSignificantGap = Math.abs(gapPercent) > 20

  const formatBudget = (val) => val ? `$${(val / 1000).toFixed(0)}k` : '—'

  return (
    <div className={`budget-gap-viz ${hasSignificantGap ? 'has-gap' : ''}`}>
      <div className="budget-header">
        <Icon name="DollarSign" size="sm" />
        <span>Budget</span>
      </div>

      <div className="budget-comparison">
        {/* AUSA Assessment */}
        {hasAUSA && (
          <div className="budget-item ausa">
            <span className="budget-label">AUSA Assessment</span>
            <span className="budget-value">
              {min && max && min !== max
                ? `${formatBudget(min)} - ${formatBudget(max)}`
                : formatBudget(max || min)
              }
            </span>
          </div>
        )}

        {/* Self Reported */}
        {hasSelf && (
          <div className="budget-item self">
            <span className="budget-label">Client Reported</span>
            <span className="budget-value">{formatBudget(selfReported)}</span>
          </div>
        )}

        {/* Gap Indicator */}
        {hasAUSA && hasSelf && hasSignificantGap && (
          <div className={`budget-gap-indicator ${gap > 0 ? 'over' : 'under'}`}>
            <Icon name={gap > 0 ? 'TrendingUp' : 'TrendingDown'} size="xs" />
            <span>
              {gap > 0 ? '+' : ''}{gapPercent}% gap
              {gap < 0 && ' — may need scholarship talk'}
            </span>
          </div>
        )}
      </div>
    </div>
  )
})
