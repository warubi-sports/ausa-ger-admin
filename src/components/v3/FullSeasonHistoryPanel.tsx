/**
 * FullSeasonHistoryPanel - FM-Style Season History Comparison
 *
 * Displays side-by-side season history for two athletes in the
 * comparison view, matching the premium FM aesthetic.
 */

import React, { useState } from 'react';
import { History, ChevronUp, ChevronDown, Shield, GraduationCap, Trophy } from 'lucide-react';
import { Athlete, SeasonStat } from './types';
import { calculateSeasonImpact, getTierLabel, getCategoryInfo, getLeagueMultiplier } from './SeasonRow';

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
   Season History Header Row
   ============================================ */
const HistoryHeaderRow: React.FC<{ isGK: boolean }> = ({ isGK }) => (
    <div className="flex items-center gap-3 px-4 py-2.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-[var(--fm-bg-primary)] border-b border-[var(--fm-border)]">
        <div className="w-16 shrink-0">Season</div>
        <div className="flex-1 min-w-0">Club / League</div>
        <div className="w-14 text-center shrink-0">Min</div>
        <div className="w-10 text-center shrink-0">App</div>
        <div className="w-10 text-center shrink-0">{isGK ? 'CS' : 'Gls'}</div>
        <div className="w-10 text-center shrink-0">{isGK ? 'GA' : 'Ast'}</div>
        <div className="w-10 text-right shrink-0">Rtg</div>
    </div>
);

/* ============================================
   Season Row - Premium FM Style
   ============================================ */
const HistorySeasonRow: React.FC<{
    stat: SeasonStat;
    position: string;
    isCollege?: boolean;
}> = ({ stat, position, isCollege = false }) => {
    const isGK = ['GK', 'Goalkeeper'].some(p => position.includes(p));
    const category = getCategoryInfo(stat);
    const impactScore = calculateSeasonImpact(stat, isGK);
    const tierLabel = getTierLabel(stat.league);

    // Impact color based on score
    const impactColor = impactScore >= 8.0
        ? 'bg-[var(--fm-green)] text-slate-900'
        : impactScore >= 6.0
            ? 'bg-[var(--fm-cyan)] text-slate-900'
            : 'bg-slate-700 text-slate-400';

    // Tier badge color
    let tierBadge = 'text-slate-500 bg-slate-800/50';
    if (tierLabel === 'ELITE') tierBadge = 'text-purple-400 bg-purple-500/20';
    else if (tierLabel === 'HIGH') tierBadge = 'text-indigo-400 bg-indigo-500/20';
    else if (tierLabel === 'MID') tierBadge = 'text-blue-400 bg-blue-500/20';

    return (
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--fm-border)]/50 last:border-0 hover:bg-[var(--fm-bg-tertiary)]/30 transition-colors">
            {/* Season + Category */}
            <div className="w-16 shrink-0 flex flex-col gap-1">
                <span className="text-xs font-bold font-mono text-white">{stat.season}</span>
                <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded w-fit ${category.bg} ${category.text}`}>
                    {isCollege ? 'COLLEGE' : category.label}
                </span>
            </div>

            {/* Club & League */}
            <div className="flex-1 min-w-0 flex items-center gap-2">
                <div className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${
                    isCollege
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'bg-[var(--fm-bg-tertiary)] text-slate-500 border border-[var(--fm-border)]'
                }`}>
                    {isCollege ? <GraduationCap size={12} /> : <Shield size={12} />}
                </div>
                <div className="min-w-0 flex flex-col">
                    <span className="text-xs font-semibold text-white truncate" title={stat.team}>
                        {stat.team}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-500 truncate" title={stat.league}>
                            {stat.league}
                        </span>
                        {tierLabel !== 'LOCAL' && (
                            <span className={`text-[7px] font-bold px-1 py-0.5 rounded ${tierBadge}`}>
                                {tierLabel}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Minutes */}
            <div className="w-14 text-center shrink-0">
                <span className="text-xs font-mono text-slate-300">{stat.minutes.toLocaleString()}</span>
            </div>

            {/* Appearances */}
            <div className="w-10 text-center shrink-0">
                <span className="text-xs font-bold text-white">{stat.games}</span>
            </div>

            {/* Goals/Clean Sheets */}
            <div className="w-10 text-center shrink-0">
                <span className={`text-xs font-bold ${
                    (isGK ? (stat.cleanSheets || 0) : stat.goals) > 0
                        ? 'text-[var(--fm-green)]'
                        : 'text-slate-600'
                }`}>
                    {isGK ? (stat.cleanSheets || 0) : stat.goals}
                </span>
            </div>

            {/* Assists/Goals Against */}
            <div className="w-10 text-center shrink-0">
                <span className={`text-xs font-bold ${
                    (isGK ? 0 : stat.assists) > 0 ? 'text-[var(--fm-cyan)]' : 'text-slate-600'
                }`}>
                    {isGK ? (stat.goalsConceded || 0) : stat.assists}
                </span>
            </div>

            {/* Impact Rating */}
            <div className="w-10 shrink-0 flex justify-end">
                <div className={`w-7 h-7 rounded flex items-center justify-center text-[10px] font-bold ${impactColor}`}>
                    {impactScore.toFixed(1)}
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
    const isGK = ['GK', 'Goalkeeper'].some(p => athlete.position?.primary?.includes(p));
    const hasData = seasons.length > 0 || collegeSeasons.length > 0;

    return (
        <div className="flex-1 min-w-0 bg-[var(--fm-bg-secondary)] rounded-lg border border-[var(--fm-border)] overflow-hidden">
            {/* Athlete Header */}
            <div className={`px-4 py-3 border-b ${
                isProspect
                    ? 'bg-[var(--fm-cyan)]/10 border-[var(--fm-cyan)]/30'
                    : 'bg-amber-500/10 border-amber-500/30'
            }`}>
                <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-black ${
                        isProspect
                            ? 'bg-[var(--fm-cyan)]/20 text-[var(--fm-cyan)] border border-[var(--fm-cyan)]/30'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}>
                        {`${athlete.firstName?.[0] || ''}${athlete.lastName?.[0] || ''}`.toUpperCase()}
                    </div>

                    {/* Name & Info */}
                    <div className="flex-1 min-w-0">
                        <h3 className={`text-sm font-black truncate ${
                            isProspect ? 'text-[var(--fm-cyan)]' : 'text-amber-400'
                        }`}>
                            {athlete.firstName} {athlete.lastName}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-slate-500">
                                {athlete.position?.primary || 'TBD'}
                            </span>
                            <span className="text-[8px] text-slate-600">•</span>
                            <span className="text-[10px] text-slate-500">
                                {hasData ? `${seasons.length + collegeSeasons.length} seasons` : 'No data'}
                            </span>
                        </div>
                    </div>

                    {/* Type Badge */}
                    <span className={`px-2 py-1 rounded text-[9px] font-bold uppercase ${
                        isProspect
                            ? 'bg-[var(--fm-cyan)] text-slate-900'
                            : 'bg-amber-500 text-slate-900'
                    }`}>
                        {isProspect ? 'Prospect' : 'Match'}
                    </span>
                </div>
            </div>

            {/* Table Header */}
            <HistoryHeaderRow isGK={isGK} />

            {/* Season Data */}
            <div className="max-h-[400px] overflow-y-auto">
                {/* College Seasons */}
                {collegeSeasons.length > 0 && (
                    <>
                        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20">
                            <div className="flex items-center gap-2">
                                <GraduationCap size={12} className="text-amber-400" />
                                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                                    College Career
                                </span>
                            </div>
                        </div>
                        {collegeSeasons.map((stat, i) => (
                            <HistorySeasonRow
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
                            <div className="px-4 py-2 bg-[var(--fm-bg-tertiary)] border-b border-[var(--fm-border)]">
                                <div className="flex items-center gap-2">
                                    <Shield size={12} className="text-slate-500" />
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                        Pre-College
                                    </span>
                                </div>
                            </div>
                        )}
                        {seasons.map((stat, i) => (
                            <HistorySeasonRow
                                key={`precollege-${i}`}
                                stat={stat}
                                position={athlete.position?.primary || ''}
                            />
                        ))}
                    </>
                )}

                {/* Empty State */}
                {!hasData && (
                    <div className="px-4 py-8 text-center">
                        <Shield size={24} className="mx-auto text-slate-700 mb-2" />
                        <p className="text-sm text-slate-500">No season data available</p>
                        <p className="text-[10px] text-slate-600 mt-1">
                            Stats will appear once scraped from FuPa or college sites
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

    // Calculate totals for summary
    const leftTotalSeasons = histories.left.length + histories.leftCollege.length;
    const rightTotalSeasons = histories.right.length + histories.rightCollege.length;

    return (
        <div className="comp__panel">
            {/* Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between px-5 py-4 bg-[var(--fm-bg-tertiary)] border-b border-[var(--fm-border)] hover:bg-[var(--fm-bg-tertiary)]/80 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[var(--fm-pink)]/20 flex items-center justify-center">
                        <History size={16} className="text-[var(--fm-pink)]" />
                    </div>
                    <div className="text-left">
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                            Full Season History
                        </h3>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                            {leftTotalSeasons} vs {rightTotalSeasons} seasons on record
                        </p>
                    </div>
                </div>
                <div className={`w-8 h-8 rounded-lg bg-[var(--fm-bg-primary)] flex items-center justify-center transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                    <ChevronDown size={16} className="text-slate-400" />
                </div>
            </button>

            {/* Content */}
            {isExpanded && (
                <div className="p-5">
                    <div className="flex flex-col lg:flex-row gap-4">
                        {/* Left Athlete */}
                        <AthleteHistoryColumn
                            athlete={leftAthlete}
                            seasons={histories.left}
                            collegeSeasons={histories.leftCollege}
                            type="prospect"
                        />

                        {/* Right Athlete */}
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
