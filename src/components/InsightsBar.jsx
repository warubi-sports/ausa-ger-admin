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
import { Icon } from './ui'

const INSIGHT_ICONS = {
    stale: 'Clock',
    ready: 'Zap',
    d1: 'Crown',
    video: 'Video',
    academic: 'GraduationCap',
    active: 'Users'
}

const INSIGHT_COLORS = {
    high: 'danger',
    medium: 'warning',
    low: 'secondary'
}

export function InsightsBar({ athletes, onApplyFilter }) {
    const [currentIndex, setCurrentIndex] = useState(0)
    const [isHovered, setIsHovered] = useState(false)

    // Generate insights from athlete data
    const insights = useMemo(() => {
        if (!athletes || athletes.length === 0) return []
        return generateRosterInsights(athletes)
    }, [athletes])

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

    const current = insights[currentIndex]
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
