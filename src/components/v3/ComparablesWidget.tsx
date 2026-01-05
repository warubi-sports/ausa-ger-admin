/**
 * ComparablesWidget - FM-Style Comparable Alumni Display
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Shows best historic match with FM panel styling.
 */

import React, { useMemo } from 'react';
import { Athlete } from './types';
import { Trophy, TrendingUp, ArrowRight, AlertCircle } from 'lucide-react';
import { calculateSimilarity } from './scoringEngine';

interface ComparablesWidgetProps {
    athlete: Athlete;
    allAthletes: Athlete[];
    onViewComparison?: (prospectId: string, matchId: string) => void;
}

export const ComparablesWidget: React.FC<ComparablesWidgetProps> = ({ athlete, allAthletes, onViewComparison }) => {

    const comparable = useMemo(() => {
        const candidates = allAthletes.filter(a =>
            (a.status === 'Placed' || a.cohort === 'Historic') && a.id !== athlete.id
        );

        if (candidates.length === 0) return null;

        const scoredCandidates = candidates.map(c => ({
            ...c,
            similarity: calculateSimilarity(athlete, c)
        }));

        scoredCandidates.sort((a, b) => b.similarity - a.similarity);
        return scoredCandidates[0];

    }, [athlete, allAthletes]);

    if (!comparable || comparable.similarity < 50) {
        return (
            <div className="drawer__card drawer__card--centered">
                <div className="drawer__empty-state">
                    <div className="drawer__empty-icon">
                        <AlertCircle size={20} />
                    </div>
                    <p>No historic matches found yet.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="drawer__comparable">
            {/* Header */}
            <div className="drawer__comparable-header">
                <TrendingUp size={14} className="drawer__comparable-icon" />
                <h3 className="drawer__section-title">Comparable Alumni</h3>
            </div>

            {/* Content */}
            <div className="drawer__comparable-body">
                {/* Match Header */}
                <div className="drawer__comparable-match">
                    <div className="drawer__comparable-info">
                        <div className="drawer__comparable-name">
                            {comparable.fullName}
                        </div>
                        <div className="drawer__comparable-meta">
                            {comparable.commitment ? comparable.commitment.university : 'Placed Athlete'}
                            <span className="drawer__comparable-divider">•</span>
                            {comparable.cohort}
                        </div>
                    </div>

                    {/* Match Score */}
                    <div className="drawer__comparable-score">
                        <div className="drawer__comparable-score-value">
                            {comparable.similarity}%
                        </div>
                        <div className="drawer__comparable-score-label">
                            Match
                        </div>
                    </div>
                </div>

                {/* Trophy Icon + Quote */}
                <div className="drawer__comparable-quote">
                    <Trophy size={40} className="drawer__comparable-trophy" />
                    <p>
                        "{comparable.scores.notes?.substring(0, 100) || 'Similar profile characteristics.'}..."
                    </p>
                </div>
            </div>

            {/* Footer Action */}
            <div className="drawer__comparable-footer">
                <button
                    onClick={() => onViewComparison?.(athlete.id, comparable.id)}
                    className="drawer__comparable-btn"
                >
                    View Full Comparison <ArrowRight size={13} />
                </button>
            </div>
        </div>
    );
};
