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
import { StatusBadge, ScoreIndicator } from './index'
import {
  getAllScores,
  getProfileReadiness,
  getDivisionFit,
  generateDataHash
} from '../../lib/scoringService'
import { updateAthlete } from '../../lib/athleteService'
import { fetchAthleteSeasonStats } from '../../lib/athleteStore'
import { generateQuickSummary, saveAthleteSummary } from '../../lib/summaryService'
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
 * Overview Tab - Key info at a glance
 */
const OverviewTab = memo(function OverviewTab({
  athlete,
  scores,
  onEdit,
  homeStats = [],
  loadingStats = false,
  statsError = null,
  summaryLoading = false,
  summaryError = null,
  onRegenerateSummary
}) {
  const {
    first_name, last_name, sport, position_primary, position_secondary,
    height_cm, weight_kg, gender, date_of_birth, city, country,
    process_status, recruiting_class, highlight_video_url,
    ai_quick_summary, ai_summary_strengths, ai_summary_gaps, ai_summary_data_hash
  } = athlete

  const fullName = `${first_name} ${last_name}`
  const location = [city, country].filter(Boolean).join(', ')
  const height = formatHeight(height_cm)
  const positions = [position_primary, position_secondary].filter(Boolean).join(' / ')

  return (
    <div className="tab-content overview-tab">
      {/* Score Cards */}
      <div className="scores-grid">
        <ScoreRing
          value={scores.athletic.score}
          label="Athletic"
          color="var(--accent-primary)"
        />
        <ScoreRing
          value={scores.academic.score}
          label="Academic"
          color="var(--accent-tertiary)"
        />
        <ScoreRing
          value={scores.profile.percent}
          label="Profile"
          color={scores.profile.level === 'ready' ? 'var(--accent-success)' : 'var(--accent-warning)'}
        />
      </div>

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

      {/* Home Country Stats (Germany, etc.) */}
      {loadingStats && (
        <Section title="Home Stats" icon="Flag">
          <div className="loading-placeholder">Loading stats...</div>
        </Section>
      )}
      {statsError && (
        <Section title="Home Stats" icon="Flag">
          <div className="error-state">{statsError}</div>
        </Section>
      )}
      {!loadingStats && !statsError && homeStats.length > 0 && (
        <Section title="Home Stats" icon="Flag">
          <div className="home-stats-list">
            {homeStats.map((season, i) => (
              <div key={i} className="season-row">
                <div className="season-header">
                  <span className="season-year">{season.season_year}</span>
                  <span className="club-name">{season.club_name}</span>
                </div>
                <div className="season-stats">
                  <span>{season.games_played || 0} games</span>
                  <span>{season.goals || 0} goals</span>
                  <span>{season.assists || 0} assists</span>
                </div>
                {season.league_name && (
                  <span className="league-name">{season.league_name}</span>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* College Stats (US) */}
      {hasCollegeStats(athlete) && (
        <Section title="College Stats" icon="GraduationCap">
          <div className="college-stats-grid">
            {[1, 2, 3, 4, 5].map(year => {
              const games = athlete[`college_year_${year}_games`]
              const goals = athlete[`college_year_${year}_goals`]
              const assists = athlete[`college_year_${year}_assists`]
              const minutes = athlete[`college_year_${year}_minutes`]
              if (!games && !goals) return null
              return (
                <div key={year} className="college-year-row">
                  <span className="year-label">Year {year}</span>
                  <span className="stat">{games || 0} GP</span>
                  <span className="stat">{goals || 0} G</span>
                  <span className="stat">{assists || 0} A</span>
                </div>
              )
            })}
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
  onUpdate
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

  // AI Summary state
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState(null)

  // Fetch home stats when athlete changes (with cleanup to prevent memory leaks)
  useEffect(() => {
    let cancelled = false

    if (athlete?.id) {
      setLoadingStats(true)
      setStatsError(null)
      fetchAthleteSeasonStats(athlete.id)
        .then(data => {
          if (!cancelled) setHomeStats(data)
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
      setStatsError(null)
    }
  }, [athlete?.id])

  // Calculate all scores
  const scores = getAllScores(athlete)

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
              onEdit={handleEdit}
              homeStats={homeStats}
              loadingStats={loadingStats}
              statsError={statsError}
              summaryLoading={summaryLoading}
              summaryError={summaryError}
              onRegenerateSummary={handleRegenerateSummary}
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
