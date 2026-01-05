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
            relative flex items-center gap-4 p-4 rounded-lg
            bg-[var(--fm-bg-tertiary)] border
            ${isProspect
                ? 'border-[var(--fm-cyan)]/30'
                : 'border-amber-500/30'
            }
        `}>
            {/* Avatar */}
            <div className="relative">
                <div className={`
                    w-14 h-14 rounded-lg flex items-center justify-center text-lg font-black
                    ${isProspect
                        ? 'bg-[var(--fm-cyan)]/20 text-[var(--fm-cyan)] border border-[var(--fm-cyan)]/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }
                `}>
                    {initials}
                </div>
                {/* Type badge */}
                <div className={`
                    absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase
                    ${isProspect
                        ? 'bg-[var(--fm-cyan)] text-slate-900'
                        : 'bg-amber-500 text-slate-900'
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
                        px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wide
                        ${isProspect
                            ? 'bg-[var(--fm-cyan)]/20 text-[var(--fm-cyan)]'
                            : 'bg-amber-500/20 text-amber-400'
                        }
                    `}>
                        {athlete.position?.primary || 'TBD'}
                    </span>
                    <span className="text-[10px] text-slate-500">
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
        if (score >= 90) return 'text-[var(--fm-pink)] border-[var(--fm-pink)]/50 bg-[var(--fm-pink-dim)]';
        if (score >= 75) return 'text-[var(--fm-cyan)] border-[var(--fm-cyan)]/50 bg-[var(--fm-cyan)]/10';
        if (score >= 60) return 'text-[var(--fm-yellow)] border-[var(--fm-yellow)]/50 bg-[var(--fm-yellow)]/10';
        return 'text-slate-400 border-slate-600 bg-slate-800';
    };

    return (
        <div className={`
            relative w-20 h-20 rounded-xl
            bg-[var(--fm-bg-tertiary)] border-2
            flex flex-col items-center justify-center
            ${getColor()}
        `}>
            <span className="text-2xl font-black">{score}%</span>
            <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Match</span>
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
        <div className="group py-2 px-3 rounded hover:bg-[var(--fm-bg-tertiary)] transition-colors">
            <div className="flex items-center gap-3">
                {/* Left value */}
                <div className="w-16 flex items-center gap-1">
                    <span className={`
                        text-sm font-bold tabular-nums
                        ${leftBetter ? 'text-[var(--fm-green)]' : equal ? 'text-white' : 'text-slate-500'}
                    `}>
                        {leftValue ?? '—'}{unit}
                    </span>
                    {leftBetter && (
                        <span className="text-[8px] text-[var(--fm-green)]">▲</span>
                    )}
                </div>

                {/* Center - Icon + Label + Bars */}
                <div className="flex-1 flex flex-col gap-1">
                    {/* Label row */}
                    <div className="flex items-center justify-center gap-1.5">
                        <span className="text-slate-600">{icon}</span>
                        <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider">
                            {label}
                        </span>
                    </div>

                    {/* Progress bars */}
                    <div className="flex items-center gap-1">
                        {/* Left bar (reversed) */}
                        <div className="flex-1 h-1 bg-[var(--fm-bg-primary)] rounded-full overflow-hidden flex justify-end">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                    leftBetter ? 'bg-[var(--fm-green)]' : 'bg-[var(--fm-cyan)]'
                                }`}
                                style={{ width: `${leftPercent}%` }}
                            />
                        </div>

                        {/* Divider */}
                        <div className="w-px h-2.5 bg-[var(--fm-border)]" />

                        {/* Right bar */}
                        <div className="flex-1 h-1 bg-[var(--fm-bg-primary)] rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                    rightBetter ? 'bg-[var(--fm-green)]' : 'bg-amber-500'
                                }`}
                                style={{ width: `${rightPercent}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Right value */}
                <div className="w-16 flex items-center justify-end gap-1">
                    {rightBetter && (
                        <span className="text-[8px] text-[var(--fm-green)]">▲</span>
                    )}
                    <span className={`
                        text-sm font-bold tabular-nums
                        ${rightBetter ? 'text-[var(--fm-green)]' : equal ? 'text-white' : 'text-slate-500'}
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
        <div className="py-2 px-3 rounded bg-[var(--fm-bg-primary)]/50">
            <div className="flex items-center gap-3">
                <div className="w-16">
                    <span className="px-3 py-1.5 rounded text-[10px] font-bold bg-[var(--fm-cyan)]/20 text-[var(--fm-cyan)]">
                        {leftPos || '—'}
                    </span>
                </div>

                <div className="flex-1 flex items-center justify-center gap-1.5">
                    <Target size={11} className="text-slate-600" />
                    <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider">
                        Position
                    </span>
                    {match && (
                        <span className="ml-1 px-1.5 py-0.5 rounded text-[8px] font-bold bg-[var(--fm-green)]/20 text-[var(--fm-green)]">
                            MATCH
                        </span>
                    )}
                </div>

                <div className="w-16 flex justify-end">
                    <span className="px-3 py-1.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400">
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
        <div className="relative overflow-hidden rounded-lg bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)]">
            {/* Content */}
            <div className="relative">
                {/* Header */}
                <div className="px-5 py-3 border-b border-[var(--fm-border)] bg-[var(--fm-bg-tertiary)]">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Zap className="text-[var(--fm-pink)]" size={16} />
                            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                                Player Comparison
                            </h2>
                        </div>
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--fm-bg-primary)]">
                            <Trophy size={11} className="text-[var(--fm-pink)]" />
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                                Future-Casting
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
                <div className="px-5 pb-4">
                    <div className="rounded-lg bg-[var(--fm-bg-primary)] border border-[var(--fm-border)] overflow-hidden">
                        {/* Section header */}
                        <div className="px-3 py-2 bg-[var(--fm-bg-tertiary)] border-b border-[var(--fm-border)]">
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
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
