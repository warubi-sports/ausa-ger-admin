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
                w-16 h-16 rounded-xl flex items-center justify-center text-xl font-black
                ${isAlumni
                    ? 'bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-[0_0_20px_rgba(20,184,166,0.3)]'
                    : 'bg-gradient-to-br from-slate-700 to-slate-800 text-teal-400 border border-slate-600'
                }
            `}>
                {initials}
            </div>
            {isAlumni && (
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center shadow-lg border-2 border-slate-900">
                    <Crown size={10} className="text-slate-900" fill="currentColor" />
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

    return (
        <div className="relative w-24 h-24 flex items-center justify-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                <circle
                    cx="50" cy="50" r="38"
                    fill="none"
                    stroke="rgba(100, 116, 139, 0.2)"
                    strokeWidth="5"
                />
                <circle
                    cx="50" cy="50" r="38"
                    fill="none"
                    stroke="url(#scoreGradient)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-1000 ease-out"
                />
                <defs>
                    <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#14b8a6" />
                        <stop offset="100%" stopColor="#22d3ee" />
                    </linearGradient>
                </defs>
            </svg>
            <div className="text-center">
                <div className="text-2xl font-black text-white tracking-tight">{score}%</div>
                <div className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Match Score</div>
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
        up: 'bg-teal-500/20 text-teal-400 border-teal-500/30',
        down: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
        flat: 'bg-slate-700/50 text-slate-400 border-slate-600/30',
    };
    const icons = {
        up: <ArrowUpRight size={10} />,
        down: <ArrowDownRight size={10} />,
        flat: <Minus size={10} />,
    };
    const labels = {
        up: 'Trending Up',
        down: 'Cooling Off',
        flat: 'Consistent',
    };

    return (
        <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${styles[trend]}`}>
            {icons[trend]} {labels[trend]}
        </div>
    );
};
