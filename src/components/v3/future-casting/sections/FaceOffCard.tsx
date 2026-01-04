/**
 * FaceOffCard - Football Manager Style Comparison
 *
 * Rich dark blues, data-dense stats, progress bars,
 * and that addictive sports management game aesthetic.
 */

import React from 'react';
import { Athlete } from '../../types';
import { Trophy, Target, Zap, GraduationCap, Ruler, Weight, Timer } from 'lucide-react';

interface FaceOffCardProps {
    leftAthlete: Athlete;
    rightAthlete: Athlete;
    similarityScore: number;
}

/* ============================================
   Player Card - FM Style
   ============================================ */
const PlayerCard: React.FC<{
    athlete: Athlete;
    type: 'prospect' | 'match';
}> = ({ athlete, type }) => {
    const initials = `${athlete.firstName?.[0] || ''}${athlete.lastName?.[0] || ''}`.toUpperCase();
    const isProspect = type === 'prospect';

    return (
        <div className={`
            relative flex items-center gap-4 p-4 rounded-xl
            ${isProspect
                ? 'bg-gradient-to-r from-cyan-900/30 to-cyan-900/10 border border-cyan-500/20'
                : 'bg-gradient-to-r from-amber-900/30 to-amber-900/10 border border-amber-500/20'
            }
        `}>
            {/* Avatar */}
            <div className="relative">
                <div className={`
                    w-16 h-16 rounded-lg flex items-center justify-center text-xl font-black
                    shadow-lg
                    ${isProspect
                        ? 'bg-gradient-to-br from-cyan-500 to-teal-600 text-white shadow-cyan-500/30'
                        : 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-500/30'
                    }
                `}>
                    {initials}
                </div>
                {/* Type badge */}
                <div className={`
                    absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase
                    ${isProspect
                        ? 'bg-cyan-500 text-cyan-950'
                        : 'bg-amber-500 text-amber-950'
                    }
                `}>
                    {isProspect ? 'YOU' : 'MATCH'}
                </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <h3 className="text-lg font-black text-white leading-tight truncate">
                    {athlete.firstName} {athlete.lastName}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                    <span className={`
                        px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide
                        ${isProspect
                            ? 'bg-cyan-500/20 text-cyan-400'
                            : 'bg-amber-500/20 text-amber-400'
                        }
                    `}>
                        {athlete.position?.primary || 'TBD'}
                    </span>
                    <span className="text-xs text-slate-400">
                        {isProspect ? `${athlete.cohort} Cycle` : athlete.commitment?.university || 'Placed'}
                    </span>
                </div>
            </div>
        </div>
    );
};

/* ============================================
   Match Percentage - Central Badge
   ============================================ */
const MatchBadge: React.FC<{ score: number }> = ({ score }) => {
    const getColor = () => {
        if (score >= 90) return { bg: 'from-emerald-500 to-green-600', ring: 'ring-emerald-400', text: 'text-emerald-400' };
        if (score >= 75) return { bg: 'from-cyan-500 to-teal-600', ring: 'ring-cyan-400', text: 'text-cyan-400' };
        if (score >= 60) return { bg: 'from-amber-500 to-orange-600', ring: 'ring-amber-400', text: 'text-amber-400' };
        return { bg: 'from-slate-500 to-slate-600', ring: 'ring-slate-400', text: 'text-slate-400' };
    };
    const colors = getColor();

    return (
        <div className="relative flex flex-col items-center">
            {/* Glow */}
            <div className={`absolute inset-0 bg-gradient-to-r ${colors.bg} blur-2xl opacity-30`} />

            {/* Main badge */}
            <div className={`
                relative w-20 h-20 rounded-2xl
                bg-gradient-to-br ${colors.bg}
                flex flex-col items-center justify-center
                shadow-2xl ring-2 ${colors.ring} ring-opacity-50
            `}>
                <span className="text-3xl font-black text-white">{score}%</span>
                <span className="text-[8px] font-bold text-white/70 uppercase tracking-widest">Match</span>
            </div>
        </div>
    );
};

/* ============================================
   Stat Bar - FM Attribute Style
   ============================================ */
const StatBar: React.FC<{
    icon: React.ReactNode;
    label: string;
    leftValue: number | null | undefined;
    rightValue: number | null | undefined;
    unit?: string;
    max?: number;
    inverse?: boolean;
}> = ({ icon, label, leftValue, rightValue, unit = '', max = 100, inverse = false }) => {
    const left = leftValue ?? 0;
    const right = rightValue ?? 0;
    const leftPercent = Math.min((left / max) * 100, 100);
    const rightPercent = Math.min((right / max) * 100, 100);

    const leftBetter = inverse ? left < right : left > right;
    const rightBetter = inverse ? left > right : left < right;
    const equal = left === right;

    return (
        <div className="group py-2.5 px-3 rounded-lg hover:bg-white/[0.02] transition-colors">
            <div className="flex items-center gap-3">
                {/* Left value */}
                <div className="w-16 flex items-center gap-1">
                    <span className={`
                        text-sm font-bold tabular-nums
                        ${leftBetter ? 'text-emerald-400' : equal ? 'text-white' : 'text-slate-400'}
                    `}>
                        {leftValue ?? '—'}{unit}
                    </span>
                    {leftBetter && (
                        <span className="text-[8px] text-emerald-400">▲</span>
                    )}
                </div>

                {/* Center - Icon + Label + Bars */}
                <div className="flex-1 flex flex-col gap-1">
                    {/* Label row */}
                    <div className="flex items-center justify-center gap-1.5">
                        <span className="text-slate-600">{icon}</span>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                            {label}
                        </span>
                    </div>

                    {/* Progress bars */}
                    <div className="flex items-center gap-1">
                        {/* Left bar (reversed) */}
                        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden flex justify-end">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                    leftBetter ? 'bg-gradient-to-l from-emerald-500 to-emerald-400' : 'bg-gradient-to-l from-cyan-500 to-cyan-400'
                                }`}
                                style={{ width: `${leftPercent}%` }}
                            />
                        </div>

                        {/* Divider */}
                        <div className="w-px h-3 bg-slate-700" />

                        {/* Right bar */}
                        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                    rightBetter ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : 'bg-gradient-to-r from-amber-500 to-amber-400'
                                }`}
                                style={{ width: `${rightPercent}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Right value */}
                <div className="w-16 flex items-center justify-end gap-1">
                    {rightBetter && (
                        <span className="text-[8px] text-emerald-400">▲</span>
                    )}
                    <span className={`
                        text-sm font-bold tabular-nums
                        ${rightBetter ? 'text-emerald-400' : equal ? 'text-white' : 'text-slate-400'}
                    `}>
                        {rightValue ?? '—'}{unit}
                    </span>
                </div>
            </div>
        </div>
    );
};

/* ============================================
   Position Badge Row
   ============================================ */
const PositionRow: React.FC<{
    leftPos: string;
    rightPos: string;
}> = ({ leftPos, rightPos }) => {
    const match = leftPos === rightPos;

    return (
        <div className="py-2.5 px-3 rounded-lg bg-slate-800/30">
            <div className="flex items-center gap-3">
                <div className="w-16">
                    <span className="px-2 py-1 rounded text-xs font-bold bg-cyan-500/20 text-cyan-400">
                        {leftPos || '—'}
                    </span>
                </div>

                <div className="flex-1 flex items-center justify-center gap-1.5">
                    <Target size={12} className="text-slate-600" />
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                        Position
                    </span>
                    {match && (
                        <span className="ml-1 px-1 py-0.5 rounded text-[8px] font-bold bg-emerald-500/20 text-emerald-400">
                            MATCH
                        </span>
                    )}
                </div>

                <div className="w-16 flex justify-end">
                    <span className="px-2 py-1 rounded text-xs font-bold bg-amber-500/20 text-amber-400">
                        {rightPos || '—'}
                    </span>
                </div>
            </div>
        </div>
    );
};

/* ============================================
   Main Component
   ============================================ */
export const FaceOffCard: React.FC<FaceOffCardProps> = ({
    leftAthlete,
    rightAthlete,
    similarityScore
}) => {
    return (
        <div className="relative overflow-hidden rounded-2xl bg-[#0c1929] border border-[#1a3a5c]">
            {/* Background texture */}
            <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                    backgroundImage: `radial-gradient(circle at 2px 2px, #3b82f6 1px, transparent 0)`,
                    backgroundSize: '24px 24px',
                }}
            />

            {/* Top accent line */}
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-500 via-blue-500 to-amber-500" />

            {/* Content */}
            <div className="relative">
                {/* Header */}
                <div className="px-6 py-4 border-b border-[#1a3a5c]/60 bg-gradient-to-b from-[#122236] to-transparent">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Zap className="text-cyan-400" size={18} />
                            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                                Player Comparison
                            </h2>
                        </div>
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800/50">
                            <Trophy size={12} className="text-amber-400" />
                            <span className="text-[10px] font-bold text-slate-400">
                                FUTURE-CASTING ENGINE
                            </span>
                        </div>
                    </div>
                </div>

                {/* Players Row */}
                <div className="px-6 py-5">
                    <div className="flex items-center gap-6">
                        {/* Left Player */}
                        <div className="flex-1">
                            <PlayerCard athlete={leftAthlete} type="prospect" />
                        </div>

                        {/* Match Score */}
                        <MatchBadge score={similarityScore} />

                        {/* Right Player */}
                        <div className="flex-1">
                            <PlayerCard athlete={rightAthlete} type="match" />
                        </div>
                    </div>
                </div>

                {/* Stats Section */}
                <div className="px-6 pb-5">
                    <div className="rounded-xl bg-[#0a1420] border border-[#1a3a5c]/40 overflow-hidden">
                        {/* Section header */}
                        <div className="px-4 py-2 bg-[#122236]/50 border-b border-[#1a3a5c]/40">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                Attribute Comparison
                            </span>
                        </div>

                        {/* Stats */}
                        <div className="p-2 space-y-0.5">
                            <StatBar
                                icon={<Ruler size={12} />}
                                label="Height"
                                leftValue={leftAthlete.heightCm}
                                rightValue={rightAthlete.heightCm}
                                unit="cm"
                                max={210}
                            />
                            <StatBar
                                icon={<Weight size={12} />}
                                label="Weight"
                                leftValue={leftAthlete.weightKg}
                                rightValue={rightAthlete.weightKg}
                                unit="kg"
                                max={100}
                            />
                            <StatBar
                                icon={<GraduationCap size={12} />}
                                label="GPA"
                                leftValue={leftAthlete.academic?.gpa ? parseFloat(leftAthlete.academic.gpa.toFixed(1)) : null}
                                rightValue={rightAthlete.academic?.gpa ? parseFloat(rightAthlete.academic.gpa.toFixed(1)) : null}
                                max={4}
                            />
                            {(leftAthlete.sprint30m || rightAthlete.sprint30m) && (
                                <StatBar
                                    icon={<Timer size={12} />}
                                    label="30m Sprint"
                                    leftValue={leftAthlete.sprint30m}
                                    rightValue={rightAthlete.sprint30m}
                                    unit="s"
                                    max={6}
                                    inverse
                                />
                            )}
                            <PositionRow
                                leftPos={leftAthlete.position?.primary || ''}
                                rightPos={rightAthlete.position?.primary || ''}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
