/**
 * FaceOffCard - Side-by-side athlete comparison display
 *
 * Clean horizontal layout with stats as the focus.
 */

import React from 'react';
import { Athlete } from '../../types';
import { Crown } from 'lucide-react';

interface FaceOffCardProps {
    leftAthlete: Athlete;
    rightAthlete: Athlete;
    similarityScore: number;
}

// Compact avatar
const Avatar: React.FC<{ athlete: Athlete; isAlumni?: boolean }> = ({ athlete, isAlumni }) => {
    const initials = `${athlete.firstName?.[0] || ''}${athlete.lastName?.[0] || ''}`.toUpperCase();
    return (
        <div className="relative">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-base font-black
                ${isAlumni
                    ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white'
                    : 'bg-gradient-to-br from-teal-500 to-cyan-600 text-white'
                }`}>
                {initials}
            </div>
            {isAlumni && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center border-2 border-slate-900">
                    <Crown size={8} className="text-slate-900" fill="currentColor" />
                </div>
            )}
        </div>
    );
};

// Match score badge
const MatchBadge: React.FC<{ score: number }> = ({ score }) => {
    const color = score >= 80 ? 'from-emerald-500 to-teal-500'
                : score >= 60 ? 'from-amber-500 to-orange-500'
                : 'from-slate-500 to-slate-600';
    return (
        <div className={`px-4 py-2 rounded-xl bg-gradient-to-r ${color} flex flex-col items-center`}>
            <span className="text-2xl font-black text-white">{score}%</span>
            <span className="text-[8px] font-bold text-white/80 uppercase tracking-wider">Match</span>
        </div>
    );
};

// Stat comparison row
const StatRow: React.FC<{
    label: string;
    left: string | number | null | undefined;
    right: string | number | null | undefined;
    unit?: string;
    inverse?: boolean;
}> = ({ label, left, right, unit = '', inverse = false }) => {
    const leftVal = left ?? '—';
    const rightVal = right ?? '—';
    const leftNum = parseFloat(String(left));
    const rightNum = parseFloat(String(right));
    const hasBoth = !isNaN(leftNum) && !isNaN(rightNum);
    const diff = hasBoth ? leftNum - rightNum : null;
    const leftBetter = diff !== null && (inverse ? diff < 0 : diff > 0);
    const rightBetter = diff !== null && (inverse ? diff > 0 : diff < 0);

    return (
        <div className="flex items-center py-2 border-b border-slate-800/50 last:border-0">
            <div className="w-24 flex items-center gap-1.5">
                <span className={`text-sm font-bold tabular-nums ${leftBetter ? 'text-emerald-400' : 'text-white'}`}>
                    {leftVal}{unit && <span className="text-slate-500 text-xs ml-0.5">{unit}</span>}
                </span>
                {leftBetter && diff !== null && (
                    <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/15 px-1 rounded">
                        +{Math.abs(diff).toFixed(diff % 1 === 0 ? 0 : 1)}
                    </span>
                )}
            </div>
            <span className="flex-1 text-center text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
            <div className="w-24 flex items-center justify-end gap-1.5">
                {rightBetter && diff !== null && (
                    <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/15 px-1 rounded">
                        +{Math.abs(diff).toFixed(diff % 1 === 0 ? 0 : 1)}
                    </span>
                )}
                <span className={`text-sm font-bold tabular-nums ${rightBetter ? 'text-emerald-400' : 'text-white'}`}>
                    {rightVal}{unit && <span className="text-slate-500 text-xs ml-0.5">{unit}</span>}
                </span>
            </div>
        </div>
    );
};

export const FaceOffCard: React.FC<FaceOffCardProps> = ({
    leftAthlete,
    rightAthlete,
    similarityScore
}) => (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
        {/* Header: Athletes + Match Score */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800/60">
            {/* Left Athlete */}
            <div className="flex items-center gap-3">
                <Avatar athlete={leftAthlete} />
                <div>
                    <h3 className="text-base font-black text-white leading-tight">
                        {leftAthlete.firstName} <span className="text-slate-500">{leftAthlete.lastName}</span>
                    </h3>
                    <p className="text-[10px] font-bold text-teal-400 uppercase tracking-widest">{leftAthlete.cohort} Prospect</p>
                </div>
            </div>

            {/* Match Score */}
            <MatchBadge score={similarityScore} />

            {/* Right Athlete */}
            <div className="flex items-center gap-3">
                <div className="text-right">
                    <h3 className="text-base font-black text-white leading-tight">
                        {rightAthlete.firstName} <span className="text-slate-500">{rightAthlete.lastName}</span>
                    </h3>
                    <p className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">
                        {rightAthlete.commitment?.university || 'Placed'}
                    </p>
                </div>
                <Avatar athlete={rightAthlete} isAlumni />
            </div>
        </div>

        {/* Stats Comparison */}
        <div className="px-4 py-2 max-w-sm mx-auto">
            <StatRow label="Height" left={leftAthlete.heightCm} right={rightAthlete.heightCm} unit="cm" />
            <StatRow label="Weight" left={leftAthlete.weightKg} right={rightAthlete.weightKg} unit="kg" />
            <StatRow label="GPA" left={leftAthlete.academic?.gpa?.toFixed(1)} right={rightAthlete.academic?.gpa?.toFixed(1)} />
            {(leftAthlete.sprint30m || rightAthlete.sprint30m) && (
                <StatRow label="30m Sprint" left={leftAthlete.sprint30m} right={rightAthlete.sprint30m} unit="s" inverse />
            )}
            {(leftAthlete.position?.primary || rightAthlete.position?.primary) && (
                <div className="flex items-center py-2">
                    <span className="w-24 text-sm font-bold text-teal-400">{leftAthlete.position?.primary || '—'}</span>
                    <span className="flex-1 text-center text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Position</span>
                    <span className="w-24 text-right text-sm font-bold text-amber-400">{rightAthlete.position?.primary || '—'}</span>
                </div>
            )}
        </div>
    </div>
);
