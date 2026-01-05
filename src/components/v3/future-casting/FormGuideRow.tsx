/**
 * FormGuideRow - Season form guide display row
 *
 * Shows season year, league tier, minutes bar, and impact rating.
 */

import React from 'react';
import { SeasonStat } from '../types';
import { calculateSeasonImpact, getTierLabel } from '../SeasonRow';
import { getLeagueMultiplier } from '../scoringEngine';

interface FormGuideRowProps {
    stat: SeasonStat;
    position: string;
    isAlumni?: boolean;
}

const TIER_STYLES: Record<string, string> = {
    'ELITE': 'bg-[var(--fm-pink-dim)] border-[var(--fm-pink)]/30 text-[var(--fm-pink)]',
    'HIGH': 'bg-[var(--fm-cyan)]/15 border-[var(--fm-cyan)]/30 text-[var(--fm-cyan)]',
    'MID': 'bg-[var(--fm-yellow)]/15 border-[var(--fm-yellow)]/30 text-[var(--fm-yellow)]',
    'LOW': 'bg-[var(--fm-bg-tertiary)] border-[var(--fm-border)] text-slate-400',
};

export const FormGuideRow: React.FC<FormGuideRowProps> = ({ stat, position, isAlumni = false }) => {
    const isGK = position.includes('GK');
    const rating = calculateSeasonImpact(stat, isGK);
    const label = getTierLabel(stat.league);

    return (
        <div className="flex items-center gap-2 py-1.5 group">
            <span className="w-10 text-[10px] font-mono text-slate-500 group-hover:text-white transition-colors">
                {stat.season}
            </span>
            <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border ${TIER_STYLES[label] || TIER_STYLES.LOW}`}>
                {label}
            </span>
            <div className="flex-1 h-1 bg-[var(--fm-bg-primary)] rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all duration-300 ${
                        isAlumni ? 'bg-amber-500' : 'bg-[var(--fm-cyan)]'
                    }`}
                    style={{ width: `${Math.min(100, (stat.minutes / 2500) * 100)}%` }}
                />
            </div>
            <div className="w-5 h-5 rounded bg-[var(--fm-bg-tertiary)] flex items-center justify-center">
                <span className="text-[9px] font-bold text-white">{rating}</span>
            </div>
        </div>
    );
};
