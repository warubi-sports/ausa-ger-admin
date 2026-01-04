/**
 * ScoreBreakdown - Educational score breakdown card
 *
 * Shows WHERE they played, HOW they performed, and WHY the score is what it is
 */

import { memo, useMemo, useState, useEffect } from 'react'
import { Icon } from '../../ui'
import {
  getAthleticScore,
  getPositionCategory,
  detectRedFlags,
  getStatsModifierExplanation
} from '../../../lib/scoringService'
import { HEIGHT_CONTEXT } from './helpers'
import { PlacementBenchmarkSection } from './PlacementBenchmark'
import { DivisionPredictionSection } from './DivisionPrediction'

export const ScoreBreakdown = memo(function ScoreBreakdown({ athlete, homeStats = [], onEdit = null }) {
  // Notes editing state
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [editNotesValue, setEditNotesValue] = useState(athlete.notes_internal || '')

  // Sync notes when athlete changes
  useEffect(() => {
    setEditNotesValue(athlete.notes_internal || '')
    setIsEditingNotes(false)
  }, [athlete.id])

  // Handle notes save
  const handleSaveNotes = () => {
    if (onEdit && editNotesValue !== athlete.notes_internal) {
      onEdit('notes_internal', editNotesValue.trim() || null)
    }
    setIsEditingNotes(false)
  }

  const position = getPositionCategory(athlete.position_primary)
  const score = getAthleticScore(athlete, homeStats)
  const { subjective, objective, physical, scoreSource, confidence } = score

  // Get red flags
  const redFlags = useMemo(() => detectRedFlags(athlete, homeStats), [athlete, homeStats])

  // Filter to show only warnings (not missing data concerns, which can be noisy)
  const significantFlags = redFlags.filter(f => f.severity === 'warning' || f.type === 'declining_performance')

  // Get height context for position
  const heightContext = HEIGHT_CONTEXT[position] || HEIGHT_CONTEXT.midfielder

  // Sort home stats by year (most recent first) for mini display
  const sortedStats = useMemo(() => {
    return [...homeStats].sort((a, b) => (b.season_year || 0) - (a.season_year || 0)).slice(0, 3)
  }, [homeStats])

  // Get stats modifier explanation
  const modifierExplanation = scoreSource === 'combined'
    ? getStatsModifierExplanation(objective.statsModifier, objective.statsScore, subjective.manualScore)
    : null

  // Don't show if no data at all
  if (!subjective.hasManual && objective.statsScore === null) {
    return null
  }

  return (
    <div className="score-breakdown-edu">
      {/* Header */}
      <div className="breakdown-edu-header">
        <span className="position-tag">{position.toUpperCase()}</span>
        <span className={`confidence-tag ${confidence}`}>
          {confidence === 'high' ? '●●●' : confidence === 'medium' ? '●●○' : '●○○'} {confidence}
        </span>
      </div>

      {/* Main Score Display */}
      <div className="score-final-display">
        <div className="final-score-circle">
          <span className="final-number">{score.displayScore}</span>
          <span className="final-label">Final</span>
        </div>
      </div>

      {/* Section: Your Assessment */}
      <div className="breakdown-section">
        <div className="section-header-edu">
          <Icon name="Eye" size="sm" />
          <span>Your Assessment</span>
        </div>
        <div className="section-content-edu">
          {subjective.hasManual ? (
            <>
              <div className="assessment-score">
                <span className="score-value">{subjective.rawManual}</span>
                <span className="score-scale">/10</span>
                <span className="score-converted">→ {subjective.manualScore} points</span>
              </div>
              <p className="assessment-hint">Video evaluation score</p>
            </>
          ) : (
            <p className="not-set-text">No video evaluation yet — add rating above</p>
          )}
        </div>
      </div>

      {/* Section: Placement Benchmark */}
      {subjective.hasManual && (
        <PlacementBenchmarkSection score={subjective.rawManual} />
      )}

      {/* Section: Division Prediction */}
      {subjective.hasManual && (
        <DivisionPredictionSection score={subjective.rawManual} />
      )}

      {/* Section: Stats Performance */}
      {(objective.statsScore !== null || sortedStats.length > 0) && (
        <div className="breakdown-section">
          <div className="section-header-edu">
            <Icon name="BarChart2" size="sm" />
            <span>Stats Performance</span>
            {scoreSource === 'combined' && (
              <span className={`modifier-badge ${objective.statsModifier > 0 ? 'positive' : objective.statsModifier < 0 ? 'negative' : ''}`}>
                {objective.statsModifier > 0 ? '↑' : objective.statsModifier < 0 ? '↓' : '='} {objective.statsModifier > 0 ? '+' : ''}{objective.statsModifier}
              </span>
            )}
          </div>
          <div className="section-content-edu">
            {/* Mini Stats Table */}
            {sortedStats.length > 0 && (
              <div className="mini-stats-table">
                {sortedStats.map((s, i) => (
                  <div key={i} className="mini-stats-row">
                    <span className="mini-year">{s.season_year || '—'}</span>
                    <span className="mini-club" title={s.club_name}>{s.club_name?.slice(0, 15) || '—'}{s.club_name?.length > 15 ? '...' : ''}</span>
                    <span className="mini-stat">{s.goals ?? 0}G</span>
                    <span className="mini-stat">{s.assists ?? 0}A</span>
                    <span className="mini-stat games">{s.games_played ?? s.games_total ?? 0}gp</span>
                  </div>
                ))}
              </div>
            )}

            {/* Stats Score */}
            {objective.statsScore !== null && (
              <div className="stats-score-display">
                <span className="stats-score-value">{objective.statsScore}</span>
                <span className="stats-score-label">/100 stats score</span>
              </div>
            )}

            {/* Modifier Explanation */}
            {modifierExplanation && (
              <p className="modifier-explanation">{modifierExplanation}</p>
            )}
          </div>
        </div>
      )}

      {/* Section: Physical Attributes */}
      <div className="breakdown-section physical-section">
        <div className="section-header-edu">
          <Icon name="Activity" size="sm" />
          <span>Physical</span>
          {physical.totalBonus !== 0 && (
            <span className="modifier-badge positive">+{physical.totalBonus}</span>
          )}
        </div>
        <div className="section-content-edu physical-content">
          {/* Height */}
          <div className="physical-row">
            <span className="physical-label">Height</span>
            {athlete.height_cm ? (
              <span className="physical-value">
                {athlete.height_cm}cm
                {athlete.height_cm >= heightContext.ideal && (
                  <span className="physical-badge good">✓ Ideal for {heightContext.label}</span>
                )}
                {athlete.height_cm >= heightContext.good && athlete.height_cm < heightContext.ideal && (
                  <span className="physical-badge okay">Good for {heightContext.label}</span>
                )}
                {athlete.height_cm < heightContext.good && (
                  <span className="physical-badge low">Below avg for {heightContext.label}</span>
                )}
              </span>
            ) : (
              <span className="physical-value not-set">Not recorded</span>
            )}
          </div>

          {/* Speed */}
          <div className="physical-row">
            <span className="physical-label">Speed</span>
            {athlete.forty_yard_time || athlete.sprint_time_20m ? (
              <span className="physical-value">
                {athlete.forty_yard_time && `${athlete.forty_yard_time}s (40yd)`}
                {athlete.sprint_time_20m && `${athlete.sprint_time_20m}s (20m)`}
                {physical.speedBonus > 0 && <span className="physical-badge good">+{physical.speedBonus} bonus</span>}
              </span>
            ) : (
              <span className="physical-value not-set">Not recorded</span>
            )}
          </div>
        </div>
      </div>

      {/* Section: Red Flags (only if significant) */}
      {significantFlags.length > 0 && (
        <div className="breakdown-section red-flags-section">
          <div className="section-header-edu warning">
            <Icon name="AlertTriangle" size="sm" />
            <span>Red Flags</span>
          </div>
          <div className="section-content-edu">
            <ul className="red-flags-list-edu">
              {significantFlags.map((flag, i) => (
                <li key={i} className={`red-flag-item-edu ${flag.severity}`}>
                  <Icon name="AlertCircle" size="xs" />
                  <span>{flag.message}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Section: Quick Notes */}
      <div className="breakdown-section notes-section">
        <div className="section-header-edu">
          <Icon name="StickyNote" size="sm" />
          <span>Notes</span>
          {onEdit && !isEditingNotes && (
            <button
              className="edit-notes-btn"
              onClick={() => setIsEditingNotes(true)}
              title="Edit notes"
            >
              <Icon name="Edit2" size="xs" />
            </button>
          )}
        </div>
        <div className="section-content-edu notes-content">
          {isEditingNotes ? (
            <div className="notes-edit-group">
              <textarea
                className="notes-textarea"
                value={editNotesValue}
                onChange={(e) => setEditNotesValue(e.target.value)}
                onBlur={handleSaveNotes}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setEditNotesValue(athlete.notes_internal || '')
                    setIsEditingNotes(false)
                  }
                }}
                placeholder="Add notes about this athlete (captain, injuries, attitude, etc.)"
                rows={3}
                autoFocus
                maxLength={500}
              />
              <div className="notes-edit-hint">
                <span>{editNotesValue.length}/500</span>
                <span>Press Escape to cancel</span>
              </div>
            </div>
          ) : (
            <div
              className={`notes-display ${!athlete.notes_internal ? 'empty' : ''} ${onEdit ? 'clickable' : ''}`}
              onClick={() => onEdit && setIsEditingNotes(true)}
            >
              {athlete.notes_internal || 'No notes yet. Click to add.'}
            </div>
          )}
        </div>
      </div>

      {/* Final Calculation Summary */}
      <div className="breakdown-summary">
        <div className="summary-line">
          <span className="summary-label">
            {scoreSource === 'combined' ? 'Your Rating + Stats Adjustment' :
             scoreSource === 'manual' ? 'Your Rating' :
             scoreSource === 'calculated' ? 'Stats-based Score' : '—'}
          </span>
          <span className="summary-value">{score.displayScore}</span>
        </div>
        {objective.dataQuality && (
          <span className={`quality-pill ${objective.dataQuality}`}>
            {objective.dataQuality === 'high' ? 'High' : objective.dataQuality === 'medium' ? 'Medium' : 'Low'} Quality Data
          </span>
        )}
      </div>
    </div>
  )
})
