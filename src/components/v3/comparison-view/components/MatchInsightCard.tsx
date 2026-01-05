/**
 * MatchInsightCard - Explains WHY athletes match
 *
 * Shows coaches:
 * 1. Factor breakdown (what drove the match)
 * 2. Story (plain English explanation)
 * 3. Prediction (what the match means for the prospect)
 * 4. Confidence + Risks
 */

import React from 'react';
import { MatchBreakdown } from '../../types';
import { Athlete } from '../../types';
import { Target, TrendingUp, Ruler, GraduationCap, AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface MatchInsightCardProps {
    prospect: Athlete;
    alumni: Athlete;
    breakdown: MatchBreakdown;
    similarityScore: number;
}

const FACTOR_CONFIG = {
    league: { icon: Target, label: 'League Level', color: 'text-purple-400', bg: 'bg-purple-500' },
    athletic: { icon: TrendingUp, label: 'Athletic Profile', color: 'text-indigo-400', bg: 'bg-indigo-500' },
    height: { icon: Ruler, label: 'Physical Match', color: 'text-cyan-400', bg: 'bg-cyan-500' },
    gpa: { icon: GraduationCap, label: 'Academic Fit', color: 'text-emerald-400', bg: 'bg-emerald-500' },
};

const FactorBar: React.FC<{
    factorKey: keyof typeof FACTOR_CONFIG;
    score: number;
    weight: number;
    label: string;
}> = ({ factorKey, score, weight, label }) => {
    const config = FACTOR_CONFIG[factorKey];
    const Icon = config.icon;

    const barColor = score >= 80 ? 'bg-emerald-500' :
                     score >= 60 ? 'bg-amber-500' :
                     'bg-slate-500';

    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Icon size={14} className={config.color} />
                    <span className="text-xs font-medium text-slate-300">{config.label}</span>
                    <span className="text-[10px] text-slate-500">({weight}%)</span>
                </div>
                <span className={`text-xs font-bold ${score >= 80 ? 'text-emerald-400' : score >= 60 ? 'text-amber-400' : 'text-slate-400'}`}>
                    {score}%
                </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                    className={`h-full ${barColor} rounded-full transition-all duration-500`}
                    style={{ width: `${score}%` }}
                />
            </div>
            <p className="text-[11px] text-slate-500 italic">{label}</p>
        </div>
    );
};

const ConfidenceBadge: React.FC<{ level: 'High' | 'Medium' | 'Low' }> = ({ level }) => {
    const config = {
        High: { color: 'text-emerald-400', bg: 'bg-emerald-500/20', icon: CheckCircle },
        Medium: { color: 'text-amber-400', bg: 'bg-amber-500/20', icon: Info },
        Low: { color: 'text-red-400', bg: 'bg-red-500/20', icon: AlertTriangle },
    }[level];
    const Icon = config.icon;

    return (
        <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full ${config.bg}`}>
            <Icon size={12} className={config.color} />
            <span className={`text-xs font-medium ${config.color}`}>{level} Confidence</span>
        </div>
    );
};

export const MatchInsightCard: React.FC<MatchInsightCardProps> = ({
    prospect,
    alumni,
    breakdown,
    similarityScore,
}) => {
    // Sort factors by score (highest first)
    const sortedFactors = Object.entries(breakdown.factors)
        .sort(([, a], [, b]) => b.score - a.score) as [keyof typeof FACTOR_CONFIG, typeof breakdown.factors.athletic][];

    return (
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 bg-slate-950/50 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Target size={16} className="text-indigo-400" />
                    <h3 className="text-sm font-bold text-white">Why They Match</h3>
                </div>
                <div className="text-xs text-slate-400">
                    {similarityScore}% similarity
                </div>
            </div>

            <div className="p-4 space-y-5">
                {/* Factor Breakdown */}
                <div className="space-y-3">
                    {sortedFactors.map(([key, factor]) => (
                        <FactorBar
                            key={key}
                            factorKey={key}
                            score={factor.score}
                            weight={factor.weight}
                            label={factor.label}
                        />
                    ))}
                </div>

                {/* Story */}
                <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">The Story</h4>
                    <p className="text-sm text-slate-300 leading-relaxed">
                        "{breakdown.story}"
                    </p>
                </div>

                {/* Prediction */}
                <div className="bg-indigo-500/10 rounded-lg p-3 border border-indigo-500/20">
                    <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-2">
                        What This Means for {prospect.firstName}
                    </h4>
                    <p className="text-sm text-indigo-200 leading-relaxed">
                        {breakdown.prediction}
                    </p>
                </div>

                {/* Confidence + Risks */}
                <div className="flex flex-wrap items-center gap-2">
                    <ConfidenceBadge level={breakdown.confidence} />
                    {breakdown.risks.slice(0, 3).map((risk, i) => (
                        <div
                            key={i}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-amber-500/10 rounded-full"
                        >
                            <AlertTriangle size={10} className="text-amber-400" />
                            <span className="text-[10px] text-amber-300">{risk}</span>
                        </div>
                    ))}
                    {breakdown.risks.length > 3 && (
                        <span className="text-[10px] text-slate-500">+{breakdown.risks.length - 3} more</span>
                    )}
                </div>
            </div>
        </div>
    );
};
