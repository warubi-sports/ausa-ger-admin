/**
 * FullSeasonHistoryPanel - FM-Style Season History Comparison
 *
 * Premium redesign with larger typography, better spacing,
 * and cleaner visual hierarchy.
 */

import React, { useState } from 'react';
import { History, ChevronDown, Shield, GraduationCap, Calendar } from 'lucide-react';
import { Athlete, SeasonStat } from './types';
import { calculateSeasonImpact, getTierLabel } from './SeasonRow';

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

    const goals = isGK ? (stat.cleanSheets || 0) : stat.goals;
    const assists = isGK ? (stat.goalsConceded || 0) : stat.assists;

    // Tier CSS class
    const getTierClass = () => {
        if (tierLabel === 'ELITE') return 'comp__season-tier--elite';
        if (tierLabel === 'HIGH') return 'comp__season-tier--high';
        if (tierLabel === 'MID') return 'comp__season-tier--mid';
        return '';
    };

    // Rating CSS class
    const getRatingClass = () => {
        if (impactScore >= 8.0) return 'comp__season-rating--high';
        if (impactScore >= 6.0) return 'comp__season-rating--good';
        return 'comp__season-rating--low';
    };

    return (
        <div className={`comp__season-card ${isCollege ? 'comp__season-card--college' : ''}`}>
            {/* Top Row: Season + Club */}
            <div className="comp__season-top">
                <div className="comp__season-club">
                    {/* Club Icon */}
                    <div className={`comp__season-icon ${isCollege ? 'comp__season-icon--college' : 'comp__season-icon--club'}`}>
                        {isCollege ? <GraduationCap size={18} /> : <Shield size={18} />}
                    </div>

                    {/* Club & League Info */}
                    <div className="comp__season-club-info">
                        <h4 className="comp__season-club-name" title={stat.team}>
                            {stat.team}
                        </h4>
                        <div className="comp__season-league">
                            <span className="comp__season-league-name" title={stat.league}>
                                {stat.league}
                            </span>
                            {tierLabel !== 'LOCAL' && (
                                <span className={`comp__season-tier ${getTierClass()}`}>
                                    {tierLabel}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Season Badge */}
                <div className="comp__season-year">
                    <div className="comp__season-year-text">{stat.season}</div>
                    <div className={`comp__season-year-type ${isCollege ? 'comp__season-year-type--college' : 'comp__season-year-type--precollege'}`}>
                        {isCollege ? 'COLLEGE' : 'PRE-COL'}
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="comp__season-stats">
                {/* Minutes */}
                <div className="comp__season-stat">
                    <div className="comp__season-stat-label">Min</div>
                    <div className="comp__season-stat-value">{stat.minutes.toLocaleString()}</div>
                </div>

                {/* Appearances */}
                <div className="comp__season-stat">
                    <div className="comp__season-stat-label">Apps</div>
                    <div className="comp__season-stat-value">{stat.games}</div>
                </div>

                {/* Goals/Clean Sheets */}
                <div className="comp__season-stat">
                    <div className="comp__season-stat-label">{isGK ? 'CS' : 'Goals'}</div>
                    <div className={`comp__season-stat-value ${goals > 0 ? 'comp__season-stat-value--highlight' : goals === 0 ? 'comp__season-stat-value--muted' : ''}`}>
                        {goals}
                    </div>
                </div>

                {/* Assists/Goals Against */}
                <div className="comp__season-stat">
                    <div className="comp__season-stat-label">{isGK ? 'GA' : 'Assists'}</div>
                    <div className={`comp__season-stat-value ${!isGK && assists > 0 ? 'comp__season-stat-value--highlight' : assists === 0 ? 'comp__season-stat-value--muted' : ''}`}>
                        {assists}
                    </div>
                </div>

                {/* Impact Rating */}
                <div className="comp__season-stat">
                    <div className="comp__season-stat-label">Rating</div>
                    <div className={`comp__season-rating ${getRatingClass()}`}>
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
        <div className="comp__history-column">
            {/* Athlete Header - Premium Card Style (uses CSS pseudo-elements for gradients) */}
            <div className={`comp__history-header ${isProspect ? 'comp__history-header--prospect' : 'comp__history-header--match'}`}>
                {/* Avatar with glow effect */}
                <div className={`comp__history-avatar ${isProspect ? 'comp__history-avatar--prospect' : 'comp__history-avatar--match'}`}>
                    {`${athlete.firstName?.[0] || ''}${athlete.lastName?.[0] || ''}`.toUpperCase()}
                </div>

                {/* Name & Meta */}
                <div className="comp__history-info">
                    <h3 className={`comp__history-name ${isProspect ? 'comp__history-name--prospect' : 'comp__history-name--match'}`}>
                        {athlete.firstName} {athlete.lastName}
                    </h3>
                    <div className="comp__history-meta">
                        {/* Position Badge */}
                        <span className={`comp__history-position ${isProspect ? 'comp__history-position--prospect' : 'comp__history-position--match'}`}>
                            {athlete.position?.primary || 'TBD'}
                        </span>
                        <span className="comp__history-seasons">
                            {totalSeasons} season{totalSeasons !== 1 ? 's' : ''} on record
                        </span>
                    </div>
                </div>

                {/* Type Badge - PROSPECT / MATCH */}
                <div className={`comp__history-type ${isProspect ? 'comp__history-type--prospect' : 'comp__history-type--match'}`}>
                    {isProspect ? 'Prospect' : 'Match'}
                </div>
            </div>

            {/* Season Cards Container */}
            <div className={`comp__history-body ${isProspect ? 'comp__history-body--prospect' : 'comp__history-body--match'}`}>
                {/* College Seasons */}
                {collegeSeasons.length > 0 && (
                    <>
                        <div className="comp__history-section comp__history-section--college">
                            <GraduationCap size={16} className="comp__history-section-icon comp__history-section-icon--college" />
                            <span className="comp__history-section-label comp__history-section-label--college">
                                College Career
                            </span>
                            <span className="comp__history-section-count comp__history-section-count--college">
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
                            <div className="comp__history-section comp__history-section--precollege">
                                <Shield size={16} className="comp__history-section-icon comp__history-section-icon--precollege" />
                                <span className="comp__history-section-label comp__history-section-label--precollege">
                                    Pre-College
                                </span>
                                <span className="comp__history-section-count comp__history-section-count--precollege">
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

                {/* Empty State */}
                {!hasData && (
                    <div className="comp__history-empty">
                        <div className={`comp__history-empty-icon ${isProspect ? 'comp__history-empty-icon--prospect' : 'comp__history-empty-icon--match'}`}>
                            <Calendar size={32} />
                        </div>
                        <h4 className="comp__history-empty-title">No Season Data</h4>
                        <p className="comp__history-empty-text">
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
            {/* Header - Premium toggle with icon box */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="comp__panel-header-toggle"
            >
                <div className="comp__panel-header-content">
                    <div className="comp__panel-header-icon">
                        <History size={22} />
                    </div>
                    <div className="comp__panel-header-text">
                        <h3 className="comp__panel-header-title">
                            Full Season History
                        </h3>
                        <p className="comp__panel-header-subtitle">
                            {leftTotalSeasons} vs {rightTotalSeasons} seasons on record
                        </p>
                    </div>
                </div>
                <div className={`comp__panel-header-chevron ${isExpanded ? 'comp__panel-header-chevron--expanded' : ''}`}>
                    <ChevronDown size={20} />
                </div>
            </button>

            {/* Content */}
            {isExpanded && (
                <div className="comp__panel-body">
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
