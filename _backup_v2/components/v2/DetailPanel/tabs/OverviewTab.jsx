/**
 * Overview Tab Component
 * Key info at a glance
 */

import { memo } from 'react'
import { Icon } from '../../../ui'
import { StatusBadge, StatsOverview, SimilarAthletes } from '../../index'
import { generateDataHash, getProfileReadiness } from '../../../../lib/scoringService'
import { formatHeight, formatDate } from '../helpers'
import { InfoRow, Section } from '../shared'
import { ReadyToPitchBadge, StatusRow, MissingDataChips } from '../StatusComponents'
import { SmartPrimaryAction, AIActionMenu } from '../Actions'
import { AIOutputModal } from '../AIOutputModal'
import { UnifiedScoreHeader } from '../ScoreHeader'
import { BudgetGapVisualization } from '../BudgetGap'
import { AcademicScoreBreakdown } from '../AcademicBreakdown'

/**
 * Overview Tab - Key info at a glance
 */
export const OverviewTab = memo(function OverviewTab({
  athlete,
  scores,
  athleticV3,
  onEdit,
  homeStats = [],
  collegeStats = [],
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
    sport, position_primary,
    height_cm, weight_kg, recruiting_class, city, country,
    ai_quick_summary, ai_summary_strengths, ai_summary_gaps, ai_summary_data_hash
  } = athlete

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

      {/* Smart Primary Action */}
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

      {/* AI Action Menu */}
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

      {/* AI Summary Section */}
      {renderAISummarySection({
        athlete,
        summaryLoading,
        summaryError,
        onRegenerateSummary,
        ai_quick_summary,
        ai_summary_strengths,
        ai_summary_gaps,
        ai_summary_data_hash
      })}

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

      {/* Stats Overview */}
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

      {/* Academic Score Breakdown */}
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
 * Render AI Summary Section
 */
function renderAISummarySection({
  athlete,
  summaryLoading,
  summaryError,
  onRegenerateSummary,
  ai_quick_summary,
  ai_summary_strengths,
  ai_summary_gaps,
  ai_summary_data_hash
}) {
  const currentHash = generateDataHash(athlete)
  const isStale = ai_quick_summary && ai_summary_data_hash !== currentHash
  const readiness = getProfileReadiness(athlete)
  const canGenerate = readiness.percent >= 40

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

  if (summaryError) {
    return (
      <Section title="AI Summary" icon="Sparkles">
        <div className="ai-summary-error">
          <span>{summaryError}</span>
          <button className="ai-retry-btn" onClick={onRegenerateSummary}>Retry</button>
        </div>
      </Section>
    )
  }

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
}
