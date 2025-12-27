/**
 * AthleteCard - World-class mobile card for athletes
 *
 * Scout-optimized card enabling rapid assessment of 1000+ athletes.
 * Shows: Status, Name, Sport/Position, NCAA eligibility, Scores, Stats, Tasks
 *
 * Features:
 * - Swipe left to reveal quick actions (Call, Email, Status)
 * - Touch-optimized for 44px minimum targets
 */
import { memo, useMemo, useState, useRef } from 'react'
import { calculateCompleteness } from '../lib/columnConfig'
import { Icon } from './ui'

// Swipe action buttons
const SWIPE_ACTIONS = [
    { id: 'call', icon: 'Phone', label: 'Call', color: 'var(--accent-success)' },
    { id: 'email', icon: 'Mail', label: 'Email', color: 'var(--accent-primary)' },
    { id: 'status', icon: 'Target', label: 'Status', color: 'var(--accent-warning)' }
]

// Swipe threshold to reveal actions
const SWIPE_THRESHOLD = 80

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
 * Format score for display (handle nulls)
 */
function formatScore(score) {
    if (score === null || score === undefined || score === '') return null
    const num = parseFloat(score)
    return isNaN(num) ? null : num.toFixed(1)
}

/**
 * AthleteCard component - Enhanced for scouts with swipe actions
 */
function AthleteCardComponent({
    athlete,
    onSelect,
    isSelected,
    taskCount = 0,
    onCall,
    onEmail,
    onStatusChange
}) {
    const completeness = useMemo(() => calculateCompleteness(athlete), [athlete])
    const statusInfo = getStatusInfo(athlete.process_status || athlete.status)
    const initials = getInitials(athlete.first_name, athlete.last_name)

    // Swipe state
    const [swipeOffset, setSwipeOffset] = useState(0)
    const [isRevealed, setIsRevealed] = useState(false)
    const touchStartRef = useRef({ x: 0, y: 0 })
    const isSwipingRef = useRef(false)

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

    // Touch handlers for swipe
    const handleTouchStart = (e) => {
        touchStartRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY
        }
        isSwipingRef.current = false
    }

    const handleTouchMove = (e) => {
        const deltaX = touchStartRef.current.x - e.touches[0].clientX
        const deltaY = Math.abs(e.touches[0].clientY - touchStartRef.current.y)

        // If vertical scroll is dominant, don't swipe
        if (deltaY > 20 && !isSwipingRef.current) return

        // Only track horizontal swipes (left = positive deltaX)
        if (deltaX > 10) {
            isSwipingRef.current = true
            e.preventDefault() // Prevent scroll when swiping
            const offset = Math.min(Math.max(0, deltaX), 180) // Max 180px reveal
            setSwipeOffset(offset)
        } else if (deltaX < -10 && isRevealed) {
            // Swiping right to close
            isSwipingRef.current = true
            const offset = Math.max(0, 180 + deltaX)
            setSwipeOffset(offset)
        }
    }

    const handleTouchEnd = () => {
        if (swipeOffset > SWIPE_THRESHOLD) {
            setSwipeOffset(180)
            setIsRevealed(true)
        } else {
            setSwipeOffset(0)
            setIsRevealed(false)
        }
        isSwipingRef.current = false
    }

    // Handle swipe action clicks
    const handleAction = (actionId, e) => {
        e.stopPropagation()
        // Close the swipe reveal
        setSwipeOffset(0)
        setIsRevealed(false)

        switch (actionId) {
            case 'call':
                onCall?.(athlete)
                break
            case 'email':
                onEmail?.(athlete)
                break
            case 'status':
                onStatusChange?.(athlete)
                break
        }
    }

    // Close revealed actions when tapping the card
    const handleCardClick = () => {
        if (isRevealed) {
            setSwipeOffset(0)
            setIsRevealed(false)
        } else if (!isSwipingRef.current) {
            onSelect?.(athlete)
        }
    }

    return (
        <div className={`athlete-card-wrapper ${isRevealed ? 'revealed' : ''}`}>
            {/* Hidden action buttons (revealed on swipe) */}
            <div className="athlete-card-actions">
                {SWIPE_ACTIONS.map(action => (
                    <button
                        key={action.id}
                        className="swipe-action"
                        style={{ '--action-color': action.color }}
                        onClick={(e) => handleAction(action.id, e)}
                        aria-label={action.label}
                    >
                        <Icon name={action.icon} size="md" />
                        <span>{action.label}</span>
                    </button>
                ))}
            </div>

            {/* Main card content (slides left on swipe) */}
            <div
                className={`athlete-card ${isSelected ? 'selected' : ''}`}
                style={{ transform: `translateX(-${swipeOffset}px)` }}
                onClick={handleCardClick}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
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
                                {athleticScore}
                            </span>
                        )}
                        {academicScore && (
                            <span className="score academic" title="Academic Score">
                                {academicScore}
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
        </div>
    )
}

// Memoize to prevent unnecessary re-renders
export const AthleteCard = memo(AthleteCardComponent)
