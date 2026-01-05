/**
 * FutureCastingStats - Stat comparison components
 *
 * StatItem: Inline stat comparison with diff indicator
 * StatRow: Grid-based stat row for stats table
 */

import React from 'react';

// === STAT ITEM (Inline comparison) ===
interface StatItemProps {
    label: string;
    prospectVal: number | string;
    alumniVal: number | string;
    unit?: string;
    inverse?: boolean;
}

export const StatItem: React.FC<StatItemProps> = ({
    label,
    prospectVal,
    alumniVal,
    unit = '',
    inverse = false
}) => {
    const pNum = typeof prospectVal === 'number' ? prospectVal : parseFloat(prospectVal) || 0;
    const aNum = typeof alumniVal === 'number' ? alumniVal : parseFloat(alumniVal) || 0;
    const diff = pNum - aNum;
    const isBetter = inverse ? diff < 0 : diff > 0;
    const isEqual = Math.abs(diff) < 0.01;

    return (
        <div className="flex items-center justify-between py-1.5 border-b border-[var(--fm-border)]/50 last:border-0">
            <div className="flex items-center gap-1.5">
                {!isEqual && (
                    <span className={`text-[9px] font-bold px-1 py-0.5 rounded ${
                        isBetter ? 'bg-[var(--fm-green)]/20 text-[var(--fm-green)]' : 'bg-[var(--fm-red)]/20 text-[var(--fm-red)]'
                    }`}>
                        {diff > 0 ? '+' : ''}{diff.toFixed(unit === 's' ? 2 : 0)}
                    </span>
                )}
                <span className={`text-xs font-bold ${isBetter || isEqual ? 'text-white' : 'text-slate-500'}`}>
                    {prospectVal}{unit}
                </span>
            </div>
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">{label}</span>
            <span className="text-xs font-bold text-slate-500">{alumniVal}{unit}</span>
        </div>
    );
};

// === STAT ROW (Grid-based for stats table) ===
interface StatRowProps {
    label: string;
    left: number;
    right: number;
    inverse?: boolean;
    highlight?: boolean;
}

export const StatRow: React.FC<StatRowProps> = ({
    label,
    left,
    right,
    inverse = false,
    highlight = false
}) => {
    const diff = left - right;
    const isBetter = inverse ? diff < 0 : diff > 0;
    const isEqual = diff === 0;

    return (
        <div className={`grid grid-cols-3 py-1.5 border-b border-[var(--fm-border)]/50 last:border-0 items-center ${highlight ? 'bg-[var(--fm-bg-tertiary)]/50 -mx-3 px-3' : ''}`}>
            <div className="flex items-center justify-center gap-1">
                {!isEqual && (
                    <span className={`text-[8px] font-bold px-1 py-0.5 rounded ${
                        isBetter ? 'bg-[var(--fm-green)]/20 text-[var(--fm-green)]' : 'bg-[var(--fm-red)]/20 text-[var(--fm-red)]'
                    }`}>
                        {diff > 0 ? '+' : ''}{diff}
                    </span>
                )}
                <span className={`text-xs font-mono font-bold ${isBetter || isEqual ? 'text-white' : 'text-slate-500'}`}>{left}</span>
            </div>
            <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider text-center">{label}</span>
            <span className="text-xs font-mono font-bold text-slate-500 text-center">{right}</span>
        </div>
    );
};
