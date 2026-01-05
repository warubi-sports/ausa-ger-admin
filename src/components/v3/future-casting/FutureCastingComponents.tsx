/**
 * FutureCastingComponents - Shared UI components for Future-Casting Engine
 *
 * AthleteAvatar: Premium avatar with initials and alumni badge
 * MatchScoreRing: SVG circular progress ring for match score
 * TrendBadge: Trend indicator badge (up/down/flat)
 */

import React from 'react';
import { Crown, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { Athlete } from '../types';

// === ATHLETE AVATAR ===
interface AthleteAvatarProps {
    athlete: Athlete;
    isAlumni?: boolean;
}

export const AthleteAvatar: React.FC<AthleteAvatarProps> = ({ athlete, isAlumni = false }) => {
    const initials = `${athlete.firstName[0]}${athlete.lastName[0]}`.toUpperCase();

    return (
        <div className="relative">
            <div className={`
                w-14 h-14 rounded-lg flex items-center justify-center text-lg font-black border
                ${isAlumni
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-[var(--fm-cyan)]/20 text-[var(--fm-cyan)] border-[var(--fm-cyan)]/30'
                }
            `}>
                {initials}
            </div>
            {isAlumni && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--fm-pink)] rounded-full flex items-center justify-center border border-[var(--fm-bg-primary)]">
                    <Crown size={8} className="text-white" fill="currentColor" />
                </div>
            )}
        </div>
    );
};

// === MATCH SCORE RING ===
interface MatchScoreRingProps {
    score: number;
}

export const MatchScoreRing: React.FC<MatchScoreRingProps> = ({ score }) => {
    const circumference = 2 * Math.PI * 38;
    const strokeDashoffset = circumference - (score / 100) * circumference;
    const getColor = () => {
        if (score >= 90) return '#e91e63'; // FM pink
        if (score >= 75) return '#00d4ff'; // FM cyan
        if (score >= 60) return '#ffca28'; // FM yellow
        return '#64748b';
    };

    return (
        <div className="relative w-20 h-20 flex items-center justify-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                <circle
                    cx="50" cy="50" r="38"
                    fill="none"
                    stroke="rgba(100, 116, 139, 0.15)"
                    strokeWidth="4"
                />
                <circle
                    cx="50" cy="50" r="38"
                    fill="none"
                    stroke={getColor()}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700 ease-out"
                />
            </svg>
            <div className="text-center">
                <div className="text-xl font-black text-white tracking-tight">{score}%</div>
                <div className="text-[7px] font-bold text-slate-500 uppercase tracking-wider">Match</div>
            </div>
        </div>
    );
};

// === TREND BADGE ===
interface TrendBadgeProps {
    trend: 'up' | 'down' | 'flat';
}

export const TrendBadge: React.FC<TrendBadgeProps> = ({ trend }) => {
    const styles = {
        up: 'bg-[var(--fm-green)]/15 text-[var(--fm-green)] border-[var(--fm-green)]/30',
        down: 'bg-[var(--fm-red)]/15 text-[var(--fm-red)] border-[var(--fm-red)]/30',
        flat: 'bg-[var(--fm-bg-tertiary)] text-slate-400 border-[var(--fm-border)]',
    };
    const icons = {
        up: <ArrowUpRight size={9} />,
        down: <ArrowDownRight size={9} />,
        flat: <Minus size={9} />,
    };
    const labels = {
        up: 'Up',
        down: 'Down',
        flat: 'Flat',
    };

    return (
        <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border ${styles[trend]}`}>
            {icons[trend]} {labels[trend]}
        </div>
    );
};
