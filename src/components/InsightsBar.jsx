/**
 * InsightsBar - AI-powered rotating roster insights
 *
 * Shows proactive intelligence about the athlete roster:
 * - Stale profiles needing attention
 * - Athletes ready to promote
 * - D1 candidates in early pipeline
 * - Missing videos, academic concerns
 */

import { useState, useEffect, useMemo } from 'react'
import { generateRosterInsights } from '../lib/rosterAnalyzer'
import { getTaskStats } from '../lib/taskService'
import { Icon } from './ui'

const INSIGHT_ICONS = {
    stale: 'Clock',
    ready: 'Zap',
    d1: 'Crown',
    video: 'Video',
    academic: 'GraduationCap',
    active: 'Users',
    tasks: 'CheckSquare'
}

const INSIGHT_COLORS = {
    high: 'danger',
    medium: 'warning',
    low: 'secondary'
}

export function InsightsBar({ athletes, onApplyFilter }) {
    const [currentIndex, setCurrentIndex] = useState(0)
    const [isHovered, setIsHovered] = useState(false)
    const [taskStats, setTaskStats] = useState(null)

    // Fetch task stats
    useEffect(() => {
        getTaskStats().then(setTaskStats).catch(() => {})
    }, [athletes]) // Refresh when athletes change

    // Generate insights from athlete data + task stats
    const insights = useMemo(() => {
        if (!athletes || athletes.length === 0) return []

        const rosterInsights = generateRosterInsights(athletes)

        // Add task insights if we have stats
        if (taskStats && taskStats.total > 0) {
            const highPriority = taskStats.byPriority?.high || 0

            // High priority tasks need attention
            if (highPriority > 0) {
                rosterInsights.push({
                    type: 'tasks',
                    priority: 'high',
                    message: `${highPriority} high-priority task${highPriority > 1 ? 's' : ''} need attention`,
                    filter: { hasTasks: true }
                })
            }

            // Athletes with pending tasks
            if (taskStats.athleteCount > 0) {
                rosterInsights.push({
                    type: 'tasks',
                    priority: highPriority > 0 ? 'medium' : 'low',
                    message: `${taskStats.athleteCount} athlete${taskStats.athleteCount > 1 ? 's' : ''} have pending tasks (${taskStats.total} total)`,
                    filter: { hasTasks: true }
                })
            }
        }

        // Re-sort by priority after adding task insights
        const priorityOrder = { high: 0, medium: 1, low: 2 }
        return rosterInsights.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    }, [athletes, taskStats])

    // Rotate through insights every 5 seconds (unless hovered)
    useEffect(() => {
        // Early return with explicit undefined cleanup to prevent memory leaks
        if (insights.length <= 1 || isHovered) {
            return undefined
        }

        const timer = setInterval(() => {
            setCurrentIndex(prev => (prev + 1) % insights.length)
        }, 5000)

        return () => {
            clearInterval(timer)
        }
    }, [insights.length, isHovered])

    // Reset index when insights change
    useEffect(() => {
        setCurrentIndex(0)
    }, [insights.length])

    if (insights.length === 0) return null

    // Guard against stale currentIndex when insights array shrinks
    const safeIndex = Math.min(currentIndex, insights.length - 1)
    const current = safeIndex >= 0 ? insights[safeIndex] : null

    if (!current) return null

    const iconName = INSIGHT_ICONS[current.type] || 'Sparkles'
    const colorClass = INSIGHT_COLORS[current.priority] || 'secondary'

    return (
        <div
            className={`insights-bar insights-${colorClass}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="insights-content">
                <Icon name="Sparkles" size="sm" className="insights-sparkle" />
                <Icon name={iconName} size="sm" />
                <span className="insights-message">{current.message}</span>
            </div>

            <div className="insights-actions">
                {insights.length > 1 && (
                    <div className="insights-nav">
                        <button
                            className="insights-nav-btn"
                            onClick={() => setCurrentIndex(prev =>
                                prev === 0 ? insights.length - 1 : prev - 1
                            )}
                        >
                            <Icon name="ChevronLeft" size="xs" />
                        </button>
                        <span className="insights-counter">
                            {currentIndex + 1}/{insights.length}
                        </span>
                        <button
                            className="insights-nav-btn"
                            onClick={() => setCurrentIndex(prev =>
                                (prev + 1) % insights.length
                            )}
                        >
                            <Icon name="ChevronRight" size="xs" />
                        </button>
                    </div>
                )}
                {current.filter && onApplyFilter && (
                    <button
                        className="insights-view-btn"
                        onClick={() => onApplyFilter(current.filter)}
                    >
                        View
                        <Icon name="ChevronRight" size="xs" />
                    </button>
                )}
            </div>
        </div>
    )
}

export default InsightsBar
