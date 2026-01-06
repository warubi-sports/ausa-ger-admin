/**
 * DataHealthRing - FM-Style Profile Completeness Indicator
 *
 * Premium circular progress ring with interactive popover checklist.
 * Uses health__* CSS classes for consistent Football Manager styling.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Athlete } from './types';
import { Check, AlertTriangle, ChevronRight, ChevronDown, ChevronUp, Target, Zap } from 'lucide-react';
import { calculateDataHealth, HealthItem, ReadinessData } from './dataHealthHelpers';

// Re-export types for consumers
export type { HealthItem, ReadinessData };
export { calculateDataHealth };

interface DataHealthRingProps {
    athlete: Athlete;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    interactive?: boolean;
    className?: string;
    onFix?: (field: string) => void;
}

const SIZE_CONFIG = {
    sm: { dim: 32, stroke: 3, fontSize: 'text-[8px]' },
    md: { dim: 48, stroke: 4, fontSize: 'text-[10px]' },
    lg: { dim: 64, stroke: 5, fontSize: 'text-xs' },
    xl: { dim: 80, stroke: 6, fontSize: 'text-sm' },
};

export const DataHealthRing: React.FC<DataHealthRingProps> = ({
    athlete,
    size = 'md',
    interactive = false,
    className = '',
    onFix,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);
    const { score, status, missing, completed, blockers } = calculateDataHealth(athlete);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const { dim, stroke, fontSize } = SIZE_CONFIG[size];
    const radius = (dim - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    // Status-based styling
    const statusClass =
        status === 'Ready' ? 'health__ring--ready' :
        status === 'Almost' ? 'health__ring--almost' : 'health__ring--incomplete';

    return (
        <div className={`health__ring-container ${className}`} ref={popoverRef}>
            {/* Ring Wrapper */}
            <div
                className={`health__ring ${statusClass} ${interactive ? 'health__ring--interactive' : ''}`}
                style={{ width: dim, height: dim }}
                onClick={(e) => {
                    if (interactive) {
                        e.stopPropagation();
                        setIsOpen(!isOpen);
                    }
                }}
            >
                {/* SVG Ring */}
                <svg className="health__ring-svg" style={{ width: dim, height: dim }}>
                    {/* Background track */}
                    <circle
                        cx={dim / 2}
                        cy={dim / 2}
                        r={radius}
                        strokeWidth={stroke}
                        className="health__ring-track"
                    />
                    {/* Progress arc */}
                    <circle
                        cx={dim / 2}
                        cy={dim / 2}
                        r={radius}
                        strokeWidth={stroke}
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        className="health__ring-progress"
                    />
                </svg>

                {/* Center Score */}
                <div className="health__ring-score">
                    <span className={fontSize}>{score}%</span>
                </div>

                {/* Blocker Indicator */}
                {blockers.length > 0 && (
                    <div className="health__ring-blocker">
                        <AlertTriangle size={8} />
                    </div>
                )}
            </div>

            {/* Popover Checklist */}
            {isOpen && interactive && (
                <HealthPopover
                    athleteName={athlete.fullName}
                    score={score}
                    status={status}
                    missing={missing}
                    completed={completed}
                    showCompleted={showCompleted}
                    onToggleCompleted={() => setShowCompleted(!showCompleted)}
                    onFix={(id) => {
                        setIsOpen(false);
                        if (onFix) onFix(id);
                    }}
                />
            )}
        </div>
    );
};

// --- Popover Component ---

interface HealthPopoverProps {
    athleteName: string;
    score: number;
    status: 'Ready' | 'Almost' | 'Incomplete';
    missing: HealthItem[];
    completed: HealthItem[];
    showCompleted: boolean;
    onToggleCompleted: () => void;
    onFix: (id: string) => void;
}

const HealthPopover: React.FC<HealthPopoverProps> = ({
    athleteName,
    score,
    status,
    missing,
    completed,
    showCompleted,
    onToggleCompleted,
    onFix,
}) => {
    const statusClass =
        status === 'Ready' ? 'health__popover--ready' :
        status === 'Almost' ? 'health__popover--almost' : 'health__popover--incomplete';

    return (
        <div
            className={`health__popover ${statusClass}`}
            onClick={(e) => e.stopPropagation()}
        >
            {/* Arrow */}
            <div className="health__popover-arrow" />

            {/* Header */}
            <div className="health__popover-header">
                <div className="health__popover-header-left">
                    <div className="health__popover-title">
                        <Target size={14} />
                        <span>{athleteName}</span>
                    </div>
                    <div className="health__popover-subtitle">
                        Profile Completeness
                    </div>
                </div>
                <div className="health__popover-score">
                    <span className="health__popover-score-value">{score}%</span>
                    <span className="health__popover-score-label">{status}</span>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="health__popover-progress">
                <div className="health__popover-progress-fill" style={{ width: `${score}%` }} />
            </div>

            {/* Stats Row */}
            <div className="health__popover-stats">
                <div className="health__popover-stat">
                    <span className="health__popover-stat-value health__popover-stat-value--missing">{missing.length}</span>
                    <span className="health__popover-stat-label">Missing</span>
                </div>
                <div className="health__popover-stat">
                    <span className="health__popover-stat-value health__popover-stat-value--complete">{completed.length}</span>
                    <span className="health__popover-stat-label">Complete</span>
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="health__popover-content">
                {/* Missing Items */}
                {missing.length === 0 ? (
                    <div className="health__popover-empty">
                        <div className="health__popover-empty-icon">
                            <Check size={24} />
                        </div>
                        <div className="health__popover-empty-title">All Data Collected!</div>
                        <div className="health__popover-empty-text">
                            This profile is ready for coach outreach.
                        </div>
                    </div>
                ) : (
                    <div className="health__popover-list">
                        {missing.map((item) => (
                            <MissingItemRow key={item.id} item={item} onFix={onFix} />
                        ))}
                    </div>
                )}

                {/* Completed Items Accordion */}
                {completed.length > 0 && (
                    <div className="health__popover-accordion">
                        <button
                            onClick={onToggleCompleted}
                            className="health__popover-accordion-btn"
                        >
                            <span>View {completed.length} Completed</span>
                            {showCompleted ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>

                        {showCompleted && (
                            <div className="health__popover-list health__popover-list--completed">
                                {completed.map((item) => (
                                    <CompletedItemRow key={item.id} item={item} />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Item Row Components ---

const MissingItemRow: React.FC<{ item: HealthItem; onFix: (id: string) => void }> = ({ item, onFix }) => {
    const isCritical = item.category === 'Critical';
    const Icon = item.icon;

    return (
        <div className={`health__item ${isCritical ? 'health__item--critical' : ''}`}>
            <div className="health__item-left">
                <div className="health__item-icon">
                    <Icon size={14} />
                </div>
                <div className="health__item-info">
                    <span className="health__item-label">{item.label}</span>
                    {isCritical && (
                        <span className="health__item-badge">
                            <Zap size={8} />
                            Blocker
                        </span>
                    )}
                </div>
            </div>

            <button
                onClick={() => onFix(item.id)}
                className="health__item-action"
            >
                <span>Add</span>
                <ChevronRight size={12} />
            </button>
        </div>
    );
};

const CompletedItemRow: React.FC<{ item: HealthItem }> = ({ item }) => (
    <div className="health__item health__item--completed">
        <div className="health__item-left">
            <div className="health__item-icon health__item-icon--check">
                <Check size={12} strokeWidth={3} />
            </div>
            <span className="health__item-label">{item.label}</span>
        </div>
        {item.value && (
            <span className="health__item-value">{item.value}</span>
        )}
    </div>
);
