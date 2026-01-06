/**
 * FullSeasonHistoryPanel - FM-Style Season History Comparison
 *
 * Premium redesign with larger typography, better spacing,
 * and cleaner visual hierarchy.
 */

import React, { useState } from 'react';
import { History, ChevronDown, Shield, GraduationCap, Calendar, Users, Target, Award } from 'lucide-react';
import { Athlete, SeasonStat } from './types';
import { calculateSeasonImpact, getTierLabel, getCategoryInfo } from './SeasonRow';

interface FullSeasonHistoryPanelProps {
    leftAthlete: Athlete;
    rightAthlete: Athlete;
    histories: {
        left: SeasonStat[];
        right: SeasonStat[];
        leftCollege: SeasonStat[];
        rightCollege: SeasonStat[];
    };
}

/* ============================================
   Stat Cell - Clean number display
   ============================================ */
const StatCell: React.FC<{
    value: number | string;
    highlight?: boolean;
    muted?: boolean;
}> = ({ value, highlight = false, muted = false }) => (
    <div className={`
        text-sm font-bold font-mono tabular-nums
        ${highlight ? 'text-[var(--fm-green)]' : muted ? 'text-slate-600' : 'text-white'}
    `}>
        {value}
    </div>
);

/* ============================================
   Season Card - Individual season entry
   ============================================ */
const SeasonCard: React.FC<{
    stat: SeasonStat;
    position: string;
    isCollege?: boolean;
}> = ({ stat, position, isCollege = false }) => {
    const isGK = ['GK', 'Goalkeeper'].some(p => position.includes(p));
    const impactScore = calculateSeasonImpact(stat, isGK);
    const tierLabel = getTierLabel(stat.league);

    // Impact color
    const getImpactStyle = () => {
        if (impactScore >= 8.0) return 'bg-[var(--fm-green)] text-slate-900';
        if (impactScore >= 6.0) return 'bg-[var(--fm-cyan)] text-slate-900';
        return 'bg-slate-700 text-slate-300';
    };

    // Tier badge style
    const getTierStyle = () => {
        if (tierLabel === 'ELITE') return 'text-purple-400 bg-purple-500/20 border-purple-500/30';
        if (tierLabel === 'HIGH') return 'text-indigo-400 bg-indigo-500/20 border-indigo-500/30';
        if (tierLabel === 'MID') return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
        return 'text-slate-500 bg-slate-800/50 border-slate-700';
    };

    const goals = isGK ? (stat.cleanSheets || 0) : stat.goals;
    const assists = isGK ? (stat.goalsConceded || 0) : stat.assists;

    return (
        <div className="group bg-[var(--fm-bg-tertiary)]/30 hover:bg-[var(--fm-bg-tertiary)]/60 rounded-lg p-4 transition-all border border-transparent hover:border-[var(--fm-border)]">
            {/* Top Row: Season + Club */}
            <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Club Icon */}
                    <div className={`
                        w-10 h-10 rounded-lg flex items-center justify-center shrink-0
                        ${isCollege
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-[var(--fm-bg-secondary)] text-slate-400 border border-[var(--fm-border)]'
                        }
                    `}>
                        {isCollege ? <GraduationCap size={18} /> : <Shield size={18} />}
                    </div>

                    {/* Club & League Info */}
                    <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-white truncate" title={stat.team}>
                            {stat.team}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-slate-400 truncate" title={stat.league}>
                                {stat.league}
                            </span>
                            {tierLabel !== 'LOCAL' && (
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${getTierStyle()}`}>
                                    {tierLabel}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Season Badge */}
                <div className="shrink-0 text-right">
                    <div className="text-sm font-black font-mono text-white">{stat.season}</div>
                    <div className={`
                        text-[9px] font-bold px-2 py-0.5 rounded mt-1 inline-block
                        ${isCollege ? 'bg-amber-500 text-slate-900' : 'bg-[var(--fm-bg-secondary)] text-slate-400 border border-[var(--fm-border)]'}
                    `}>
                        {isCollege ? 'COLLEGE' : 'PRE-COL'}
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-5 gap-2 pt-3 border-t border-[var(--fm-border)]/50">
                {/* Minutes */}
                <div className="text-center">
                    <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wide mb-1">Min</div>
                    <StatCell value={stat.minutes.toLocaleString()} />
                </div>

                {/* Appearances */}
                <div className="text-center">
                    <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wide mb-1">Apps</div>
                    <StatCell value={stat.games} />
                </div>

                {/* Goals/Clean Sheets */}
                <div className="text-center">
                    <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wide mb-1">
                        {isGK ? 'CS' : 'Goals'}
                    </div>
                    <StatCell value={goals} highlight={goals > 0} muted={goals === 0} />
                </div>

                {/* Assists/Goals Against */}
                <div className="text-center">
                    <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wide mb-1">
                        {isGK ? 'GA' : 'Assists'}
                    </div>
                    <StatCell value={assists} highlight={!isGK && assists > 0} muted={assists === 0} />
                </div>

                {/* Impact Rating */}
                <div className="text-center">
                    <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wide mb-1">Rating</div>
                    <div className={`
                        inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-black
                        ${getImpactStyle()}
                    `}>
                        {impactScore.toFixed(1)}
                    </div>
                </div>
            </div>
        </div>
    );
};

/* ============================================
   Athlete History Column
   ============================================ */
const AthleteHistoryColumn: React.FC<{
    athlete: Athlete;
    seasons: SeasonStat[];
    collegeSeasons: SeasonStat[];
    type: 'prospect' | 'match';
}> = ({ athlete, seasons, collegeSeasons, type }) => {
    const isProspect = type === 'prospect';
    const hasData = seasons.length > 0 || collegeSeasons.length > 0;
    const totalSeasons = seasons.length + collegeSeasons.length;

    return (
        <div className="flex-1 min-w-0">
            {/* Athlete Header - Premium Card Style */}
            <div className={`
                relative overflow-hidden rounded-t-xl border-2
                ${isProspect
                    ? 'bg-gradient-to-br from-[var(--fm-cyan)]/15 via-[var(--fm-bg-secondary)] to-[var(--fm-bg-secondary)] border-[var(--fm-cyan)]/30'
                    : 'bg-gradient-to-br from-amber-500/15 via-[var(--fm-bg-secondary)] to-[var(--fm-bg-secondary)] border-amber-500/30'
                }
            `}>
                {/* Accent stripe at top */}
                <div className={`absolute top-0 left-0 right-0 h-1 ${isProspect ? 'bg-[var(--fm-cyan)]' : 'bg-amber-500'}`} />

                <div className="flex items-center gap-4 p-5 pt-6">
                    {/* Avatar - Larger with glow effect */}
                    <div className={`
                        relative w-16 h-16 rounded-xl flex items-center justify-center text-xl font-black shrink-0
                        ${isProspect
                            ? 'bg-[var(--fm-cyan)]/20 text-[var(--fm-cyan)] border-2 border-[var(--fm-cyan)]/50 shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                            : 'bg-amber-500/20 text-amber-400 border-2 border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                        }
                    `}>
                        {`${athlete.firstName?.[0] || ''}${athlete.lastName?.[0] || ''}`.toUpperCase()}
                    </div>

                    {/* Name & Meta */}
                    <div className="flex-1 min-w-0">
                        <h3 className={`text-xl font-black truncate ${isProspect ? 'text-[var(--fm-cyan)]' : 'text-amber-400'}`}>
                            {athlete.firstName} {athlete.lastName}
                        </h3>
                        <div className="flex items-center gap-3 mt-2">
                            {/* Position Badge - More prominent */}
                            <span className={`
                                px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wide border
                                ${isProspect
                                    ? 'bg-[var(--fm-cyan)]/20 text-[var(--fm-cyan)] border-[var(--fm-cyan)]/30'
                                    : 'bg-amber-500/20 text-amber-400 border-amber-500/30'}
                            `}>
                                {athlete.position?.primary || 'TBD'}
                            </span>
                            <span className="text-sm text-slate-400 font-medium">
                                {totalSeasons} season{totalSeasons !== 1 ? 's' : ''} on record
                            </span>
                        </div>
                    </div>

                    {/* Type Badge - Large & Bold */}
                    <div className={`
                        shrink-0 px-4 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider
                        shadow-lg
                        ${isProspect
                            ? 'bg-gradient-to-r from-[var(--fm-cyan)] to-cyan-400 text-slate-900 shadow-cyan-500/30'
                            : 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-900 shadow-amber-500/30'}
                    `}>
                        {isProspect ? 'Prospect' : 'Match'}
                    </div>
                </div>
            </div>

            {/* Season Cards Container */}
            <div className={`
                bg-[var(--fm-bg-primary)] rounded-b-xl border-2 border-t-0 p-5 space-y-3 max-h-[500px] overflow-y-auto
                ${isProspect ? 'border-[var(--fm-cyan)]/30' : 'border-amber-500/30'}
            `}>
                {/* College Seasons */}
                {collegeSeasons.length > 0 && (
                    <>
                        <div className="flex items-center gap-3 px-3 py-2.5 bg-amber-500/10 rounded-lg border border-amber-500/20">
                            <GraduationCap size={16} className="text-amber-400" />
                            <span className="text-sm font-bold text-amber-400 uppercase tracking-wide">
                                College Career
                            </span>
                            <span className="ml-auto text-xs font-bold text-amber-400/70 bg-amber-500/20 px-2 py-0.5 rounded">
                                {collegeSeasons.length} season{collegeSeasons.length !== 1 ? 's' : ''}
                            </span>
                        </div>
                        {collegeSeasons.map((stat, i) => (
                            <SeasonCard
                                key={`college-${i}`}
                                stat={stat}
                                position={athlete.position?.primary || ''}
                                isCollege
                            />
                        ))}
                    </>
                )}

                {/* Pre-College Seasons */}
                {seasons.length > 0 && (
                    <>
                        {collegeSeasons.length > 0 && (
                            <div className="flex items-center gap-3 px-3 py-2.5 bg-slate-700/30 rounded-lg border border-slate-600/30 mt-4">
                                <Shield size={16} className="text-slate-400" />
                                <span className="text-sm font-bold text-slate-400 uppercase tracking-wide">
                                    Pre-College
                                </span>
                                <span className="ml-auto text-xs font-bold text-slate-500 bg-slate-700/50 px-2 py-0.5 rounded">
                                    {seasons.length} season{seasons.length !== 1 ? 's' : ''}
                                </span>
                            </div>
                        )}
                        {seasons.map((stat, i) => (
                            <SeasonCard
                                key={`precollege-${i}`}
                                stat={stat}
                                position={athlete.position?.primary || ''}
                            />
                        ))}
                    </>
                )}

                {/* Empty State - Premium */}
                {!hasData && (
                    <div className="py-16 text-center">
                        <div className={`
                            w-20 h-20 mx-auto mb-5 rounded-2xl flex items-center justify-center
                            ${isProspect
                                ? 'bg-[var(--fm-cyan)]/10 border-2 border-[var(--fm-cyan)]/20'
                                : 'bg-amber-500/10 border-2 border-amber-500/20'
                            }
                        `}>
                            <Calendar size={32} className={isProspect ? 'text-[var(--fm-cyan)]/50' : 'text-amber-500/50'} />
                        </div>
                        <h4 className="text-lg font-black text-slate-300 mb-2">No Season Data</h4>
                        <p className="text-sm text-slate-500 max-w-[240px] mx-auto leading-relaxed">
                            Stats will appear once scraped from FuPa or college athletic sites
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

/* ============================================
   Main Component
   ============================================ */
export const FullSeasonHistoryPanel: React.FC<FullSeasonHistoryPanelProps> = ({
    leftAthlete,
    rightAthlete,
    histories
}) => {
    const [isExpanded, setIsExpanded] = useState(true);

    const leftTotalSeasons = histories.left.length + histories.leftCollege.length;
    const rightTotalSeasons = histories.right.length + histories.rightCollege.length;

    return (
        <div className="comp__panel">
            {/* Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between px-6 py-5 bg-[var(--fm-bg-tertiary)] hover:bg-[var(--fm-bg-tertiary)]/80 transition-colors"
            >
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[var(--fm-pink)]/20 flex items-center justify-center">
                        <History size={22} className="text-[var(--fm-pink)]" />
                    </div>
                    <div className="text-left">
                        <h3 className="text-sm font-black text-white uppercase tracking-wider">
                            Full Season History
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                            {leftTotalSeasons} vs {rightTotalSeasons} seasons on record
                        </p>
                    </div>
                </div>
                <div className={`
                    w-10 h-10 rounded-xl bg-[var(--fm-bg-primary)] flex items-center justify-center
                    transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}
                `}>
                    <ChevronDown size={20} className="text-slate-400" />
                </div>
            </button>

            {/* Content */}
            {isExpanded && (
                <div className="p-6 bg-[var(--fm-bg-primary)]">
                    <div className="flex flex-col lg:flex-row gap-6">
                        <AthleteHistoryColumn
                            athlete={leftAthlete}
                            seasons={histories.left}
                            collegeSeasons={histories.leftCollege}
                            type="prospect"
                        />
                        <AthleteHistoryColumn
                            athlete={rightAthlete}
                            seasons={histories.right}
                            collegeSeasons={histories.rightCollege}
                            type="match"
                        />
                    </div>
                </div>
            )}
        </div>
    );
};
