/**
 * DetailPanel - World-class athlete detail panel for V2
 *
 * Premium slide-out panel with:
 * - AI-powered overview with scores
 * - Quick actions (Video, Email, CoachCard)
 * - Tab navigation (Overview, Academics, Placement)
 * - Smooth animations and keyboard navigation
 */

import { useState, useEffect, useCallback, memo, useRef } from 'react'
import { Icon, Button } from '../ui'
import { StatusBadge, ScoreIndicator, StatsOverview, SimilarAthletes } from './index'
import {
  getAllScores,
  getProfileReadiness,
  getDivisionFit,
  generateDataHash,
  getPositionCategory,
  calculateAthleticScoreV3,
  calculateAcademicScore,
  calculateEligibility,
  getBudgetInfo
} from '../../lib/scoringService'
import { updateAthlete } from '../../lib/athleteService'
import { fetchAthleteSeasonStats, fetchCollegeSeasonStats } from '../../lib/athleteStore'
import { generateQuickSummary, saveAthleteSummary } from '../../lib/summaryService'
import { scrapeViaEdgeFunction } from '../../lib/scrapeClient'
import { supabase } from '../../lib/supabaseClient'
import { callGemini } from '../../lib/geminiClient'
import { createAthleteContext } from '../../lib/athleteContext'
import { AI_PROMPTS } from '../../lib/promptTemplates'
import './DetailPanel.css'

// Tab configuration
const TABS = [
  { id: 'overview', label: 'Overview', icon: 'User' },
  { id: 'academics', label: 'Academics', icon: 'GraduationCap' },
  { id: 'placement', label: 'Placement', icon: 'Target' }
]

/**
 * Format height from cm to ft/in
 */
function formatHeight(cm) {
  if (!cm) return null
  const inches = Math.round(cm / 2.54)
  const feet = Math.floor(inches / 12)
  const remainingInches = inches % 12
  return `${feet}'${remainingInches}"`
}

/**
 * Format date for display
 */
function formatDate(dateStr) {
  if (!dateStr) return null
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

/**
 * Score Ring Component - Circular progress indicator
 */
const ScoreRing = memo(function ScoreRing({ value, max = 100, size = 64, label, color }) {
  const percentage = value !== null ? (value / max) * 100 : 0
  const circumference = 2 * Math.PI * 24 // radius = 24
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 56 56" className="score-ring-svg">
        {/* Background ring */}
        <circle
          cx="28"
          cy="28"
          r="24"
          fill="none"
          stroke="var(--bg-tertiary)"
          strokeWidth="4"
        />
        {/* Progress ring */}
        {value !== null && (
          <circle
            cx="28"
            cy="28"
            r="24"
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 28 28)"
            className="score-ring-progress"
          />
        )}
      </svg>
      <div className="score-ring-content">
        <span className="score-ring-value" style={{ color }}>
          {value !== null ? value : '—'}
        </span>
        <span className="score-ring-label">{label}</span>
      </div>
    </div>
  )
})

/**
 * Editable Score Ring - Circular score with click-to-edit
 */
const EditableScoreRing = memo(function EditableScoreRing({
  value,
  max = 10,
  label,
  color,
  field,
  onEdit,
  size = 64
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value ?? '')
  const [justSaved, setJustSaved] = useState(false)

  const handleSave = useCallback(() => {
    if (onEdit && editValue !== value) {
      const numValue = editValue === '' ? null : Math.min(max, Math.max(1, parseInt(editValue) || 1))
      onEdit(field, numValue)
      // Show saved feedback
      setJustSaved(true)
      setTimeout(() => setJustSaved(false), 1500)
    }
    setIsEditing(false)
  }, [field, editValue, value, max, onEdit])

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') handleSave()
    else if (e.key === 'Escape') {
      setEditValue(value ?? '')
      setIsEditing(false)
    }
  }, [handleSave, value])

  const percentage = value !== null && value !== undefined ? (value / max) * 100 : 0
  const circumference = 2 * Math.PI * 24

  return (
    <div
      className={`score-ring editable ${isEditing ? 'editing' : ''} ${justSaved ? 'just-saved' : ''}`}
      style={{ width: size, height: size }}
      onClick={() => !isEditing && !justSaved && setIsEditing(true)}
      title="Click to edit"
    >
      <svg viewBox="0 0 56 56" className="score-ring-svg">
        <circle cx="28" cy="28" r="24" fill="none" stroke="var(--bg-tertiary)" strokeWidth="4" />
        {value !== null && value !== undefined && (
          <circle
            cx="28" cy="28" r="24" fill="none" stroke={justSaved ? 'var(--accent-success)' : color} strokeWidth="4" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - (percentage / 100) * circumference}
            transform="rotate(-90 28 28)"
            className="score-ring-progress"
          />
        )}
      </svg>
      <div className="score-ring-content">
        {isEditing ? (
          <input
            type="number"
            min="1"
            max={max}
            className="score-edit-input"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            autoFocus
          />
        ) : justSaved ? (
          <Icon name="Check" size="md" className="saved-check" />
        ) : (
          <>
            <span className="score-ring-value" style={{ color }}>
              {value !== null && value !== undefined ? value : '—'}
            </span>
            <span className="score-ring-label">{label}</span>
          </>
        )}
      </div>
      {!justSaved && <Icon name="Edit2" size="xs" className="edit-indicator" />}
    </div>
  )
})

/**
 * Info Row Component - Label + Value pair with optional editing
 */
const InfoRow = memo(function InfoRow({
  label,
  value,
  icon,
  highlight,
  field,
  onEdit,
  type = 'text'
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value || '')
  const isEditable = !!field && !!onEdit

  // Handle save
  const handleSave = useCallback(() => {
    if (onEdit && editValue !== value) {
      onEdit(field, editValue)
    }
    setIsEditing(false)
  }, [field, editValue, value, onEdit])

  // Handle key events
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      handleSave()
    } else if (e.key === 'Escape') {
      setEditValue(value || '')
      setIsEditing(false)
    }
  }, [handleSave, value])

  // Don't render if no value and not editable
  if (!value && value !== 0 && !isEditable) return null

  return (
    <div
      className={`info-row ${highlight ? 'highlight' : ''} ${isEditable ? 'editable' : ''}`}
      onClick={() => isEditable && !isEditing && setIsEditing(true)}
    >
      {icon && <Icon name={icon} size="sm" className="info-icon" />}
      <span className="info-label">{label}</span>
      {isEditing ? (
        <input
          type={type}
          className="edit-input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          autoFocus
        />
      ) : (
        <span className="info-value">{value || '—'}</span>
      )}
    </div>
  )
})

/**
 * Section Component - Grouped info with header
 */
const Section = memo(function Section({ title, icon, children, actions }) {
  return (
    <div className="detail-section">
      <div className="section-header">
        <div className="section-title">
          {icon && <Icon name={icon} size="sm" />}
          <span>{title}</span>
        </div>
        {actions && <div className="section-actions">{actions}</div>}
      </div>
      <div className="section-content">
        {children}
      </div>
    </div>
  )
})

/**
 * Check if athlete has any college stats
 */
function hasCollegeStats(athlete) {
  if (!athlete) return false
  for (let year = 1; year <= 5; year++) {
    if (athlete[`college_year_${year}_games`] || athlete[`college_year_${year}_goals`]) {
      return true
    }
  }
  return false
}

/**
 * V3 Score Breakdown Component - Shows algorithm components
 */
const ScoreBreakdown = memo(function ScoreBreakdown({ athleticV3 }) {
  if (!athleticV3 || !athleticV3.canCalculate) {
    return null
  }

  const { components, breakdown, overallConfidence, position, dataQuality } = athleticV3

  // Get confidence badge color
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

      {/* Sub-components tooltip hint */}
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

/**
 * Ready to Pitch Badge - Simplified binary indicator
 * "Ready" = has enough for a coach conversation
 * "Needs Work" = missing essentials
 * Also shows strengths to highlight in outreach
 */
const ReadyToPitchBadge = memo(function ReadyToPitchBadge({ athlete, scores }) {
  // Core requirements for pitching
  const hasVideo = !!athlete.highlight_video_url
  const hasStrongAthletic = scores.athletic.score !== null && scores.athletic.score >= 70
  const hasBasicInfo = athlete.first_name && athlete.sport && athlete.position_primary
  const hasAcademicContext = athlete.gpa_overall || athlete.sat_score

  // Ready = can start a coach conversation
  // Need: (video OR strong athletic) AND basic info AND some academic context
  const hasAthleticShowcase = hasVideo || hasStrongAthletic
  const isReady = hasAthleticShowcase && hasBasicInfo && hasAcademicContext

  // What's missing (only shown if not ready)
  const missing = []
  if (!hasAthleticShowcase) missing.push('Video or athletic score')
  if (!hasBasicInfo) missing.push('Basic info')
  if (!hasAcademicContext) missing.push('GPA or SAT')

  // Strengths to highlight (only shown if ready)
  const strengths = []
  if (athlete.gpa_overall >= 3.5) strengths.push({ icon: 'GraduationCap', label: 'Strong Academics' })
  if (athlete.budget_max >= 30000) strengths.push({ icon: 'DollarSign', label: 'Flexible Budget' })
  if (scores.athletic.score >= 80) strengths.push({ icon: 'Star', label: 'Top Athletic' })
  if (hasVideo && hasStrongAthletic) strengths.push({ icon: 'Video', label: 'Video + Rated' })

  const status = isReady ? 'ready' : 'needs-work'
  const label = isReady ? 'Ready to Pitch' : 'Needs Work'
  const icon = isReady ? 'CheckCircle' : 'AlertCircle'

  return (
    <div className={`ready-to-pitch-badge ${status}`}>
      <div className="pitch-status">
        <Icon name={icon} size="sm" />
        <span className="pitch-label">{label}</span>
      </div>

      {/* Show strengths when ready */}
      {isReady && strengths.length > 0 && (
        <div className="pitch-strengths">
          {strengths.slice(0, 2).map((s, i) => (
            <span key={i} className="strength-tag">
              <Icon name={s.icon} size="xs" />
              {s.label}
            </span>
          ))}
        </div>
      )}

      {/* Show what's missing when not ready */}
      {!isReady && missing.length > 0 && (
        <div className="pitch-blockers">
          {missing.map((m, i) => (
            <span key={i} className="blocker-tag">Need: {m}</span>
          ))}
        </div>
      )}
    </div>
  )
})

/**
 * Academic Score Breakdown - Educational design matching Athletic Score
 * Shows GPA, SAT, English test scores with thresholds
 */
const AcademicScoreBreakdown = memo(function AcademicScoreBreakdown({ athlete, onEdit }) {
  const academic = calculateAcademicScore(athlete)
  const eligibility = calculateEligibility(athlete)

  if (!academic.breakdown) return null

  const { breakdown, flags, dataCompleteness } = academic
  const score = academic.score

  // Thresholds for context
  const thresholds = {
    gpa: { excellent: 3.5, good: 3.0, minimum: 2.0, label: 'GPA' },
    sat: { excellent: 1200, good: 1000, minimum: 860, label: 'SAT' },
    english: { excellent: 80, good: 70, minimum: 61, label: 'English' }
  }

  // Get bar width percentage for a score
  const getBarWidth = (normalized) => normalized !== null ? `${normalized}%` : '0%'

  // Get tier label for a score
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
          {breakdown.gpa?.raw && (
            <span className="raw-value">{breakdown.gpa.raw}</span>
          )}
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
            <button
              className="add-data-btn"
              onClick={() => onEdit && onEdit('gpa_overall', null, true)}
            >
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
          {breakdown.sat?.raw && (
            <span className="raw-value">{breakdown.sat.raw}</span>
          )}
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
            <button
              className="add-data-btn"
              onClick={() => onEdit && onEdit('sat_score', null, true)}
            >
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
            <span className="raw-value">
              {breakdown.english.raw} ({breakdown.english.source})
            </span>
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
            <button
              className="add-data-btn"
              onClick={() => onEdit && onEdit('toefl_score', null, true)}
            >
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
              {/* Flag if major might limit options */}
              {/engineering|nursing|architecture|pharmacy/i.test(athlete.intended_major) && (
                <span className="major-note limited">
                  <Icon name="AlertCircle" size="xs" />
                  Limited availability
                </span>
              )}
            </>
          ) : (
            <button
              className="add-data-btn"
              onClick={() => onEdit && onEdit('intended_major', null, true)}
            >
              + Add Major
            </button>
          )}
        </div>
      </div>

      {/* Division Eligibility Quick View */}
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

/**
 * Budget Gap Visualization - Shows AUSA assessment vs self-reported
 */
const BudgetGapVisualization = memo(function BudgetGapVisualization({ athlete }) {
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

  // Calculate gap
  const ausaValue = max || min || 0
  const gap = hasSelf && hasAUSA ? selfReported - ausaValue : 0
  const gapPercent = ausaValue > 0 ? Math.round((gap / ausaValue) * 100) : 0
  const hasSignificantGap = Math.abs(gapPercent) > 20

  // Format display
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

/**
 * Status Row - Compact eligibility + division fit display
 * Merges best of V1's AI Insights with V2's design
 */
const StatusRow = memo(function StatusRow({ scores }) {
  const eligibility = scores.eligibility
  const division = scores.division

  // Eligibility status styling
  const eligibilityClass = eligibility.status === 'clear' ? 'status-good'
    : eligibility.status === 'issue' ? 'status-issue'
    : 'status-unknown'

  const eligibilityIcon = eligibility.status === 'clear' ? 'CheckCircle'
    : eligibility.status === 'issue' ? 'AlertTriangle'
    : 'HelpCircle'

  return (
    <div className="status-row">
      {/* Eligibility */}
      <div className={`status-item ${eligibilityClass}`}>
        <div className="status-label">
          <Icon name={eligibilityIcon} size="xs" />
          <span>Eligibility</span>
        </div>
        <span className="status-value">{eligibility.statusLabel}</span>
      </div>

      {/* Division Fit */}
      <div className="status-item">
        <div className="status-label">
          <Icon name="Target" size="xs" />
          <span>Division Fit</span>
        </div>
        {division.divisions?.length > 0 ? (
          <div className="division-tags">
            {division.divisions.map(div => (
              <span key={div} className={`division-tag ${div.toLowerCase()}`}>
                {div}
              </span>
            ))}
          </div>
        ) : (
          <span className="status-value muted">Not assessed</span>
        )}
      </div>
    </div>
  )
})

/**
 * Missing Data Chips - Visual gaps indicator
 * Shows critical missing fields at a glance
 */
const MissingDataChips = memo(function MissingDataChips({ scores }) {
  const missingCritical = scores.profile.missingCritical || []
  const athleticMissing = scores.athletic.missing || []
  const academicMissing = scores.academic.missing || []

  // Combine and dedupe, prioritize critical
  const allMissing = [
    ...missingCritical.slice(0, 3).map(f => ({ field: f, type: 'critical' })),
    ...athleticMissing.slice(0, 2).map(f => ({ field: f, type: 'athletic' })),
    ...academicMissing.slice(0, 2).map(f => ({ field: f, type: 'academic' }))
  ].slice(0, 5)

  if (allMissing.length === 0) return null

  // Format field names
  const formatField = (key) => {
    const labels = {
      first_name: 'Name',
      last_name: 'Name',
      sport: 'Sport',
      position_primary: 'Position',
      gender: 'Gender',
      highlight_video_url: 'Video',
      gpa_overall: 'GPA',
      budget_min: 'Budget',
      height_cm: 'Height',
      sat_score: 'SAT',
      toefl_score: 'TOEFL',
      intended_major: 'Major',
      eligibility_status: 'Eligibility',
      athletic_score: 'Athletic Score',
      date_of_birth: 'Birth Date',
      citizenship: 'Citizenship'
    }
    return labels[key] || key.replace(/_/g, ' ')
  }

  return (
    <div className="missing-data-chips">
      <div className="missing-header">
        <Icon name="AlertTriangle" size="xs" />
        <span>Missing Data</span>
      </div>
      <div className="missing-chips">
        {allMissing.map(({ field, type }) => (
          <span key={field} className={`missing-chip ${type}`}>
            {formatField(field)}
          </span>
        ))}
      </div>
    </div>
  )
})

/**
 * Smart Primary Action - Context-aware next step button
 * Suggests the most relevant action based on profile state
 */
const SmartPrimaryAction = memo(function SmartPrimaryAction({
  athlete,
  scores,
  hasSummary,
  isSummaryStale,
  onGenerateSummary,
  onAction,
  summaryLoading,
  actionLoading
}) {
  const readiness = scores.profile

  // Determine best next action based on profile state
  const primaryAction = (() => {
    if (!hasSummary) {
      return { key: 'generateSummary', label: 'Generate AI Overview', icon: 'Sparkles' }
    }
    if (isSummaryStale) {
      return { key: 'refreshSummary', label: 'Refresh Overview', icon: 'RefreshCw' }
    }
    if (readiness.missingCritical?.length > 2) {
      return { key: 'missingDataChecklist', label: `Review ${readiness.missingCritical.length} Missing Fields`, icon: 'ClipboardList' }
    }
    if (readiness.level === 'ready') {
      return { key: 'draftEmail', label: 'Draft Coach Email', icon: 'Mail' }
    }
    return { key: 'missingDataChecklist', label: 'Generate Checklist', icon: 'ClipboardList' }
  })()

  const isLoading = summaryLoading || actionLoading
  const hasApiKey = !!import.meta.env.VITE_GEMINI_API_KEY

  const handleClick = () => {
    if (primaryAction.key === 'generateSummary' || primaryAction.key === 'refreshSummary') {
      onGenerateSummary()
    } else {
      onAction(primaryAction.key)
    }
  }

  if (!hasApiKey) return null

  return (
    <div className="smart-primary-action">
      <button
        className={`primary-action-btn ${isLoading ? 'loading' : ''}`}
        onClick={handleClick}
        disabled={isLoading}
      >
        <Icon name={isLoading ? 'Loader2' : primaryAction.icon} size="sm" />
        <span>{isLoading ? 'Processing...' : primaryAction.label}</span>
      </button>
    </div>
  )
})

/**
 * AI Action Menu - Secondary AI actions
 * Expandable menu for additional AI-powered features
 */
const AIActionMenu = memo(function AIActionMenu({ onAction, loading, disabled }) {
  const [expanded, setExpanded] = useState(false)

  // Filter visible actions
  const actions = Object.entries(AI_PROMPTS)
    .filter(([key, action]) => !action.hidden && !action.isEval && key !== 'smartSearch')
    .slice(0, 4)
    .map(([key, action]) => ({
      key,
      label: action.label,
      icon: action.icon || (key === 'draftEmail' ? 'Mail' : key === 'missingDataChecklist' ? 'ClipboardList' : 'Zap')
    }))

  if (actions.length === 0) return null

  return (
    <div className="ai-action-menu">
      <button
        className="ai-action-menu-toggle"
        onClick={() => setExpanded(!expanded)}
      >
        <Icon name="Wand2" size="xs" />
        <span>AI Actions</span>
        <Icon name={expanded ? 'ChevronUp' : 'ChevronDown'} size="xs" />
      </button>

      {expanded && (
        <div className="ai-action-menu-items">
          {actions.map(action => (
            <button
              key={action.key}
              className={`ai-action-item ${loading === action.key ? 'loading' : ''}`}
              onClick={() => onAction(action.key)}
              disabled={disabled || loading}
            >
              <Icon name={loading === action.key ? 'Loader2' : action.icon} size="xs" />
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
})

/**
 * Render inline bold text safely (no dangerouslySetInnerHTML)
 */
function renderBoldText(text) {
  if (!text) return null
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (/^\*\*(.+)\*\*$/.test(part)) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    return <span key={i}>{part}</span>
  })
}

/**
 * AI Output Modal - Display AI-generated content
 * Supports markdown, editing, copy, and regenerate
 */
const AIOutputModal = memo(function AIOutputModal({
  title,
  content,
  onClose,
  onRegenerate,
  isRegenerating
}) {
  const [editMode, setEditMode] = useState(false)
  const [editedContent, setEditedContent] = useState(content)
  const [copied, setCopied] = useState(false)

  // Sync content when it changes
  useEffect(() => {
    setEditedContent(content)
  }, [content])

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editMode ? editedContent : content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Simple markdown parser - returns React elements safely
  const renderContent = (text) => {
    if (!text) return null
    return text.split('\n').map((line, i) => {
      if (!line.trim()) return <div key={i} className="md-break" />
      if (line.startsWith('## ')) return <h4 key={i} className="md-h2">{line.slice(3)}</h4>
      if (line.startsWith('### ')) return <h5 key={i} className="md-h3">{line.slice(4)}</h5>
      if (/^[•\-\*] /.test(line)) return <li key={i}>{renderBoldText(line.slice(2))}</li>
      return <p key={i}>{renderBoldText(line)}</p>
    })
  }

  return (
    <div className="ai-output-modal-overlay" onClick={onClose}>
      <div className="ai-output-modal" onClick={e => e.stopPropagation()}>
        <div className="ai-output-header">
          <div className="ai-output-title">
            <Icon name="Sparkles" size="md" color="amber" />
            <h3>{title}</h3>
          </div>
          <div className="ai-output-header-actions">
            <button
              className="ai-output-icon-btn"
              onClick={() => setEditMode(!editMode)}
              title={editMode ? 'Preview' : 'Edit'}
            >
              <Icon name={editMode ? 'Eye' : 'Edit2'} size="sm" />
            </button>
            <button className="ai-output-icon-btn" onClick={onClose}>
              <Icon name="X" size="sm" />
            </button>
          </div>
        </div>

        <div className="ai-output-content">
          {editMode ? (
            <textarea
              className="ai-output-textarea"
              value={editedContent}
              onChange={e => setEditedContent(e.target.value)}
              spellCheck={false}
            />
          ) : (
            <div className="ai-output-preview">
              {renderContent(editMode ? editedContent : content)}
            </div>
          )}
        </div>

        <div className="ai-output-actions">
          {onRegenerate && (
            <button
              className={`ai-output-btn secondary ${isRegenerating ? 'loading' : ''}`}
              onClick={onRegenerate}
              disabled={isRegenerating}
            >
              <Icon name={isRegenerating ? 'Loader2' : 'RefreshCw'} size="sm" />
              <span>{isRegenerating ? 'Regenerating...' : 'Regenerate'}</span>
            </button>
          )}
          <div className="ai-output-actions-right">
            <button
              className={`ai-output-btn ${copied ? 'primary' : 'secondary'}`}
              onClick={handleCopy}
            >
              <Icon name={copied ? 'Check' : 'Copy'} size="sm" />
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
            <button className="ai-output-btn ghost" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
})

/**
 * Unified Score Header - 4-score system
 * Athletic, Academic, Readiness, Individual Rating
 */
const UnifiedScoreHeader = memo(function UnifiedScoreHeader({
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

/**
 * Overview Tab - Key info at a glance
 */
const OverviewTab = memo(function OverviewTab({
  athlete,
  scores,
  athleticV3,
  onEdit,
  homeStats = [],
  loadingStats = false,
  statsError = null,
  summaryLoading = false,
  summaryError = null,
  onRegenerateSummary,
  allAthletes = [],
  onAthleteClick,
  onRefreshStats = null,
  refreshingStats = false,
  actionLoading = null,
  actionOutput = null,
  onAIAction,
  onCloseActionOutput,
  onRegenerateAction
}) {
  const {
    first_name, last_name, sport, position_primary, position_secondary,
    height_cm, weight_kg, gender, date_of_birth, city, country,
    process_status, recruiting_class, highlight_video_url,
    ai_quick_summary, ai_summary_strengths, ai_summary_gaps, ai_summary_data_hash,
    individual_rating
  } = athlete

  const fullName = `${first_name} ${last_name}`
  const location = [city, country].filter(Boolean).join(', ')
  const height = formatHeight(height_cm)
  const positions = [position_primary, position_secondary].filter(Boolean).join(' / ')

  // Use V3 athletic score if available, fallback to legacy (scaled to 0-10)
  const athleticScore = athleticV3?.score ?? (scores.athletic.score !== null ? Math.round(scores.athletic.score / 10) : null)

  return (
    <div className="tab-content overview-tab">
      {/* Ready to Pitch Banner */}
      <ReadyToPitchBadge athlete={athlete} scores={scores} />

      {/* Unified 4-Score Header */}
      <UnifiedScoreHeader
        athleticV3={athleticV3}
        scores={scores}
        athlete={athlete}
        onEdit={onEdit}
      />

      {/* Budget Gap Visualization */}
      <BudgetGapVisualization athlete={athlete} />

      {/* Status Row - Eligibility + Division Fit */}
      <StatusRow scores={scores} />

      {/* Missing Data Chips */}
      <MissingDataChips scores={scores} />

      {/* Smart Primary Action - Context-aware next step */}
      <SmartPrimaryAction
        athlete={athlete}
        scores={scores}
        hasSummary={!!ai_quick_summary}
        isSummaryStale={ai_quick_summary && ai_summary_data_hash !== generateDataHash(athlete)}
        onGenerateSummary={onRegenerateSummary}
        onAction={onAIAction}
        summaryLoading={summaryLoading}
        actionLoading={actionLoading}
      />

      {/* AI Action Menu - Secondary actions */}
      <AIActionMenu
        onAction={onAIAction}
        loading={actionLoading}
        disabled={summaryLoading}
      />

      {/* AI Output Modal */}
      {actionOutput && (
        <AIOutputModal
          title={actionOutput.title}
          content={actionOutput.content}
          onClose={onCloseActionOutput}
          onRegenerate={onRegenerateAction}
          isRegenerating={!!actionLoading}
        />
      )}

      {/* AI Summary - Dynamic */}
      {(() => {
        const currentHash = generateDataHash(athlete)
        const isStale = ai_quick_summary && ai_summary_data_hash !== currentHash
        const readiness = getProfileReadiness(athlete)
        const canGenerate = readiness.percent >= 40

        // Loading state
        if (summaryLoading) {
          return (
            <Section title="AI Summary" icon="Sparkles">
              <div className="ai-summary-loading">
                <div className="ai-loading-spinner" />
                <span>Analyzing profile...</span>
              </div>
            </Section>
          )
        }

        // Error state
        if (summaryError) {
          return (
            <Section title="AI Summary" icon="Sparkles">
              <div className="ai-summary-error">
                <span>{summaryError}</span>
                <button className="ai-retry-btn" onClick={onRegenerateSummary}>
                  Retry
                </button>
              </div>
            </Section>
          )
        }

        // No summary + insufficient data
        if (!ai_quick_summary && !canGenerate) {
          return (
            <Section title="AI Summary" icon="Sparkles">
              <div className="ai-summary-empty">
                <p>Add more profile data to generate AI summary</p>
                <span className="ai-missing-hint">
                  Missing: {readiness.missingCritical?.slice(0, 3).join(', ')}
                </span>
              </div>
            </Section>
          )
        }

        // No summary + can generate
        if (!ai_quick_summary && canGenerate) {
          return (
            <Section
              title="AI Summary"
              icon="Sparkles"
              actions={
                <button className="ai-generate-btn" onClick={onRegenerateSummary}>
                  <Icon name="Sparkles" size="sm" />
                  Generate
                </button>
              }
            >
              <p className="ai-summary-placeholder">
                Click Generate to create an AI-powered athlete brief
              </p>
            </Section>
          )
        }

        // Has summary - display it
        return (
          <Section
            title="AI Summary"
            icon="Sparkles"
            actions={
              <button
                className={`ai-refresh-btn ${isStale ? 'stale' : ''}`}
                onClick={onRegenerateSummary}
                title={isStale ? 'Profile changed - click to refresh' : 'Regenerate summary'}
              >
                <Icon name="RefreshCw" size="sm" />
                {isStale && <span>Refresh</span>}
              </button>
            }
          >
            <p className="ai-summary-text">{ai_quick_summary}</p>

            {ai_summary_strengths && (
              <div className="ai-tags strengths">
                {(Array.isArray(ai_summary_strengths)
                  ? ai_summary_strengths
                  : ai_summary_strengths.split(',')
                ).slice(0, 3).map((s, i) => (
                  <span key={i} className="ai-tag strength">{s.trim()}</span>
                ))}
              </div>
            )}

            {ai_summary_gaps && (
              <div className="ai-tags gaps">
                {(Array.isArray(ai_summary_gaps)
                  ? ai_summary_gaps
                  : ai_summary_gaps.split(',')
                ).slice(0, 3).map((g, i) => (
                  <span key={i} className="ai-tag gap">{g.trim()}</span>
                ))}
              </div>
            )}
          </Section>
        )
      })()}

      {/* Personal Info */}
      <Section title="Personal" icon="User">
        <InfoRow label="Sport" value={sport} icon="Trophy" field="sport" onEdit={onEdit} />
        <InfoRow label="Position" value={position_primary} field="position_primary" onEdit={onEdit} />
        <InfoRow label="Height (cm)" value={height_cm} icon="Ruler" field="height_cm" onEdit={onEdit} type="number" />
        <InfoRow label="Weight (kg)" value={weight_kg} field="weight_kg" onEdit={onEdit} type="number" />
        <InfoRow label="Class" value={recruiting_class} icon="GraduationCap" field="recruiting_class" onEdit={onEdit} />
        <InfoRow label="City" value={city} icon="MapPin" field="city" onEdit={onEdit} />
        <InfoRow label="Country" value={country} field="country" onEdit={onEdit} />
      </Section>

      {/* Stats Overview - Consolidated stats display with key links */}
      <StatsOverview
        athlete={athlete}
        homeStats={homeStats}
        collegeStats={collegeStats}
        loading={loadingStats}
        error={statsError}
        onRefresh={onRefreshStats}
        refreshing={refreshingStats}
        onEditUrl={onEdit}
        onEdit={onEdit}
      />

      {/* Academic Score Breakdown - Educational design */}
      <Section title="Academic Breakdown" icon="GraduationCap">
        <AcademicScoreBreakdown athlete={athlete} onEdit={onEdit} />
      </Section>

      {/* Eligibility Red Flags */}
      {scores.eligibility.redFlags && scores.eligibility.redFlags.length > 0 && (
        <Section title="Red Flags" icon="AlertTriangle">
          <div className="red-flags-list">
            {scores.eligibility.redFlags.map((flag, i) => (
              <div key={i} className={`red-flag-item severity-${flag.severity}`}>
                <Icon name="AlertCircle" size="sm" />
                <span>{flag.message}</span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Division Fit */}
      {scores.division.hasPrediction && (
        <Section title="Division Fit" icon="Target">
          <div className="division-badges">
            {scores.division.divisions.map(div => (
              <span key={div} className="division-badge">{div}</span>
            ))}
          </div>
        </Section>
      )}

      {/* Missing Profile Fields */}
      {scores.profile.missingCritical.length > 0 && (
        <Section title="Missing Fields" icon="AlertCircle">
          <div className="missing-fields">
            {scores.profile.missingCritical.map(field => (
              <span key={field} className="missing-tag critical">
                {field.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        </Section>
      )}

      {/* Similar Placed Athletes */}
      {allAthletes.length > 0 && (
        <Section title="Similar Placed Athletes" icon="Users">
          <SimilarAthletes
            athlete={athlete}
            allAthletes={allAthletes}
            onAthleteClick={onAthleteClick}
            compact
          />
        </Section>
      )}
    </div>
  )
})

/**
 * Academics Tab - Academic info and eligibility
 */
const AcademicsTab = memo(function AcademicsTab({ athlete, scores, onEdit }) {
  const {
    gpa_overall, gpa_core, sat_score, act_score, toefl_score, duolingo_score,
    intended_major, academic_interests, transcripts_status, eligibility_status,
    graduation_date, high_school_name
  } = athlete

  return (
    <div className="tab-content academics-tab">
      {/* Academic Scores */}
      <Section title="Test Scores" icon="FileText">
        <InfoRow label="GPA" value={gpa_overall} icon="Award" highlight field="gpa_overall" onEdit={onEdit} type="number" />
        <InfoRow label="Core GPA" value={gpa_core} field="gpa_core" onEdit={onEdit} type="number" />
        <InfoRow label="SAT" value={sat_score} icon="FileCheck" field="sat_score" onEdit={onEdit} type="number" />
        <InfoRow label="ACT" value={act_score} field="act_score" onEdit={onEdit} type="number" />
        <InfoRow label="TOEFL" value={toefl_score} field="toefl_score" onEdit={onEdit} type="number" />
        <InfoRow label="Duolingo" value={duolingo_score} field="duolingo_score" onEdit={onEdit} type="number" />
      </Section>

      {/* Academic Plans */}
      <Section title="Academic Plans" icon="BookOpen">
        <InfoRow label="Major" value={intended_major} highlight field="intended_major" onEdit={onEdit} />
        <InfoRow label="Interests" value={academic_interests} field="academic_interests" onEdit={onEdit} />
        <InfoRow label="High School" value={high_school_name} icon="School" field="high_school_name" onEdit={onEdit} />
        {graduation_date && (
          <InfoRow label="Graduation" value={formatDate(graduation_date)} />
        )}
      </Section>

      {/* Eligibility */}
      <Section title="Eligibility" icon="CheckCircle">
        <InfoRow
          label="Status"
          value={eligibility_status}
          icon={scores.eligibility.status === 'clear' ? 'CheckCircle' : 'AlertCircle'}
          highlight
          field="eligibility_status"
          onEdit={onEdit}
        />
        <InfoRow label="Transcripts" value={transcripts_status} field="transcripts_status" onEdit={onEdit} />
      </Section>

      {/* Confidence */}
      <div className="confidence-meter">
        <div className="confidence-label">
          <span>Academic Confidence</span>
          <span className={`confidence-level ${scores.academic.confidenceLevel}`}>
            {scores.academic.confidence}%
          </span>
        </div>
        <div className="confidence-bar">
          <div
            className="confidence-fill"
            style={{ width: `${scores.academic.confidence}%` }}
          />
        </div>
        {scores.academic.missing.length > 0 && (
          <div className="missing-hint">
            Missing: {scores.academic.missing.join(', ')}
          </div>
        )}
      </div>
    </div>
  )
})

/**
 * Editable Notes Component - Multi-line text area
 */
const EditableNotes = memo(function EditableNotes({ value, onEdit }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value || '')

  const handleSave = useCallback(() => {
    if (onEdit && editValue !== value) {
      onEdit('notes', editValue)
    }
    setIsEditing(false)
  }, [editValue, value, onEdit])

  if (isEditing) {
    return (
      <div className="notes-edit">
        <textarea
          className="notes-textarea"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          placeholder="Add notes..."
          autoFocus
          rows={4}
        />
        <div className="notes-actions">
          <button className="notes-btn cancel" onClick={() => {
            setEditValue(value || '')
            setIsEditing(false)
          }}>
            Cancel
          </button>
          <button className="notes-btn save" onClick={handleSave}>
            Save
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="notes-display" onClick={() => setIsEditing(true)}>
      {value ? (
        <p className="notes-text">{value}</p>
      ) : (
        <p className="notes-placeholder">Click to add notes...</p>
      )}
      <span className="notes-edit-hint">Click to edit</span>
    </div>
  )
})

/**
 * Placement Tab - Pipeline and preferences
 */
const PlacementTab = memo(function PlacementTab({ athlete, scores, onEdit }) {
  const {
    process_status, earliest_placement, budget_min, budget_max,
    geographic_preferences, school_size_preference, setting_preference,
    division_preference, scholarship_need, notes, placed_college, placed_date
  } = athlete

  const budgetDisplay = scores.budget.display !== '—'
    ? `${scores.budget.min ? `$${(scores.budget.min/1000).toFixed(0)}k` : '?'} - ${scores.budget.max ? `$${(scores.budget.max/1000).toFixed(0)}k` : '?'}`
    : 'Not specified'

  return (
    <div className="tab-content placement-tab">
      {/* Pipeline Status */}
      <Section title="Pipeline" icon="GitBranch">
        <div className="pipeline-status">
          <StatusBadge status={process_status} size="lg" />
          {earliest_placement && (
            <span className="placement-date">
              Target: {formatDate(earliest_placement)}
            </span>
          )}
        </div>
        {placed_college && (
          <div className="placed-info">
            <Icon name="CheckCircle" size="md" className="success-icon" />
            <div>
              <div className="placed-college">{placed_college}</div>
              {placed_date && (
                <div className="placed-date">Placed {formatDate(placed_date)}</div>
              )}
            </div>
          </div>
        )}
      </Section>

      {/* Budget */}
      <Section title="Budget" icon="DollarSign">
        <InfoRow label="Min ($)" value={budget_min} highlight field="budget_min" onEdit={onEdit} type="number" />
        <InfoRow label="Max ($)" value={budget_max} field="budget_max" onEdit={onEdit} type="number" />
        <InfoRow label="Scholarship Need" value={scholarship_need} field="scholarship_need" onEdit={onEdit} />
      </Section>

      {/* Preferences */}
      <Section title="Preferences" icon="Settings">
        <InfoRow label="Division" value={division_preference} icon="Target" field="division_preference" onEdit={onEdit} />
        <InfoRow label="Location" value={geographic_preferences} icon="MapPin" field="geographic_preferences" onEdit={onEdit} />
        <InfoRow label="Size" value={school_size_preference} icon="Building" field="school_size_preference" onEdit={onEdit} />
        <InfoRow label="Setting" value={setting_preference} field="setting_preference" onEdit={onEdit} />
      </Section>

      {/* Notes */}
      <Section title="Notes" icon="StickyNote">
        <EditableNotes value={notes} onEdit={onEdit} />
      </Section>
    </div>
  )
})

/**
 * Main DetailPanel Component
 */
export const DetailPanel = memo(function DetailPanel({
  athlete: initialAthlete,
  onClose,
  onUpdate,
  allAthletes = [],
  onSelectAthlete
}) {
  const [activeTab, setActiveTab] = useState('overview')
  const [isClosing, setIsClosing] = useState(false)
  const [athlete, setAthlete] = useState(initialAthlete)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  // Home stats state (from athlete_season_stats table)
  const [homeStats, setHomeStats] = useState([])
  const [loadingStats, setLoadingStats] = useState(false)
  const [statsError, setStatsError] = useState(null)
  const [refreshingStats, setRefreshingStats] = useState(false)

  // College stats state (from college_season_stats table - normalized)
  const [collegeStats, setCollegeStats] = useState([])

  // AI Summary state
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState(null)

  // AI Action state
  const [actionLoading, setActionLoading] = useState(null)
  const [actionOutput, setActionOutput] = useState(null)

  // Fetch home stats and college stats when athlete changes
  useEffect(() => {
    let cancelled = false

    if (athlete?.id) {
      setLoadingStats(true)
      setStatsError(null)

      // Fetch both home and college stats in parallel
      Promise.all([
        fetchAthleteSeasonStats(athlete.id),
        fetchCollegeSeasonStats(athlete.id)
      ])
        .then(([homeData, collegeData]) => {
          if (!cancelled) {
            setHomeStats(homeData)
            setCollegeStats(collegeData)
          }
        })
        .catch(err => {
          if (!cancelled) setStatsError(err.message || 'Failed to load stats')
        })
        .finally(() => {
          if (!cancelled) setLoadingStats(false)
        })
    }

    return () => {
      cancelled = true
      setHomeStats([])
      setCollegeStats([])
      setStatsError(null)
    }
  }, [athlete?.id])

  // Handle stats refresh (re-scrape from FuPa/Transfermarkt)
  const handleRefreshStats = useCallback(async () => {
    const statsUrl = athlete?.home_statistics_url
    if (!statsUrl || refreshingStats) return

    setRefreshingStats(true)
    setStatsError(null)

    try {
      // Scrape fresh data
      const seasons = await scrapeViaEdgeFunction(statsUrl, 'home')

      if (!seasons || seasons.length === 0) {
        throw new Error('No stats found')
      }

      // Delete existing seasons for this athlete
      await supabase
        .from('athlete_season_stats')
        .delete()
        .eq('athlete_id', athlete.id)

      // Insert new seasons (max 4)
      for (let i = 0; i < seasons.length && i < 4; i++) {
        const s = seasons[i]
        const seasonYear = s.seasonYear
          ? parseInt(s.seasonYear.split('/')[0])
          : (new Date().getFullYear() - i)

        await supabase.from('athlete_season_stats').insert({
          athlete_id: athlete.id,
          season_year: seasonYear,
          club_name: s.clubName,
          league_name: s.levelCategory,
          league_tier: s.tierDivision || null,
          level_category: s.levelCategory,
          games_total: s.gamesTotal,
          games_played: s.gamesPlayed,
          goals: s.goals,
          assists: s.assists,
          minutes_played: s.minutes,
          source_url: statsUrl,
          scraped_at: new Date().toISOString()
        })
      }

      // Update athlete's last scraped timestamp
      await updateAthlete(athlete.id, {
        stats_last_scraped_at: new Date().toISOString()
      })

      // Update local athlete state
      setAthlete(prev => ({
        ...prev,
        stats_last_scraped_at: new Date().toISOString()
      }))

      // Refresh displayed stats
      const freshStats = await fetchAthleteSeasonStats(athlete.id)
      setHomeStats(freshStats)

    } catch (err) {
      console.error('Stats refresh failed:', err)
      setStatsError(err.message || 'Failed to refresh stats')
    } finally {
      setRefreshingStats(false)
    }
  }, [athlete?.id, athlete?.home_statistics_url, refreshingStats])

  // Calculate all scores (with home stats for enhanced athletic scoring)
  const scores = getAllScores(athlete, homeStats)

  // Calculate V3 Athletic Score with detailed breakdown
  const athleticV3 = calculateAthleticScoreV3(athlete, homeStats)

  // Handle field edit - saves to database with timeout protection
  const handleEdit = useCallback(async (field, value) => {
    // Optimistic update
    const previousValue = athlete[field]
    setAthlete(prev => ({ ...prev, [field]: value }))
    setSaveError(null)
    setIsSaving(true)

    // Create timeout promise (10 seconds max)
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Save timed out. Please try again.')), 10000)
    })

    try {
      // Race between actual save and timeout
      await Promise.race([
        updateAthlete(athlete.id, { [field]: value }),
        timeoutPromise
      ])
      // Notify parent if provided
      if (onUpdate) {
        onUpdate({ ...athlete, [field]: value })
      }
    } catch (err) {
      // Revert on error
      setAthlete(prev => ({ ...prev, [field]: previousValue }))
      setSaveError(err.message || `Failed to save ${field}`)
      console.error('Save error:', err)
    } finally {
      setIsSaving(false)
    }
  }, [athlete, onUpdate])

  // Handle AI Summary generation
  const handleRegenerateSummary = useCallback(async () => {
    setSummaryLoading(true)
    setSummaryError(null)

    try {
      const result = await generateQuickSummary(athlete)
      const hash = generateDataHash(athlete)
      await saveAthleteSummary(athlete.id, result, hash)

      // Update local athlete state to show new summary immediately
      setAthlete(prev => ({
        ...prev,
        ai_quick_summary: result.summary,
        ai_summary_strengths: result.strengths,
        ai_summary_gaps: result.gaps,
        ai_summary_data_hash: hash,
        ai_summary_generated_at: new Date().toISOString()
      }))

      // Notify parent if provided
      if (onUpdate) {
        onUpdate({
          ...athlete,
          ai_quick_summary: result.summary,
          ai_summary_strengths: result.strengths,
          ai_summary_gaps: result.gaps
        })
      }
    } catch (err) {
      setSummaryError(err.message || 'Failed to generate summary')
      console.error('Summary generation failed:', err)
    } finally {
      setSummaryLoading(false)
    }
  }, [athlete, onUpdate])

  // Handle AI action (Draft Email, Checklist, etc.)
  const handleAIAction = useCallback(async (actionKey) => {
    const action = AI_PROMPTS[actionKey]
    if (!action) return

    setActionLoading(actionKey)
    try {
      const context = createAthleteContext(athlete)
      const result = await callGemini(action.prompt, context, {
        temperature: action.temperature,
        maxTokens: action.maxTokens
      })
      setActionOutput({
        key: actionKey,
        title: action.label,
        content: result
      })
    } catch (err) {
      console.error('AI action error:', err)
      setSummaryError(err.message || 'AI action failed')
    } finally {
      setActionLoading(null)
    }
  }, [athlete])

  // Handle regenerate action
  const handleRegenerateAction = useCallback(async () => {
    if (actionOutput?.key) {
      await handleAIAction(actionOutput.key)
    }
  }, [actionOutput, handleAIAction])

  // Handle close with animation
  const handleClose = useCallback(() => {
    setIsClosing(true)
    setTimeout(() => {
      onClose()
    }, 200) // Match animation duration
  }, [onClose])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleClose])

  // Prevent body scroll when panel is open
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  const {
    first_name,
    last_name,
    sport,
    position_primary,
    highlight_video_url,
    process_status,
    recruiting_class,
    email,
    city,
    country,
    gpa_overall,
    sat_score,
    toefl_score
  } = athlete

  const fullName = `${first_name} ${last_name}`

  // Generate shareable text summary
  const generateShareText = useCallback(() => {
    const parts = [`⚽ ${fullName}`]
    const sportLine = [sport, position_primary, recruiting_class ? `Class of ${recruiting_class}` : null]
      .filter(Boolean).join(' | ')
    if (sportLine) parts.push(sportLine)
    const location = [city, country].filter(Boolean).join(', ')
    if (location) parts.push(`📍 ${location}`)
    if (gpa_overall || sat_score) {
      parts.push('')
      parts.push('📚 Academics')
      if (gpa_overall) parts.push(`GPA: ${gpa_overall}`)
      if (sat_score) parts.push(`SAT: ${sat_score}`)
      if (toefl_score) parts.push(`TOEFL: ${toefl_score}`)
    }
    if (highlight_video_url) {
      parts.push('')
      parts.push('🎥 Highlight Video')
      parts.push(highlight_video_url)
    }
    parts.push('')
    parts.push('—')
    parts.push('Athletes USA | www.athletes-usa.de')
    return parts.join('\n')
  }, [fullName, sport, position_primary, recruiting_class, city, country, gpa_overall, sat_score, toefl_score, highlight_video_url])

  // Quick Action: Email
  const handleEmail = useCallback(() => {
    const subject = encodeURIComponent(`${fullName} - Athlete Profile`)
    const body = encodeURIComponent(generateShareText())
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank')
  }, [fullName, generateShareText])

  // Quick Action: Share
  const handleShare = useCallback(async () => {
    const shareText = generateShareText()
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${fullName} - Athlete Profile`,
          text: shareText
        })
      } catch (err) {
        if (err.name !== 'AbortError') {
          // Fallback to copy
          await navigator.clipboard.writeText(shareText)
        }
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(shareText)
        alert('Profile copied to clipboard!')
      } catch (err) {
        console.error('Copy failed:', err)
      }
    }
  }, [fullName, generateShareText])

  // Quick Action: Export (opens in new tab for now)
  const handleExport = useCallback(() => {
    // Open main app's athlete detail for PDF export
    window.open(`/?athlete=${athlete.id}`, '_blank')
  }, [athlete.id])

  return (
    <>
      {/* Backdrop */}
      <div
        className={`detail-backdrop ${isClosing ? 'closing' : ''}`}
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className={`detail-panel-v2 ${isClosing ? 'closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
      >
        {/* Header */}
        <header className="panel-header">
          <div className="panel-identity">
            <h2 id="detail-title" className="panel-name">{fullName}</h2>
            <div className="panel-meta">
              <span className="meta-sport">{sport}</span>
              {position_primary && (
                <>
                  <span className="meta-sep">·</span>
                  <span className="meta-position">{position_primary}</span>
                </>
              )}
              <StatusBadge status={process_status} size="sm" />
            </div>
          </div>
          <button className="panel-close" onClick={handleClose}>
            <Icon name="X" size="md" />
          </button>
        </header>

        {/* Quick Actions */}
        <div className="quick-actions-bar">
          {highlight_video_url && (
            <button
              className="quick-action"
              onClick={() => window.open(highlight_video_url, '_blank')}
            >
              <Icon name="Play" size="sm" />
              <span>Video</span>
            </button>
          )}
          <button className="quick-action" onClick={handleEmail}>
            <Icon name="Mail" size="sm" />
            <span>Email</span>
          </button>
          <button className="quick-action" onClick={handleShare}>
            <Icon name="Share2" size="sm" />
            <span>Share</span>
          </button>
          <button className="quick-action" onClick={handleExport}>
            <Icon name="FileText" size="sm" />
            <span>Export</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <nav className="panel-tabs">
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`panel-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon name={tab.icon} size="sm" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Tab Content */}
        <div className="panel-content">
          {/* Save indicator */}
          {isSaving && (
            <div className="save-indicator">Saving...</div>
          )}
          {saveError && (
            <div className="save-error">{saveError}</div>
          )}

          {activeTab === 'overview' && (
            <OverviewTab
              athlete={athlete}
              scores={scores}
              athleticV3={athleticV3}
              onEdit={handleEdit}
              homeStats={homeStats}
              loadingStats={loadingStats}
              statsError={statsError}
              summaryLoading={summaryLoading}
              summaryError={summaryError}
              onRegenerateSummary={handleRegenerateSummary}
              allAthletes={allAthletes}
              onAthleteClick={onSelectAthlete}
              onRefreshStats={handleRefreshStats}
              refreshingStats={refreshingStats}
              actionLoading={actionLoading}
              actionOutput={actionOutput}
              onAIAction={handleAIAction}
              onCloseActionOutput={() => setActionOutput(null)}
              onRegenerateAction={handleRegenerateAction}
            />
          )}
          {activeTab === 'academics' && (
            <AcademicsTab athlete={athlete} scores={scores} onEdit={handleEdit} />
          )}
          {activeTab === 'placement' && (
            <PlacementTab athlete={athlete} scores={scores} onEdit={handleEdit} />
          )}
        </div>
      </div>
    </>
  )
})

export default DetailPanel
