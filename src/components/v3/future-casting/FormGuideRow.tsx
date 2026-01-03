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
    'ELITE': 'bg-gradient-to-r from-purple-500/20 to-amber-500/20 border-purple-500/30 text-purple-300',
    'HIGH': 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300',
    'MID': 'bg-blue-500/20 border-blue-500/30 text-blue-300',
    'LOW': 'bg-slate-700/50 border-slate-600/30 text-slate-400',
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
            <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all duration-500 ${
                        isAlumni ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-teal-500 to-cyan-400'
                    }`}
                    style={{ width: `${Math.min(100, (stat.minutes / 2500) * 100)}%` }}
                />
            </div>
            <div className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center">
                <span className="text-[10px] font-bold text-white">{rating}</span>
            </div>
        </div>
    );
};
