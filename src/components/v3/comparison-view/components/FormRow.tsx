/**
 * FormRow - 3-year form guide row with weighted quality indicators
 *
 * Displays season stats with league tier badges and level gap comparisons.
 */

import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { SeasonStat } from '../../types';
import { getTierLabel, calculateSeasonImpact } from '../../SeasonRow';
import { getLeagueMultiplier } from '../../scoringEngine';

interface FormRowProps {
    stat: SeasonStat;
    comparisonStat?: SeasonStat;
    position: string;
}

export const FormRow: React.FC<FormRowProps> = ({ stat, comparisonStat, position }) => {
    const isGK = position.includes('GK');
    const rating = calculateSeasonImpact(stat, isGK);
    const multiplier = getLeagueMultiplier(stat.league);
    const label = getTierLabel(stat.league);

    // Quality Color Logic
    let barColor = 'bg-slate-600';
    let badgeStyle = 'border-slate-700 bg-slate-800 text-slate-500';

    if (label === 'ELITE') {
        barColor = 'bg-gradient-to-r from-purple-500 to-amber-500';
        badgeStyle = 'border-purple-500/30 bg-purple-500/10 text-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.2)]';
    } else if (label === 'HIGH') {
        barColor = 'bg-indigo-500';
        badgeStyle = 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400';
    } else if (label === 'MID') {
        barColor = 'bg-blue-500';
        badgeStyle = 'border-blue-500/30 bg-blue-500/10 text-blue-400';
    }

    // Level Gap Logic
    let gapElement = null;
    if (comparisonStat) {
        const compMult = getLeagueMultiplier(comparisonStat.league);
        const diff = multiplier - compMult;

        if (Math.abs(diff) >= 0.5) {
            const isHigher = diff > 0;
            gapElement = (
                <div className={`ml-auto flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider ${isHigher ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {isHigher ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                    {isHigher ? 'Higher Level' : 'Lower Level'}
                    <span className="opacity-50">({diff > 0 ? '+' : ''}{diff.toFixed(1)}x)</span>
                </div>
            );
        } else if (Math.abs(diff) < 0.2) {
            gapElement = (
                <div className="ml-auto text-[9px] font-bold text-slate-600 flex items-center gap-1">
                    <Minus size={10} /> Same Level
                </div>
            );
        }
    }

    return (
        <div className="flex items-center gap-2 py-2 group">
            <div className="w-10 text-[10px] font-mono text-slate-500 group-hover:text-white transition-colors">{stat.season}</div>

            <div
                className={`px-1.5 py-0.5 rounded-[3px] text-[8px] font-bold w-12 text-center truncate border ${badgeStyle} cursor-help transition-all group-hover:scale-105`}
                title={`${stat.league} (Multiplier: ${multiplier}x)`}
            >
                {label}
            </div>

            <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden mx-1 relative">
                <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, (stat.minutes / 2000) * 100)}%` }}></div>
            </div>

            {gapElement && (
                <div className="w-28 flex justify-end">
                    {gapElement}
                </div>
            )}

            <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold bg-slate-800 text-slate-400 group-hover:text-white transition-colors">
                {rating}
            </div>
        </div>
    );
};

// TrendArrow - Compact trend indicator
interface TrendArrowProps {
    trend: 'up' | 'down' | 'flat';
}

export const TrendArrow: React.FC<TrendArrowProps> = ({ trend }) => {
    if (trend === 'up') {
        return (
            <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
                <ArrowUpRight size={12}/> Trending Up
            </div>
        );
    }
    if (trend === 'down') {
        return (
            <div className="flex items-center gap-1 text-red-400 text-[10px] font-bold bg-red-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
                <ArrowDownRight size={12}/> Cooling Off
            </div>
        );
    }
    return (
        <div className="flex items-center gap-1 text-slate-400 text-[10px] font-bold bg-slate-800 px-2 py-0.5 rounded-full uppercase tracking-wider">
            <Minus size={12}/> Consistent
        </div>
    );
};
