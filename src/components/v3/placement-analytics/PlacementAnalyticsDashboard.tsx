/**
 * PlacementAnalyticsDashboard
 *
 * Main analytics dashboard showing:
 * - Aggregate placement statistics
 * - Division breakdown with success patterns
 * - Pipeline athletes with predictions
 */

import React from 'react';
import {
    TrendingUp,
    Users,
    Trophy,
    Target,
    Loader2,
    AlertCircle,
    ChevronRight,
} from 'lucide-react';
import { Athlete } from '../types';
import { usePlacementStats, usePlacedAthletes } from '../../../lib/placementAnalyticsQueries';
import { findSimilarPlacements, predictPlacement } from '../../../lib/placementAnalyticsService';

interface PlacementAnalyticsDashboardProps {
    athletes?: Athlete[];
    onSelectAthlete?: (athlete: Athlete) => void;
}

// Division colors
const DIVISION_COLORS: Record<string, { bg: string; text: string; accent: string }> = {
    'NCAA D1': { bg: 'rgba(236, 72, 153, 0.15)', text: 'var(--fm-pink)', accent: 'var(--fm-pink)' },
    'NCAA D2': { bg: 'rgba(34, 211, 238, 0.15)', text: 'var(--fm-cyan)', accent: 'var(--fm-cyan)' },
    'NAIA': { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981', accent: '#10b981' },
    'NJCAA': { bg: 'rgba(245, 158, 11, 0.15)', text: '#f59e0b', accent: '#f59e0b' },
    'NCAA D3': { bg: 'rgba(139, 92, 246, 0.15)', text: '#8b5cf6', accent: '#8b5cf6' },
};

const DIVISION_ORDER = ['NCAA D1', 'NCAA D2', 'NAIA', 'NJCAA', 'NCAA D3'];

export const PlacementAnalyticsDashboard: React.FC<PlacementAnalyticsDashboardProps> = ({
    athletes = [],
    onSelectAthlete,
}) => {
    const { data: stats, isLoading: statsLoading, error: statsError } = usePlacementStats();
    const { data: placedAthletes, isLoading: placedLoading } = usePlacedAthletes();

    // Calculate pipeline predictions for non-placed athletes
    const pipelineWithPredictions = React.useMemo(() => {
        if (!placedAthletes || placedAthletes.length === 0) return [];

        // Filter for non-placed athletes with enough data
        const prospects = athletes.filter(a =>
            a.status !== 'Placed' &&
            a.sport &&
            a.gender
        );

        return prospects.map(athlete => {
            const target = {
                id: athlete.id,
                sport: athlete.sport,
                gender: athlete.gender,
                position_primary: athlete.position?.primary,
                athletic_score: athlete.scores?.athletic ?? null,
                sat_score: athlete.academic?.sat ?? null,
                height_cm: athlete.heightCm ?? null,
            };

            const matches = findSimilarPlacements(target, placedAthletes, {
                limit: 5,
                minSimilarity: 40,
            });

            const prediction = predictPlacement(matches);

            return {
                athlete,
                prediction,
                topMatch: matches[0] || null,
            };
        })
            .filter(p => p.prediction.canPredict)
            .sort((a, b) => {
                // Sort by best fit probability, then by confidence
                const aProb = a.prediction.bestFit?.probability || 0;
                const bProb = b.prediction.bestFit?.probability || 0;
                return bProb - aProb;
            })
            .slice(0, 20);
    }, [athletes, placedAthletes]);

    // Loading state
    if (statsLoading) {
        return (
            <div className="analytics-dash">
                <div className="analytics-dash__loading">
                    <Loader2 size={32} className="animate-spin" />
                    <p>Loading analytics...</p>
                </div>
            </div>
        );
    }

    // Error state
    if (statsError || !stats) {
        return (
            <div className="analytics-dash">
                <div className="analytics-dash__error">
                    <AlertCircle size={32} />
                    <p>Failed to load placement statistics</p>
                </div>
            </div>
        );
    }

    const placementRate = stats.total_athletes > 0
        ? Math.round((stats.total_placed / stats.total_athletes) * 100)
        : 0;

    const d1Count = stats.by_division['NCAA D1'] || 0;
    const d1Rate = stats.total_placed > 0
        ? Math.round((d1Count / stats.total_placed) * 100)
        : 0;

    return (
        <div className="analytics-dash">
            {/* Header */}
            <div className="analytics-dash__header">
                <div className="analytics-dash__title">
                    <TrendingUp size={24} />
                    <h1>Placement Analytics</h1>
                </div>
                <p className="analytics-dash__subtitle">
                    Insights from {stats.total_placed} placed athletes
                </p>
            </div>

            {/* Metrics Row */}
            <div className="analytics-dash__metrics">
                <MetricCard
                    icon={<Users size={20} />}
                    label="Total Placed"
                    value={stats.total_placed.toString()}
                    sublabel={`of ${stats.total_athletes} athletes`}
                />
                <MetricCard
                    icon={<Target size={20} />}
                    label="Placement Rate"
                    value={`${placementRate}%`}
                    sublabel="overall success"
                    accent="cyan"
                />
                <MetricCard
                    icon={<Trophy size={20} />}
                    label="D1 Placements"
                    value={d1Count.toString()}
                    sublabel={`${d1Rate}% of placements`}
                    accent="pink"
                />
                <MetricCard
                    icon={<TrendingUp size={20} />}
                    label="Pipeline"
                    value={pipelineWithPredictions.length.toString()}
                    sublabel="athletes with predictions"
                    accent="amber"
                />
            </div>

            {/* Two Column Layout */}
            <div className="analytics-dash__grid">
                {/* Division Breakdown */}
                <div className="analytics-dash__card">
                    <div className="analytics-dash__card-header">
                        <h2>Division Breakdown</h2>
                    </div>
                    <div className="analytics-dash__card-body">
                        <DivisionChart byDivision={stats.by_division} total={stats.total_placed} />
                    </div>
                </div>

                {/* Success Patterns */}
                <div className="analytics-dash__card">
                    <div className="analytics-dash__card-header">
                        <h2>Success Patterns</h2>
                    </div>
                    <div className="analytics-dash__card-body">
                        <SuccessPatterns profiles={stats.division_profiles} />
                    </div>
                </div>
            </div>

            {/* Pipeline Table */}
            <div className="analytics-dash__card analytics-dash__card--full">
                <div className="analytics-dash__card-header">
                    <h2>Pipeline Predictions</h2>
                    <span className="analytics-dash__badge">
                        {pipelineWithPredictions.length} athletes
                    </span>
                </div>
                <div className="analytics-dash__card-body">
                    {placedLoading ? (
                        <div className="analytics-dash__loading-inline">
                            <Loader2 size={20} className="animate-spin" />
                            <span>Calculating predictions...</span>
                        </div>
                    ) : pipelineWithPredictions.length === 0 ? (
                        <div className="analytics-dash__empty">
                            <p>No predictions available yet</p>
                            <p className="analytics-dash__empty-hint">
                                Add more athlete profile data to enable predictions
                            </p>
                        </div>
                    ) : (
                        <PipelineTable
                            predictions={pipelineWithPredictions}
                            onSelectAthlete={onSelectAthlete}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

/* ============================================
   Sub-components
   ============================================ */

interface MetricCardProps {
    icon: React.ReactNode;
    label: string;
    value: string;
    sublabel: string;
    accent?: 'pink' | 'cyan' | 'amber';
}

const MetricCard: React.FC<MetricCardProps> = ({ icon, label, value, sublabel, accent = 'pink' }) => {
    const accentClass = `analytics-dash__metric--${accent}`;
    return (
        <div className={`analytics-dash__metric ${accentClass}`}>
            <div className="analytics-dash__metric-icon">{icon}</div>
            <div className="analytics-dash__metric-content">
                <div className="analytics-dash__metric-value">{value}</div>
                <div className="analytics-dash__metric-label">{label}</div>
                <div className="analytics-dash__metric-sublabel">{sublabel}</div>
            </div>
        </div>
    );
};

interface DivisionChartProps {
    byDivision: Record<string, number>;
    total: number;
}

const DivisionChart: React.FC<DivisionChartProps> = ({ byDivision, total }) => {
    const sortedDivisions = DIVISION_ORDER
        .map(div => ({
            division: div,
            count: byDivision[div] || 0,
            percentage: total > 0 ? Math.round(((byDivision[div] || 0) / total) * 100) : 0,
        }))
        .filter(d => d.count > 0);

    return (
        <div className="division-chart">
            {sortedDivisions.map(({ division, count, percentage }) => {
                const colors = DIVISION_COLORS[division] || DIVISION_COLORS['NCAA D1'];
                return (
                    <div key={division} className="division-chart__row">
                        <div className="division-chart__label">
                            <span
                                className="division-chart__dot"
                                style={{ backgroundColor: colors.accent }}
                            />
                            <span>{division.replace('NCAA ', '')}</span>
                        </div>
                        <div className="division-chart__bar-container">
                            <div
                                className="division-chart__bar"
                                style={{
                                    width: `${percentage}%`,
                                    backgroundColor: colors.accent,
                                }}
                            />
                        </div>
                        <div className="division-chart__stats">
                            <span className="division-chart__count">{count}</span>
                            <span className="division-chart__pct">{percentage}%</span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

interface DivisionProfile {
    count: number;
    avg_athletic: number | null;
    avg_sat: number | null;
    avg_height_cm: number | null;
    top_positions: { position: string; count: number }[];
}

interface SuccessPatternsProps {
    profiles: Record<string, DivisionProfile>;
}

const SuccessPatterns: React.FC<SuccessPatternsProps> = ({ profiles }) => {
    const sortedDivisions = DIVISION_ORDER.filter(div => profiles[div]);

    if (sortedDivisions.length === 0) {
        return (
            <div className="analytics-dash__empty">
                <p>No division profiles available</p>
            </div>
        );
    }

    return (
        <div className="success-patterns">
            {sortedDivisions.slice(0, 4).map(division => {
                const profile = profiles[division];
                const colors = DIVISION_COLORS[division] || DIVISION_COLORS['NCAA D1'];
                const topPosition = profile.top_positions?.[0];

                return (
                    <div
                        key={division}
                        className="success-patterns__card"
                        style={{ borderLeftColor: colors.accent }}
                    >
                        <div className="success-patterns__header">
                            <span style={{ color: colors.text }}>{division.replace('NCAA ', '')}</span>
                            <span className="success-patterns__count">{profile.count}</span>
                        </div>
                        <div className="success-patterns__stats">
                            {profile.avg_athletic && (
                                <div className="success-patterns__stat">
                                    <span className="success-patterns__stat-value">
                                        {profile.avg_athletic.toFixed(1)}
                                    </span>
                                    <span className="success-patterns__stat-label">Avg Athletic</span>
                                </div>
                            )}
                            {profile.avg_sat && (
                                <div className="success-patterns__stat">
                                    <span className="success-patterns__stat-value">
                                        {Math.round(profile.avg_sat)}
                                    </span>
                                    <span className="success-patterns__stat-label">Avg SAT</span>
                                </div>
                            )}
                            {profile.avg_height_cm && (
                                <div className="success-patterns__stat">
                                    <span className="success-patterns__stat-value">
                                        {Math.round(profile.avg_height_cm)}cm
                                    </span>
                                    <span className="success-patterns__stat-label">Avg Height</span>
                                </div>
                            )}
                        </div>
                        {topPosition && (
                            <div className="success-patterns__position">
                                Top: {topPosition.position} ({topPosition.count})
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

interface PipelinePrediction {
    athlete: Athlete;
    prediction: {
        canPredict: boolean;
        probabilities: { division: string; probability: number }[];
        bestFit: { division: string; probability: number } | null;
        confidence: 'High' | 'Medium' | 'Low';
    };
    topMatch: {
        athlete: { full_name: string; university_division: string; university_committed: string };
        similarity: number;
    } | null;
}

interface PipelineTableProps {
    predictions: PipelinePrediction[];
    onSelectAthlete?: (athlete: Athlete) => void;
}

const PipelineTable: React.FC<PipelineTableProps> = ({ predictions, onSelectAthlete }) => {
    return (
        <div className="pipeline-table">
            <div className="pipeline-table__header">
                <div className="pipeline-table__col pipeline-table__col--athlete">Athlete</div>
                <div className="pipeline-table__col pipeline-table__col--prediction">Best Fit</div>
                <div className="pipeline-table__col pipeline-table__col--confidence">Confidence</div>
                <div className="pipeline-table__col pipeline-table__col--match">Top Match</div>
                <div className="pipeline-table__col pipeline-table__col--action" />
            </div>
            <div className="pipeline-table__body">
                {predictions.map(({ athlete, prediction, topMatch }) => {
                    const bestFit = prediction.bestFit;
                    const colors = bestFit ? DIVISION_COLORS[bestFit.division] : null;

                    return (
                        <div key={athlete.id} className="pipeline-table__row">
                            <div className="pipeline-table__col pipeline-table__col--athlete">
                                <div className="pipeline-table__athlete-name">{athlete.name}</div>
                                <div className="pipeline-table__athlete-info">
                                    {athlete.sport} • {athlete.position?.primary || 'No position'}
                                </div>
                            </div>
                            <div className="pipeline-table__col pipeline-table__col--prediction">
                                {bestFit && colors && (
                                    <span
                                        className="pipeline-table__division-badge"
                                        style={{
                                            backgroundColor: colors.bg,
                                            color: colors.text,
                                        }}
                                    >
                                        {bestFit.division.replace('NCAA ', '')} {bestFit.probability}%
                                    </span>
                                )}
                            </div>
                            <div className="pipeline-table__col pipeline-table__col--confidence">
                                <ConfidenceBadge confidence={prediction.confidence} />
                            </div>
                            <div className="pipeline-table__col pipeline-table__col--match">
                                {topMatch && (
                                    <div className="pipeline-table__match">
                                        <span className="pipeline-table__match-name">
                                            {topMatch.athlete.full_name}
                                        </span>
                                        <span className="pipeline-table__match-similarity">
                                            {topMatch.similarity}% similar
                                        </span>
                                    </div>
                                )}
                            </div>
                            <div className="pipeline-table__col pipeline-table__col--action">
                                {onSelectAthlete && (
                                    <button
                                        onClick={() => onSelectAthlete(athlete)}
                                        className="pipeline-table__view-btn"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const ConfidenceBadge: React.FC<{ confidence: 'High' | 'Medium' | 'Low' }> = ({ confidence }) => {
    const styles = {
        High: { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981' },
        Medium: { bg: 'rgba(245, 158, 11, 0.15)', text: '#f59e0b' },
        Low: { bg: 'rgba(100, 116, 139, 0.15)', text: '#94a3b8' },
    };

    const { bg, text } = styles[confidence];

    return (
        <span
            className="confidence-badge"
            style={{ backgroundColor: bg, color: text }}
        >
            {confidence}
        </span>
    );
};

export default PlacementAnalyticsDashboard;
