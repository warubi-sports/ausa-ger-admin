/**
 * Status Components for DetailPanel
 * StatusRow, MissingDataChips, ReadyToPitchBadge
 */

import { memo } from 'react'
import { Icon } from '../../ui'

/**
 * Status Row - Compact eligibility + division fit display
 */
export const StatusRow = memo(function StatusRow({ scores }) {
  const eligibility = scores.eligibility
  const division = scores.division

  const eligibilityClass = eligibility.status === 'clear' ? 'status-good'
    : eligibility.status === 'issue' ? 'status-issue'
    : 'status-unknown'

  const eligibilityIcon = eligibility.status === 'clear' ? 'CheckCircle'
    : eligibility.status === 'issue' ? 'AlertTriangle'
    : 'HelpCircle'

  return (
    <div className="status-row">
      <div className={`status-item ${eligibilityClass}`}>
        <div className="status-label">
          <Icon name={eligibilityIcon} size="xs" />
          <span>Eligibility</span>
        </div>
        <span className="status-value">{eligibility.statusLabel}</span>
      </div>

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
 */
export const MissingDataChips = memo(function MissingDataChips({ scores }) {
  const missingCritical = scores.profile.missingCritical || []
  const athleticMissing = scores.athletic.missing || []
  const academicMissing = scores.academic.missing || []

  const allMissing = [
    ...missingCritical.slice(0, 3).map(f => ({ field: f, type: 'critical' })),
    ...athleticMissing.slice(0, 2).map(f => ({ field: f, type: 'athletic' })),
    ...academicMissing.slice(0, 2).map(f => ({ field: f, type: 'academic' }))
  ].slice(0, 5)

  if (allMissing.length === 0) return null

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
 * Ready to Pitch Badge - Simplified binary indicator
 */
export const ReadyToPitchBadge = memo(function ReadyToPitchBadge({ athlete, scores }) {
  const hasVideo = !!athlete.highlight_video_url
  const hasStrongAthletic = scores.athletic.score !== null && scores.athletic.score >= 70
  const hasBasicInfo = athlete.first_name && athlete.sport && athlete.position_primary
  const hasAcademicContext = athlete.gpa_overall || athlete.sat_score

  const hasAthleticShowcase = hasVideo || hasStrongAthletic
  const isReady = hasAthleticShowcase && hasBasicInfo && hasAcademicContext

  const missing = []
  if (!hasAthleticShowcase) missing.push('Video or athletic score')
  if (!hasBasicInfo) missing.push('Basic info')
  if (!hasAcademicContext) missing.push('GPA or SAT')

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
