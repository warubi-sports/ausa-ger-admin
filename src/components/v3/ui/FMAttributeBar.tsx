/**
 * FMAttributeBar - Football Manager Style Attribute Bar
 *
 * Uses drawer__score-bar CSS classes for consistent spacing.
 * Chunky bars with value overlay, FM color coding.
 */

import React from 'react';

interface FMAttributeBarProps {
    value: number;
    maxValue?: number;
    showLabel?: boolean;
    animate?: boolean;
}

export const FMAttributeBar: React.FC<FMAttributeBarProps> = ({
    value,
    maxValue = 10,
    showLabel = true,
    animate = true,
}) => {
    const percentage = Math.min((value / maxValue) * 100, 100);
    const displayValue = value > 0 ? value.toFixed(1) : '—';

    // Get color variant based on value
    const getColorClass = () => {
        if (value >= 8) return 'drawer__score-bar-fill--cyan';
        if (value >= 6) return 'drawer__score-bar-fill--green';
        if (value >= 4) return 'drawer__score-bar-fill--amber';
        return 'drawer__score-bar-fill--red';
    };

    return (
        <div className="drawer__score-bar-track">
            <div
                className={`drawer__score-bar-fill ${getColorClass()}`}
                style={{
                    width: `${percentage}%`,
                    transition: animate ? 'width 0.5s ease' : 'none'
                }}
            />
        </div>
    );
};

/**
 * FMScoreRow - Complete row with icon, label, and attribute bar
 * Uses drawer__score-bar CSS classes
 */
interface FMScoreRowProps {
    icon?: React.ReactNode;
    label: string;
    sublabel?: string;
    value: number;
    maxValue?: number;
    editable?: boolean;
    onChange?: (val: number) => void;
}

export const FMScoreRow: React.FC<FMScoreRowProps> = ({
    icon,
    label,
    sublabel,
    value,
    maxValue = 10,
    editable,
    onChange,
}) => {
    const displayValue = value > 0 ? value.toFixed(1) : '—';

    return (
        <div className="drawer__score-bar">
            {/* Label row */}
            <div className="drawer__score-bar-header">
                <div className="drawer__score-bar-label">
                    {icon}
                    <span>{label}</span>
                    {sublabel && (
                        <span className="drawer__score-bar-sublabel">{sublabel}</span>
                    )}
                </div>
                <span className="drawer__score-bar-value">{displayValue}</span>
            </div>

            {/* Attribute bar */}
            <FMAttributeBar value={value} maxValue={maxValue} />

            {/* Editable slider */}
            {editable && onChange && (
                <input
                    type="range"
                    min="0"
                    max={maxValue}
                    step="0.5"
                    value={value || 0}
                    onChange={(e) => onChange(parseFloat(e.target.value))}
                    className="drawer__slider"
                />
            )}
        </div>
    );
};
