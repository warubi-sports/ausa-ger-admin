/**
 * PlacementProbabilityCard
 *
 * Shows placement probability based on similar placed athletes.
 * Displays division probability bars and top match.
 */

import React, { useMemo } from 'react';
import { TrendingUp, Trophy, ChevronRight, AlertCircle, Loader2 } from 'lucide-react';
import { Athlete } from './types';
import { usePlacedAthletes } from '../../lib/placementAnalyticsQueries';
import {
    findSimilarPlacements,
    predictPlacement,
    PlacementPrediction,
    SimilarMatch,
} from '../../lib/placementAnalyticsService';

interface PlacementProbabilityCardProps {
    athlete: Athlete;
    onViewComparison?: (prospectId: string, matchId: string) => void;
}

// Division colors
const DIVISION_COLORS: Record<string, string> = {
    'NCAA D1': 'var(--fm-pink)',
    'NCAA D2': 'var(--fm-cyan)',
    'NAIA': '#10b981',
    'NJCAA': '#f59e0b',
    'NCAA D3': '#8b5cf6',
};

const DIVISION_ORDER = ['NCAA D1', 'NCAA D2', 'NAIA', 'NJCAA', 'NCAA D3'];

export const PlacementProbabilityCard: React.FC<PlacementProbabilityCardProps> = ({
    athlete,
    onViewComparison,
}) => {
    // Fetch placed athletes for comparison
    const { data: placedAthletes, isLoading, error } = usePlacedAthletes();

    // Calculate predictions
    const { matches, prediction } = useMemo(() => {
        if (!placedAthletes || placedAthletes.length === 0) {
            return { matches: [], prediction: null };
        }

        // Map athlete to the format expected by the service
        const targetAthlete = {
            id: athlete.id,
            sport: athlete.sport,
            gender: athlete.gender,
            position_primary: athlete.position?.primary,
            athletic_score: athlete.scores?.athletic ?? null,
            sat_score: athlete.academic?.sat ?? null,
            height_cm: athlete.heightCm ?? null,
        };

        const similarMatches = findSimilarPlacements(targetAthlete, placedAthletes, {
            limit: 5,
            minSimilarity: 40,
        });

        const placementPrediction = predictPlacement(similarMatches);

        return { matches: similarMatches, prediction: placementPrediction };
    }, [athlete, placedAthletes]);

    // Loading state
    if (isLoading) {
        return (
            <div className="drawer__card">
                <div className="drawer__card-header">
                    <TrendingUp size={14} />
                    <h3>Placement Probability</h3>
                </div>
                <div className="drawer__card-body" style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-2xl)' }}>
                    <Loader2 size={24} className="animate-spin" style={{ color: 'var(--fm-text-muted)' }} />
                </div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="drawer__card">
                <div className="drawer__card-header">
                    <TrendingUp size={14} />
                    <h3>Placement Probability</h3>
                </div>
                <div className="drawer__card-body" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--fm-text-muted)' }}>
                    <AlertCircle size={20} style={{ marginBottom: 'var(--space-sm)' }} />
                    <p style={{ fontSize: '0.75rem' }}>Unable to load placement data</p>
                </div>
            </div>
        );
    }

    // No prediction possible
    if (!prediction || !prediction.canPredict) {
        return (
            <div className="drawer__card">
                <div className="drawer__card-header">
                    <TrendingUp size={14} />
                    <h3>Placement Probability</h3>
                </div>
                <div className="drawer__card-body" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--fm-text-muted)' }}>
                    <AlertCircle size={20} style={{ marginBottom: 'var(--space-sm)', opacity: 0.5 }} />
                    <p style={{ fontSize: '0.8125rem', fontWeight: 500 }}>Not enough data</p>
                    <p style={{ fontSize: '0.6875rem', marginTop: 'var(--space-xs)' }}>
                        Add more profile info (sport, position, scores) to see predictions
                    </p>
                </div>
            </div>
        );
    }

    const topMatch = matches[0];

    // Sort probabilities by division order
    const sortedProbabilities = [...prediction.probabilities].sort((a, b) => {
        const aIdx = DIVISION_ORDER.indexOf(a.division);
        const bIdx = DIVISION_ORDER.indexOf(b.division);
        return aIdx - bIdx;
    });

    return (
        <div className="drawer__card">
            <div className="drawer__card-header">
                <TrendingUp size={14} />
                <h3>Placement Probability</h3>
                <ConfidenceBadge confidence={prediction.confidence} />
            </div>

            <div className="drawer__card-body">
                {/* Probability Bars */}
                <div className="placement-prob__bars">
                    {sortedProbabilities.map(({ division, probability }) => (
                        <div key={division} className="placement-prob__row">
                            <span className="placement-prob__label">{division.replace('NCAA ', '')}</span>
                            <div className="placement-prob__bar-container">
                                <div
                                    className="placement-prob__bar"
                                    style={{
                                        width: `${probability}%`,
                                        backgroundColor: DIVISION_COLORS[division] || 'var(--fm-text-muted)',
                                    }}
                                />
                            </div>
                            <span className="placement-prob__value">{probability}%</span>
                        </div>
                    ))}
                </div>

                {/* Match count */}
                <p className="placement-prob__summary">
                    Based on {matches.length} similar placed athlete{matches.length !== 1 ? 's' : ''}
                </p>

                {/* Top Match */}
                {topMatch && (
                    <div className="placement-prob__top-match">
                        <div className="placement-prob__match-icon">
                            <Trophy size={14} />
                        </div>
                        <div className="placement-prob__match-info">
                            <strong>{topMatch.athlete.full_name}</strong>
                            <span>
                                {topMatch.athlete.university_division?.replace('NCAA ', '')} • {topMatch.athlete.university_committed || 'Unknown'}
                            </span>
                            <span className="placement-prob__match-similarity">
                                {topMatch.similarity}% similar
                                {topMatch.reasons.length > 0 && ` • ${topMatch.reasons[0]}`}
                            </span>
                        </div>
                        {onViewComparison && (
                            <button
                                onClick={() => onViewComparison(athlete.id, topMatch.athlete.id)}
                                className="placement-prob__match-link"
                                title="Compare athletes"
                            >
                                <ChevronRight size={16} />
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// Confidence badge sub-component
const ConfidenceBadge: React.FC<{ confidence: 'High' | 'Medium' | 'Low' }> = ({ confidence }) => {
    const colors = {
        High: { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981' },
        Medium: { bg: 'rgba(245, 158, 11, 0.15)', text: '#f59e0b' },
        Low: { bg: 'rgba(100, 116, 139, 0.15)', text: '#94a3b8' },
    };

    const { bg, text } = colors[confidence];

    return (
        <span
            style={{
                fontSize: '0.625rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '2px 8px',
                borderRadius: '4px',
                backgroundColor: bg,
                color: text,
                marginLeft: 'auto',
            }}
        >
            {confidence}
        </span>
    );
};
