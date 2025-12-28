/**
 * AthleteCard - Clean mobile card for athletes
 *
 * Scout-optimized card enabling rapid assessment of 1000+ athletes.
 * Shows: Status, Name, Sport/Position, NCAA eligibility, Scores, Stats, Tasks
 *
 * Tap to open detail view - simple and intuitive.
 */
import { memo, useMemo } from 'react'
import { calculateCompleteness } from '../lib/columnConfig'
import { hapticLight } from '../lib/haptic'
import { Icon } from './ui'

/**
 * Get initials from athlete name
 */
function getInitials(firstName, lastName) {
    const first = firstName?.[0] || ''
    const last = lastName?.[0] || ''
    return (first + last).toUpperCase() || '?'
}

/**
 * Map status to display info with data-status for CSS
 */
function getStatusInfo(status) {
    const statusMap = {
        'Ready to Promote': { label: 'Ready', dataStatus: 'ready' },
        'Building Profile': { label: 'Building', dataStatus: 'building' },
        'Placed': { label: 'Placed', dataStatus: 'placed' },
        'Committed': { label: 'Committed', dataStatus: 'placed' },
        'Unresponsive': { label: 'Unresponsive', dataStatus: 'inactive' },
        'Indecisive': { label: 'Indecisive', dataStatus: 'inactive' },
        'On Hold': { label: 'On Hold', dataStatus: 'inactive' },
        'Lost': { label: 'Lost', dataStatus: 'inactive' },
        'New': { label: 'New', dataStatus: 'new' }
    }
    return statusMap[status] || { label: status || 'New', dataStatus: 'new' }
}

/**
 * Format score for display (hide nulls and zeros)
 */
function formatScore(score) {
    if (score === null || score === undefined || score === '') return null
    const num = parseFloat(score)
    // Hide zeros - a score of 0 means "not rated"
    if (isNaN(num) || num === 0) return null
    return num.toFixed(1)
}

/**
 * AthleteCard component - Clean tap-to-open design
 */
function AthleteCardComponent({
    athlete,
    onSelect,
    isSelected,
    taskCount = 0
}) {
    const completeness = useMemo(() => calculateCompleteness(athlete), [athlete])
    const statusInfo = getStatusInfo(athlete.process_status || athlete.status)
    const initials = getInitials(athlete.first_name, athlete.last_name)

    // Scores
    const athleticScore = formatScore(athlete.athletic_score)
    const academicScore = formatScore(athlete.academic_score)
    const hasScores = athleticScore || academicScore

    // NCAA predictions
    const hasNcaa = athlete.pred_ncaa_d1 || athlete.pred_ncaa_d2 || athlete.pred_ncaa_d3

    // Stats (for soccer primarily)
    const hasStats = athlete.stats_total_goals || athlete.stats_total_games
    const goals = athlete.stats_total_goals || 0
    const games = athlete.stats_total_games || 0
    const seasons = athlete.stats_seasons_count || 0

    // Meta info
    const metaParts = [
        athlete.sport,
        athlete.position_primary || athlete.position,
        athlete.recruiting_class ? `'${String(athlete.recruiting_class).slice(-2)}` : null
    ].filter(Boolean)

    return (
        <div
            className={`athlete-card ${isSelected ? 'selected' : ''}`}
            onClick={() => {
                hapticLight()
                onSelect?.(athlete)
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect?.(athlete)
                }
            }}
        >
            {/* Row 1: Identity */}
            <div className="athlete-card-header">
                <div
                    className="athlete-card-status-dot"
                    data-status={statusInfo.dataStatus}
                    title={statusInfo.label}
                />
                <div className="athlete-card-avatar">
                    {initials}
                </div>
                <div className="athlete-card-identity">
                    <div className="athlete-card-name">
                        {athlete.first_name} {athlete.last_name}
                    </div>
                    {metaParts.length > 0 && (
                        <div className="athlete-card-meta">
                            {metaParts.join(' · ')}
                        </div>
                    )}
                </div>
                <div className="athlete-card-action">
                    <Icon name="ChevronRight" size="sm" />
                </div>
            </div>

            {/* Row 2: Status + NCAA + Scores */}
            <div className="athlete-card-metrics">
                <span
                    className="athlete-card-status-badge"
                    data-status={statusInfo.dataStatus}
                >
                    {statusInfo.label}
                </span>

                {hasNcaa && (
                    <div className="athlete-card-ncaa">
                        {athlete.pred_ncaa_d1 && <span className="ncaa-badge d1">D1</span>}
                        {athlete.pred_ncaa_d2 && <span className="ncaa-badge d2">D2</span>}
                        {athlete.pred_ncaa_d3 && <span className="ncaa-badge d3">D3</span>}
                    </div>
                )}

                {hasScores && (
                    <div className="athlete-card-scores">
                        {athleticScore && (
                            <span className="score athletic" title="Athletic Score">
                                <span className="score-label">A</span>{athleticScore}
                            </span>
                        )}
                        {academicScore && (
                            <span className="score academic" title="Academic Score">
                                <span className="score-label">Ac</span>{academicScore}
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Row 3: Completeness + Stats + Tasks */}
            <div className="athlete-card-footer">
                <div className="athlete-card-completeness">
                    <div className="completeness-bar">
                        <div
                            className="completeness-fill"
                            style={{ width: `${completeness.percentage}%` }}
                        />
                    </div>
                    <span className="completeness-text">{completeness.percentage}%</span>
                </div>

                {hasStats && (
                    <div className="athlete-card-stats">
                        <span>{goals}G</span>
                        <span className="stats-divider">·</span>
                        <span>{games}GP</span>
                        {seasons > 0 && (
                            <>
                                <span className="stats-divider">·</span>
                                <span>{seasons}S</span>
                            </>
                        )}
                    </div>
                )}

                {taskCount > 0 && (
                    <div className="athlete-card-tasks" title={`${taskCount} pending tasks`}>
                        {taskCount}
                    </div>
                )}
            </div>
        </div>
    )
}

// Memoize to prevent unnecessary re-renders
export const AthleteCard = memo(AthleteCardComponent)
