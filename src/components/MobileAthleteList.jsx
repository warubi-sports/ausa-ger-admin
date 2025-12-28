/**
 * MobileAthleteList - Virtual scrolling list of athlete cards
 *
 * Renders a touch-friendly list of AthleteCards with virtual scrolling
 * for performance with 1000+ athletes. Fetches its own data using
 * the same TanStack Query hooks as DataGrid.
 */
import { useRef, useMemo, useState, useCallback } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AthleteCard } from './AthleteCard'
import { Icon } from './ui'
import { useAthletes } from '../lib/athleteQueries'
import { getTaskCounts } from '../lib/taskService'
import { hapticMedium, hapticSuccess } from '../lib/haptic'

const CARD_HEIGHT = 120 // Updated height for enhanced cards
const PULL_THRESHOLD = 80 // Pixels to pull before triggering refresh

/**
 * MobileAthleteList component
 * @param {Object} props
 * @param {Object} props.filters - Filter object for athlete query
 * @param {Function} props.onSelectAthlete - Handler when athlete is tapped
 */
export function MobileAthleteList({ filters, onSelectAthlete }) {
    const parentRef = useRef(null)
    const queryClient = useQueryClient()

    // Pull-to-refresh state
    const [pullDistance, setPullDistance] = useState(0)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [touchStart, setTouchStart] = useState(null)
    const isPulling = pullDistance > 0

    // Fetch athletes using same query hook as DataGrid
    const { data: athletes = [], isLoading, error, isFetching } = useAthletes(filters)

    // Pull-to-refresh handlers
    const handleTouchStart = useCallback((e) => {
        // Only enable pull when at top of scroll
        if (parentRef.current?.scrollTop === 0 && !isRefreshing) {
            setTouchStart(e.touches[0].clientY)
        }
    }, [isRefreshing])

    const handleTouchMove = useCallback((e) => {
        if (touchStart === null || isRefreshing) return

        const currentY = e.touches[0].clientY
        const distance = Math.max(0, currentY - touchStart)

        // Dampen pull distance for rubber-band effect
        const dampened = Math.min(distance * 0.5, PULL_THRESHOLD * 1.5)
        setPullDistance(dampened)

        // Haptic feedback when crossing threshold
        if (dampened >= PULL_THRESHOLD && pullDistance < PULL_THRESHOLD) {
            hapticMedium()
        }
    }, [touchStart, isRefreshing, pullDistance])

    const handleTouchEnd = useCallback(async () => {
        if (touchStart === null) return

        if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
            setIsRefreshing(true)
            hapticSuccess()

            // Invalidate and refetch athletes
            await queryClient.invalidateQueries({ queryKey: ['athletes'] })

            // Brief delay to show success state
            setTimeout(() => {
                setIsRefreshing(false)
                setPullDistance(0)
            }, 500)
        } else {
            setPullDistance(0)
        }

        setTouchStart(null)
    }, [touchStart, pullDistance, isRefreshing, queryClient])

    // Get athlete IDs for task count lookup
    const athleteIds = useMemo(
        () => athletes.map(a => a.id),
        [athletes]
    )

    // Fetch task counts for all athletes (batched query)
    const { data: taskCounts = {} } = useQuery({
        queryKey: ['taskCounts', athleteIds],
        queryFn: () => getTaskCounts(athleteIds),
        enabled: athleteIds.length > 0,
        staleTime: 30000 // 30s cache
    })

    const rowVirtualizer = useVirtualizer({
        count: athletes.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => CARD_HEIGHT,
        overscan: 5
    })

    // Loading state
    if (isLoading) {
        return (
            <div className="mobile-athlete-list">
                <div className="mobile-athlete-list-empty">
                    <Icon name="Loader2" size="lg" className="spin" />
                    <p>Loading athletes...</p>
                </div>
            </div>
        )
    }

    // Error state
    if (error) {
        return (
            <div className="mobile-athlete-list">
                <div className="mobile-athlete-list-empty">
                    <Icon name="AlertCircle" size="lg" />
                    <p>Failed to load athletes</p>
                    <span style={{ fontSize: '0.8rem', marginTop: '4px' }}>
                        {error.message}
                    </span>
                </div>
            </div>
        )
    }

    // Empty state
    if (athletes.length === 0) {
        return (
            <div className="mobile-athlete-list">
                <div className="mobile-athlete-list-empty">
                    <Icon name="Users" size="lg" />
                    <p>No athletes found</p>
                    <span style={{ fontSize: '0.8rem', marginTop: '4px' }}>
                        Try adjusting your filters
                    </span>
                </div>
            </div>
        )
    }

    return (
        <div
            className="mobile-athlete-list"
            ref={parentRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            {/* Pull-to-refresh indicator */}
            {(isPulling || isRefreshing) && (
                <div
                    className="pull-to-refresh-indicator"
                    style={{
                        height: isRefreshing ? PULL_THRESHOLD : pullDistance,
                        opacity: Math.min(pullDistance / PULL_THRESHOLD, 1)
                    }}
                >
                    <div className={`pull-spinner ${isRefreshing ? 'refreshing' : ''}`}>
                        <Icon
                            name={isRefreshing ? 'Loader2' : 'ArrowDown'}
                            size="md"
                            className={isRefreshing ? 'spin' : ''}
                        />
                    </div>
                    <span className="pull-text">
                        {isRefreshing
                            ? 'Refreshing...'
                            : pullDistance >= PULL_THRESHOLD
                                ? 'Release to refresh'
                                : 'Pull to refresh'}
                    </span>
                </div>
            )}

            <div
                style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                    transform: isPulling || isRefreshing ? `translateY(${isRefreshing ? PULL_THRESHOLD : pullDistance}px)` : undefined,
                    transition: !isPulling && !isRefreshing ? 'transform 0.2s ease-out' : undefined
                }}
            >
                {rowVirtualizer.getVirtualItems().map(virtualRow => {
                    const athlete = athletes[virtualRow.index]
                    if (!athlete) return null

                    return (
                        <div
                            key={athlete.id}
                            style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                transform: `translateY(${virtualRow.start}px)`
                            }}
                        >
                            <AthleteCard
                                athlete={athlete}
                                onSelect={onSelectAthlete}
                                taskCount={taskCounts[athlete.id] || 0}
                            />
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
