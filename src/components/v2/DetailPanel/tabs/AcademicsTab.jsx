/**
 * Academics Tab Component
 * Academic info and eligibility
 */

import { memo } from 'react'
import { formatDate } from '../helpers'
import { InfoRow, Section } from '../shared'

/**
 * Academics Tab - Academic info and eligibility
 */
export const AcademicsTab = memo(function AcademicsTab({ athlete, scores, onEdit }) {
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
