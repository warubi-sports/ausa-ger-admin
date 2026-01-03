/**
 * Academic Score Breakdown Component
 * Educational design matching Athletic Score
 */

import { memo } from 'react'
import { Icon } from '../../ui'
import { calculateAcademicScore, calculateEligibility } from '../../../lib/scoringService'

/**
 * Academic Score Breakdown - Shows GPA, SAT, English test scores with thresholds
 */
export const AcademicScoreBreakdown = memo(function AcademicScoreBreakdown({ athlete, onEdit }) {
  const academic = calculateAcademicScore(athlete)
  const eligibility = calculateEligibility(athlete)

  if (!academic.breakdown) return null

  const { breakdown, flags, dataCompleteness } = academic
  const score = academic.score

  const getBarWidth = (normalized) => normalized !== null ? `${normalized}%` : '0%'

  const getTierLabel = (normalized) => {
    if (normalized === null) return 'Not set'
    if (normalized >= 80) return 'Excellent'
    if (normalized >= 60) return 'Good'
    if (normalized >= 40) return 'Acceptable'
    return 'Below min'
  }

  return (
    <div className="academic-breakdown-edu">
      <div className="breakdown-edu-header">
        <span className="section-tag">ACADEMIC</span>
        <span className={`completeness-tag ${dataCompleteness}`}>
          {dataCompleteness === 'complete' ? '●●●' : dataCompleteness === 'partial' ? '●●○' : '●○○'} {dataCompleteness}
        </span>
      </div>

      {/* Final Score */}
      {score !== null && (
        <div className="score-final-display academic">
          <div className="final-score-circle">
            <span className="final-number">{Math.round(score / 10)}</span>
            <span className="final-label">/10</span>
          </div>
        </div>
      )}

      {/* GPA Section */}
      <div className="breakdown-section">
        <div className="section-header-edu">
          <Icon name="Award" size="sm" />
          <span>GPA</span>
          {breakdown.gpa?.raw && <span className="raw-value">{breakdown.gpa.raw}</span>}
        </div>
        <div className="section-content-edu">
          <div className="score-bar-container">
            <div
              className={`score-bar ${getTierLabel(breakdown.gpa?.normalized).toLowerCase().replace(' ', '-')}`}
              style={{ width: getBarWidth(breakdown.gpa?.normalized) }}
            />
          </div>
          <span className="tier-label">{getTierLabel(breakdown.gpa?.normalized)}</span>
          {!breakdown.gpa?.raw && (
            <button className="add-data-btn" onClick={() => onEdit && onEdit('gpa_overall', null, true)}>
              + Add GPA
            </button>
          )}
        </div>
      </div>

      {/* SAT Section */}
      <div className="breakdown-section">
        <div className="section-header-edu">
          <Icon name="FileCheck" size="sm" />
          <span>SAT</span>
          {breakdown.sat?.raw && <span className="raw-value">{breakdown.sat.raw}</span>}
        </div>
        <div className="section-content-edu">
          <div className="score-bar-container">
            <div
              className={`score-bar ${getTierLabel(breakdown.sat?.normalized).toLowerCase().replace(' ', '-')}`}
              style={{ width: getBarWidth(breakdown.sat?.normalized) }}
            />
          </div>
          <span className="tier-label">{getTierLabel(breakdown.sat?.normalized)}</span>
          {!breakdown.sat?.raw && (
            <button className="add-data-btn" onClick={() => onEdit && onEdit('sat_score', null, true)}>
              + Add SAT
            </button>
          )}
        </div>
      </div>

      {/* English Section */}
      <div className="breakdown-section">
        <div className="section-header-edu">
          <Icon name="Globe" size="sm" />
          <span>English</span>
          {breakdown.english?.raw && (
            <span className="raw-value">{breakdown.english.raw} ({breakdown.english.source})</span>
          )}
        </div>
        <div className="section-content-edu">
          <div className="score-bar-container">
            <div
              className={`score-bar ${getTierLabel(breakdown.english?.normalized).toLowerCase().replace(' ', '-')}`}
              style={{ width: getBarWidth(breakdown.english?.normalized) }}
            />
          </div>
          <span className="tier-label">{getTierLabel(breakdown.english?.normalized)}</span>
          {!breakdown.english?.raw && (
            <button className="add-data-btn" onClick={() => onEdit && onEdit('toefl_score', null, true)}>
              + Add Test Score
            </button>
          )}
        </div>
      </div>

      {/* Flags */}
      {flags.length > 0 && (
        <div className="academic-flags">
          {flags.map((flag, i) => (
            <span key={i} className={`flag-tag ${flag.type}`}>
              <Icon name={flag.type === 'critical' ? 'AlertTriangle' : 'Info'} size="xs" />
              {flag.message}
            </span>
          ))}
        </div>
      )}

      {/* Intended Major */}
      <div className="breakdown-section major-section">
        <div className="section-header-edu">
          <Icon name="GraduationCap" size="sm" />
          <span>Intended Major</span>
        </div>
        <div className="section-content-edu major-content">
          {athlete.intended_major ? (
            <>
              <span className="major-value">{athlete.intended_major}</span>
              {/engineering|nursing|architecture|pharmacy/i.test(athlete.intended_major) && (
                <span className="major-note limited">
                  <Icon name="AlertCircle" size="xs" />
                  Limited availability
                </span>
              )}
            </>
          ) : (
            <button className="add-data-btn" onClick={() => onEdit && onEdit('intended_major', null, true)}>
              + Add Major
            </button>
          )}
        </div>
      </div>

      {/* Division Eligibility */}
      <div className="division-eligibility-mini">
        <span className="mini-label">Eligible for:</span>
        <div className="division-chips">
          {Object.entries(eligibility.divisions).map(([key, div]) => (
            <span
              key={key}
              className={`division-chip ${div.confidence}`}
              title={div.issues?.join(', ') || 'Meets requirements'}
            >
              {div.label.replace('NCAA ', '')}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
})
