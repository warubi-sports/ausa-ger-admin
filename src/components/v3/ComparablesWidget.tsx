/**
 * ComparablesWidget - FM-Style Comparable Alumni Display
 *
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
            <div className="
                rounded-lg overflow-hidden h-full
                bg-gradient-to-b from-[var(--fm-bg-secondary)] to-[var(--fm-bg-primary)]
                border border-[var(--fm-border)]
                shadow-[0_4px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)]
                flex items-center justify-center
            ">
                <div className="text-center p-6">
                    <div className="
                        w-12 h-12 mx-auto mb-3 rounded-lg
                        bg-[var(--fm-bg-header)] flex items-center justify-center
                        shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]
                    ">
                        <AlertCircle size={20} className="text-slate-600" />
                    </div>
                    <p className="text-[11px] text-slate-500">No historic matches found yet.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="
            rounded-lg overflow-hidden
            bg-gradient-to-b from-[var(--fm-bg-secondary)] to-[var(--fm-bg-primary)]
            border border-[var(--fm-border)]
            shadow-[0_4px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)]
        ">
            {/* Header */}
            <div className="
                px-6 py-4
                bg-[var(--fm-bg-header)]
                border-b border-[var(--fm-border)]
                flex items-center gap-2
            ">
                <TrendingUp size={14} className="text-[var(--fm-pink)]" />
                <h3 className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                    Comparable Alumni
                </h3>
            </div>

            {/* Content */}
            <div className="p-6">
                {/* Match Header */}
                <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex-1 min-w-0">
                        <div className="text-white font-semibold text-base truncate">
                            {comparable.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                            {comparable.commitment ? comparable.commitment.university : 'Placed Athlete'}
                            <span className="mx-1.5 opacity-50">•</span>
                            {comparable.cohort}
                        </div>
                    </div>

                    {/* Match Score */}
                    <div className="
                        text-center px-4 py-2 rounded
                        bg-[var(--fm-bg-header)]
                        border border-[var(--fm-cyan)]/30
                        shadow-[inset_0_2px_4px_rgba(0,0,0,0.3),0_0_12px_rgba(0,212,255,0.15)]
                    ">
                        <div className="text-2xl font-bold text-[var(--fm-cyan)] tabular-nums">
                            {comparable.similarity}%
                        </div>
                        <div className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">
                            Match
                        </div>
                    </div>
                </div>

                {/* Trophy Icon + Quote */}
                <div className="
                    relative bg-[var(--fm-bg-header)]/50 rounded p-4
                    border border-[var(--fm-border)]/30
                ">
                    <Trophy size={40} className="absolute right-3 top-3 text-[var(--fm-border)]/20" />
                    <p className="text-[11px] text-slate-400 italic leading-relaxed pr-12">
                        "{comparable.scores.notes?.substring(0, 100) || 'Similar profile characteristics.'}..."
                    </p>
                </div>
            </div>

            {/* Footer Action */}
            <div className="
                px-6 py-4
                bg-[var(--fm-bg-header)]/50
                border-t border-[var(--fm-border)]/50
            ">
                <button
                    onClick={() => onViewComparison?.(athlete.id, comparable.id)}
                    className="
                        w-full flex items-center justify-center gap-2
                        text-[11px] font-semibold text-[var(--fm-pink)]
                        hover:text-white transition-colors duration-200
                        py-2 rounded
                        bg-[var(--fm-pink)]/10 hover:bg-[var(--fm-pink)]/20
                        border border-[var(--fm-pink)]/25
                    "
                >
                    View Full Comparison <ArrowRight size={13} />
                </button>
            </div>
        </div>
    );
};
