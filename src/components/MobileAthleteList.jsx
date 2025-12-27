/**
 * MobileAthleteList - Virtual scrolling list of athlete cards
 *
 * Renders a touch-friendly list of AthleteCards with virtual scrolling
 * for performance with 1000+ athletes. Fetches its own data using
 * the same TanStack Query hooks as DataGrid.
 */
import { useRef, useMemo } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useQuery } from '@tanstack/react-query'
import { AthleteCard } from './AthleteCard'
import { Icon } from './ui'
import { useAthletes } from '../lib/athleteQueries'
import { getTaskCounts } from '../lib/taskService'

const CARD_HEIGHT = 120 // Updated height for enhanced cards

/**
 * MobileAthleteList component
 * @param {Object} props
 * @param {Object} props.filters - Filter object for athlete query
 * @param {Function} props.onSelectAthlete - Handler when athlete is tapped
 * @param {Function} props.onCall - Handler for call action
 * @param {Function} props.onEmail - Handler for email action
 * @param {Function} props.onStatusChange - Handler for status change action
 */
export function MobileAthleteList({ filters, onSelectAthlete, onCall, onEmail, onStatusChange }) {
    const parentRef = useRef(null)

    // Fetch athletes using same query hook as DataGrid
    const { data: athletes = [], isLoading, error } = useAthletes(filters)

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
        <div className="mobile-athlete-list" ref={parentRef}>
            <div
                style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative'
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
                                onCall={onCall}
                                onEmail={onEmail}
                                onStatusChange={onStatusChange}
                            />
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
