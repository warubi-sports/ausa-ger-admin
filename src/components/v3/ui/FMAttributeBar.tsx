/**
 * FMAttributeBar - Football Manager Style Attribute Bar
 *
 * Chunky 14px bars with value overlay inside, FM color coding,
 * and subtle glow effects for high scores.
 */

import React from 'react';

interface FMAttributeBarProps {
    value: number;
    maxValue?: number;
    showLabel?: boolean;
    size?: 'sm' | 'md' | 'lg';
    animate?: boolean;
}

export const FMAttributeBar: React.FC<FMAttributeBarProps> = ({
    value,
    maxValue = 10,
    showLabel = true,
    size = 'md',
    animate = true,
}) => {
    const percentage = Math.min((value / maxValue) * 100, 100);
    const displayValue = value > 0 ? value.toFixed(1) : '—';

    // FM color system
    const getBarColor = () => {
        if (value >= 8) return {
            bg: 'bg-gradient-to-r from-cyan-500 to-cyan-400',
            glow: 'shadow-[0_0_12px_rgba(0,212,255,0.5)]',
            text: 'text-cyan-900',
        };
        if (value >= 6) return {
            bg: 'bg-gradient-to-r from-green-600 to-green-500',
            glow: 'shadow-[0_0_8px_rgba(76,175,80,0.4)]',
            text: 'text-green-900',
        };
        if (value >= 4) return {
            bg: 'bg-gradient-to-r from-amber-600 to-amber-500',
            glow: '',
            text: 'text-amber-900',
        };
        return {
            bg: 'bg-gradient-to-r from-red-700 to-red-600',
            glow: '',
            text: 'text-red-100',
        };
    };

    const colors = getBarColor();
    const heightClass = size === 'sm' ? 'h-3' : size === 'lg' ? 'h-5' : 'h-4';
    const textClass = size === 'sm' ? 'text-[9px]' : size === 'lg' ? 'text-xs' : 'text-[10px]';

    return (
        <div className="relative w-full">
            {/* Track (background) */}
            <div className={`
                ${heightClass} w-full rounded-sm overflow-hidden
                bg-[#0a0a14]
                shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]
            `}>
                {/* Filled bar */}
                <div
                    className={`
                        h-full rounded-sm relative overflow-hidden
                        ${colors.bg} ${colors.glow}
                        ${animate ? 'transition-all duration-700 ease-out' : ''}
                    `}
                    style={{ width: `${percentage}%` }}
                >
                    {/* Inner highlight */}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/25 to-transparent h-1/2" />

                    {/* Value label inside bar */}
                    {showLabel && value > 0 && percentage > 20 && (
                        <span className={`
                            absolute right-1.5 top-1/2 -translate-y-1/2
                            ${textClass} font-bold tabular-nums
                            ${colors.text}
                            drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]
                        `}>
                            {displayValue}
                        </span>
                    )}
                </div>
            </div>

            {/* Value label outside bar (for low percentages) */}
            {showLabel && (value <= 0 || percentage <= 20) && (
                <span className={`
                    absolute right-1.5 top-1/2 -translate-y-1/2
                    ${textClass} font-bold tabular-nums text-slate-500
                `}>
                    {displayValue}
                </span>
            )}
        </div>
    );
};

/**
 * FMScoreRow - Complete row with icon, label, and attribute bar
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
    return (
        <div className="group">
            {/* Label row */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                    {icon && <span className="text-slate-500">{icon}</span>}
                    <div className="flex items-baseline gap-2">
                        <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wide">
                            {label}
                        </span>
                        {sublabel && (
                            <span className="text-[10px] text-slate-600">{sublabel}</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Attribute bar */}
            <FMAttributeBar value={value} maxValue={maxValue} size="md" />

            {/* Editable slider */}
            {editable && onChange && (
                <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <input
                        type="range"
                        min="0"
                        max={maxValue}
                        step="0.5"
                        value={value || 0}
                        onChange={(e) => onChange(parseFloat(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-full appearance-none cursor-pointer
                            [&::-webkit-slider-thumb]:appearance-none
                            [&::-webkit-slider-thumb]:w-3.5
                            [&::-webkit-slider-thumb]:h-3.5
                            [&::-webkit-slider-thumb]:bg-[var(--fm-pink)]
                            [&::-webkit-slider-thumb]:rounded-full
                            [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(233,30,99,0.5)]
                            [&::-webkit-slider-thumb]:border-2
                            [&::-webkit-slider-thumb]:border-[var(--fm-bg-primary)]
                            [&::-webkit-slider-thumb]:transition-transform
                            [&::-webkit-slider-thumb]:hover:scale-125"
                    />
                </div>
            )}
        </div>
    );
};
