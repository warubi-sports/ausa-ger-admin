/**
 * ScoreCard Component
 *
 * Displays athlete scores (Athletic, Academic, Eligibility, Budget) with visual bars
 * and confidence indicators. Shows missing data to guide profile completion.
 */
import { memo, useMemo } from 'react'
import { getAllScores } from '../lib/scoringService'

/**
 * Progress bar with confidence indicator
 */
function ScoreBar({ score, confidence, confidenceLevel, label }) {
    const barColor = score === null
        ? 'var(--bg-tertiary)'
        : score >= 70 ? 'var(--accent-success)'
        : score >= 40 ? 'var(--accent-warning)'
        : 'var(--accent-danger)'

    const confidenceColor = confidenceLevel === 'high'
        ? 'var(--accent-success)'
        : confidenceLevel === 'medium'
        ? 'var(--accent-warning)'
        : 'var(--accent-danger)'

    return (
        <div className="score-bar-container">
            <div className="score-bar-header">
                <span className="score-bar-label">{label}</span>
                <span className="score-bar-value">
                    {score !== null ? score : '—'}
                </span>
            </div>
            <div className="score-bar-track">
                <div
                    className="score-bar-fill"
                    style={{
                        width: score !== null ? `${score}%` : '0%',
                        backgroundColor: barColor
                    }}
                />
            </div>
            {confidenceLevel && (
                <div
                    className="score-confidence-dot"
                    style={{ backgroundColor: confidenceColor }}
                    title={`${confidence}% data confidence`}
                />
            )}
        </div>
    )
}

/**
 * Eligibility status badge
 */
function EligibilityBadge({ status, statusLabel, confidence }) {
    const statusClass = status === 'clear' ? 'eligible-clear'
        : status === 'issue' ? 'eligible-issue'
        : 'eligible-unknown'

    return (
        <div className={`eligibility-badge ${statusClass}`}>
            <span className="eligibility-icon">
                {status === 'clear' ? '✓' : status === 'issue' ? '⚠' : '?'}
            </span>
            <span className="eligibility-label">{statusLabel}</span>
        </div>
    )
}

/**
 * Division fit display
 */
function DivisionFit({ divisions, display }) {
    if (!divisions.length) {
        return <span className="division-unknown">Not assessed</span>
    }

    return (
        <div className="division-tags">
            {divisions.map(div => (
                <span key={div} className={`division-tag division-${div.toLowerCase()}`}>
                    {div}
                </span>
            ))}
        </div>
    )
}

/**
 * Compact score card for grid row
 */
export const ScoreCardCompact = memo(function ScoreCardCompact({ athlete }) {
    const scores = useMemo(() => getAllScores(athlete), [athlete])

    return (
        <div className="score-card-compact">
            {/* Athletic Score */}
            <div
                className={`score-pill ${scores.athletic.confidenceLevel}`}
                title={`Athletic: ${scores.athletic.displayScore}/100\nConfidence: ${scores.athletic.confidence}%\n${scores.athletic.missing.length > 0 ? `Missing: ${scores.athletic.missing.join(', ')}` : 'All fields complete'}`}
            >
                <span className="score-pill-icon">⚽</span>
                <span className="score-pill-value">{scores.athletic.displayScore}</span>
            </div>

            {/* Academic Score */}
            <div
                className={`score-pill ${scores.academic.confidenceLevel}`}
                title={`Academic: ${scores.academic.displayScore}/100\nConfidence: ${scores.academic.confidence}%\n${scores.academic.missing.length > 0 ? `Missing: ${scores.academic.missing.join(', ')}` : 'All fields complete'}`}
            >
                <span className="score-pill-icon">🎓</span>
                <span className="score-pill-value">{scores.academic.displayScore}</span>
            </div>

            {/* Eligibility */}
            <div
                className={`score-pill eligibility-${scores.eligibility.status}`}
                title={`Eligibility: ${scores.eligibility.statusLabel}\n${scores.eligibility.missing.length > 0 ? `Missing: ${scores.eligibility.missing.join(', ')}` : ''}`}
            >
                <span className="score-pill-icon">
                    {scores.eligibility.status === 'clear' ? '✓' : scores.eligibility.status === 'issue' ? '⚠' : '?'}
                </span>
            </div>

            {/* Budget */}
            <div
                className={`score-pill budget-${scores.budget.level}`}
                title={`Budget: ${scores.budget.display}${scores.budget.min && scores.budget.max ? ` ($${(scores.budget.min/1000).toFixed(0)}k - $${(scores.budget.max/1000).toFixed(0)}k)` : ''}`}
            >
                <span className="score-pill-value">{scores.budget.display}</span>
            </div>
        </div>
    )
})

/**
 * Full score card for expanded view
 */
export const ScoreCardFull = memo(function ScoreCardFull({ athlete }) {
    const scores = useMemo(() => getAllScores(athlete), [athlete])

    return (
        <div className="score-card-full">
            <div className="score-card-section">
                <h4 className="score-card-section-title">Performance Scores</h4>
                <div className="score-bars">
                    <ScoreBar
                        score={scores.athletic.score}
                        confidence={scores.athletic.confidence}
                        confidenceLevel={scores.athletic.confidenceLevel}
                        label="Athletic"
                    />
                    <ScoreBar
                        score={scores.academic.score}
                        confidence={scores.academic.confidence}
                        confidenceLevel={scores.academic.confidenceLevel}
                        label="Academic"
                    />
                    <ScoreBar
                        score={scores.profile.percent}
                        confidence={100}
                        confidenceLevel="high"
                        label="Profile"
                    />
                </div>
            </div>

            <div className="score-card-section">
                <h4 className="score-card-section-title">Status</h4>
                <div className="score-card-status-row">
                    <div className="status-item">
                        <span className="status-label">Eligibility</span>
                        <EligibilityBadge
                            status={scores.eligibility.status}
                            statusLabel={scores.eligibility.statusLabel}
                            confidence={scores.eligibility.confidence}
                        />
                    </div>
                    <div className="status-item">
                        <span className="status-label">Budget</span>
                        <span className={`budget-display budget-${scores.budget.level}`}>
                            {scores.budget.display}
                        </span>
                    </div>
                    <div className="status-item">
                        <span className="status-label">Division Fit</span>
                        <DivisionFit
                            divisions={scores.division.divisions}
                            display={scores.division.display}
                        />
                    </div>
                </div>
            </div>

            {/* Missing Data */}
            {(scores.athletic.missing.length > 0 || scores.academic.missing.length > 0 || scores.profile.missingCritical.length > 0) && (
                <div className="score-card-section score-card-gaps">
                    <h4 className="score-card-section-title">
                        <span className="gap-icon">⚠</span>
                        Missing Data
                    </h4>
                    <div className="gap-chips">
                        {scores.profile.missingCritical.slice(0, 4).map(field => (
                            <span key={field} className="gap-chip critical">
                                {formatFieldName(field)}
                            </span>
                        ))}
                        {scores.athletic.missing.slice(0, 2).map(field => (
                            <span key={field} className="gap-chip athletic">
                                {field}
                            </span>
                        ))}
                        {scores.academic.missing.slice(0, 2).map(field => (
                            <span key={field} className="gap-chip academic">
                                {field}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
})

/**
 * Format field name for display
 */
function formatFieldName(fieldKey) {
    const labels = {
        first_name: 'First Name',
        last_name: 'Last Name',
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
        academic_score: 'Academic Score',
        earliest_placement: 'Start Date',
        citizenship: 'Citizenship'
    }
    return labels[fieldKey] || fieldKey.replace(/_/g, ' ')
}

export default ScoreCardCompact
