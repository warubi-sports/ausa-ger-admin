/**
 * MobileQuickFilter - Bottom sheet for quick mobile filtering
 *
 * Features:
 * - One-tap status filters
 * - Horizontal scrolling sport chips
 * - Recruiting class selection
 * - Swipe-to-dismiss gesture
 */
import { useState, useRef, useEffect } from 'react'
import { hapticLight, hapticSuccess } from '../lib/haptic'
import { Icon } from './ui'

// Status chips for quick selection
const STATUS_OPTIONS = [
    { value: '', label: 'All', icon: 'Users' },
    { value: 'New', label: 'New', icon: 'Star' },
    { value: 'Building Profile', label: 'Building', icon: 'Activity' },
    { value: 'Ready to Promote', label: 'Ready', icon: 'Target' },
    { value: 'In Conversation', label: 'Talking', icon: 'Phone' },
    { value: 'Placed', label: 'Placed', icon: 'CheckCircle' }
]

const CLASS_OPTIONS = [
    { value: '', label: 'All Classes' },
    { value: 2026, label: '2026' },
    { value: 2025, label: '2025' },
    { value: 2024, label: '2024' }
]

/**
 * @param {Object} props
 * @param {boolean} props.isOpen - Sheet visibility
 * @param {Function} props.onClose - Close handler
 * @param {Object} props.filters - Current filter values
 * @param {Function} props.onFilterChange - Filter update handler
 * @param {string[]} props.sports - Available sport options
 */
export function MobileQuickFilter({ isOpen, onClose, filters, onFilterChange, sports = [] }) {
    const sheetRef = useRef(null)
    const [dragStart, setDragStart] = useState(null)
    const [dragOffset, setDragOffset] = useState(0)

    // Handle swipe-to-dismiss
    const handleTouchStart = (e) => {
        setDragStart(e.touches[0].clientY)
    }

    const handleTouchMove = (e) => {
        if (dragStart === null) return
        const offset = Math.max(0, e.touches[0].clientY - dragStart)
        setDragOffset(offset)
    }

    const handleTouchEnd = () => {
        if (dragOffset > 100) {
            onClose()
        }
        setDragStart(null)
        setDragOffset(0)
    }

    // Close on backdrop click
    const handleBackdropClick = (e) => {
        if (e.target.classList.contains('filter-sheet-backdrop')) {
            onClose()
        }
    }

    // Active filter count
    const activeCount = [
        filters.status,
        filters.sport,
        filters.recruitingClass
    ].filter(Boolean).length

    if (!isOpen) return null

    return (
        <div
            className="filter-sheet-backdrop"
            onClick={handleBackdropClick}
            style={{ opacity: 1 - (dragOffset / 300) }}
        >
            <div
                ref={sheetRef}
                className="filter-sheet"
                style={{ transform: `translateY(${dragOffset}px)` }}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {/* Handle bar */}
                <div className="filter-sheet-handle">
                    <div className="handle-bar" />
                </div>

                {/* Header */}
                <div className="filter-sheet-header">
                    <h2>Filters {activeCount > 0 && <span className="filter-count">{activeCount}</span>}</h2>
                    {activeCount > 0 && (
                        <button
                            className="btn-ghost btn-sm"
                            onClick={() => onFilterChange({ status: '', sport: '', recruitingClass: '' })}
                        >
                            Clear All
                        </button>
                    )}
                </div>

                {/* Status chips */}
                <div className="filter-section">
                    <label className="filter-section-label">Status</label>
                    <div className="filter-chips">
                        {STATUS_OPTIONS.map(opt => (
                            <button
                                key={opt.value}
                                className={`filter-chip ${filters.status === opt.value ? 'active' : ''}`}
                                onClick={() => {
                                    hapticLight()
                                    onFilterChange({ ...filters, status: opt.value })
                                }}
                            >
                                <Icon name={opt.icon} size="sm" />
                                <span>{opt.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Sport chips - horizontal scroll */}
                <div className="filter-section">
                    <label className="filter-section-label">Sport</label>
                    <div className="filter-chips filter-chips-scroll">
                        <button
                            className={`filter-chip ${!filters.sport ? 'active' : ''}`}
                            onClick={() => {
                                hapticLight()
                                onFilterChange({ ...filters, sport: '' })
                            }}
                        >
                            All Sports
                        </button>
                        {sports.map(sport => (
                            <button
                                key={sport}
                                className={`filter-chip ${filters.sport === sport ? 'active' : ''}`}
                                onClick={() => {
                                    hapticLight()
                                    onFilterChange({ ...filters, sport })
                                }}
                            >
                                {sport}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Class selection */}
                <div className="filter-section">
                    <label className="filter-section-label">Recruiting Class</label>
                    <div className="filter-chips">
                        {CLASS_OPTIONS.map(opt => (
                            <button
                                key={opt.value}
                                className={`filter-chip ${filters.recruitingClass === opt.value ? 'active' : ''}`}
                                onClick={() => {
                                    hapticLight()
                                    onFilterChange({ ...filters, recruitingClass: opt.value })
                                }}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Apply button */}
                <div className="filter-sheet-footer">
                    <button className="btn-primary btn-block" onClick={() => {
                        hapticSuccess()
                        onClose()
                    }}>
                        Show Results
                    </button>
                </div>
            </div>
        </div>
    )
}
