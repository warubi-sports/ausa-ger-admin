/**
 * FMAttributeBar - Football Manager Style Attribute Bar
 *
 * Uses drawer__score-bar CSS classes for consistent spacing.
 * Chunky bars with value overlay, FM color coding.
 */

import React from 'react';
import { InfoTooltip } from '../InfoTooltip';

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
 * Score breakdown for tooltip display
 */
export interface ScoreBreakdown {
    base?: number;           // Base score (manual or stats)
    statsModifier?: number;  // Stats adjustment (±15 max)
    heightBonus?: number;    // Height bonus
    speedBonus?: number;     // Speed bonus
    source?: 'manual' | 'calculated' | 'combined' | 'none';
    explanation?: string;    // Human-readable explanation
}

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
    breakdown?: ScoreBreakdown;  // Optional breakdown for tooltip
}

/**
 * Format breakdown into tooltip text
 */
function formatBreakdownText(breakdown: ScoreBreakdown, finalValue: number): string {
    const lines: string[] = [];

    // Source explanation
    const sourceLabels: Record<string, string> = {
        'manual': 'Scout assessment',
        'calculated': 'Stats-based (no scout)',
        'combined': 'Scout + Stats validation',
        'none': 'No data available'
    };
    lines.push(sourceLabels[breakdown.source || 'none']);
    lines.push('─────────────');

    // Base score
    if (breakdown.base !== undefined && breakdown.base !== null) {
        const baseDisplay = (breakdown.base / 10).toFixed(1);
        lines.push(`Base: ${baseDisplay}`);
    }

    // Stats modifier (only for combined)
    if (breakdown.statsModifier && breakdown.statsModifier !== 0) {
        const sign = breakdown.statsModifier > 0 ? '+' : '';
        lines.push(`Stats: ${sign}${(breakdown.statsModifier / 10).toFixed(1)}`);
    }

    // Height bonus
    if (breakdown.heightBonus && breakdown.heightBonus > 0) {
        lines.push(`Height: +${(breakdown.heightBonus / 10).toFixed(1)}`);
    }

    // Speed bonus
    if (breakdown.speedBonus && breakdown.speedBonus > 0) {
        lines.push(`Speed: +${(breakdown.speedBonus / 10).toFixed(1)}`);
    }

    lines.push('─────────────');
    lines.push(`Total: ${finalValue.toFixed(1)}`);

    return lines.join('\n');
}

export const FMScoreRow: React.FC<FMScoreRowProps> = ({
    icon,
    label,
    sublabel,
    value,
    maxValue = 10,
    editable,
    onChange,
    breakdown,
}) => {
    const displayValue = value > 0 ? value.toFixed(1) : '—';

    // Debug: Log breakdown prop for Algorithm score
    if (label === 'Algorithm') {
        console.log('[FMScoreRow] Algorithm breakdown:', breakdown);
    }

    // Generate tooltip text if breakdown is provided
    const tooltipText = breakdown ? formatBreakdownText(breakdown, value) : null;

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
                <div className="drawer__score-bar-value-wrapper">
                    <span className="drawer__score-bar-value">{displayValue}</span>
                    {tooltipText && (
                        <InfoTooltip
                            text={tooltipText}
                            title={`${label} Breakdown`}
                            side="left"
                            size="sm"
                        />
                    )}
                </div>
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
