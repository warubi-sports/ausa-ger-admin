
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
        // Filter for "Alumni" logic: 
        // 1. Status is 'Placed' 
        // 2. OR Cohort is 'Historic'
        // 3. Exclude self
        const candidates = allAthletes.filter(a => 
            (a.status === 'Placed' || a.cohort === 'Historic') && a.id !== athlete.id
        );

        if (candidates.length === 0) return null;

        // Calculate scores
        const scoredCandidates = candidates.map(c => ({
            ...c,
            similarity: calculateSimilarity(athlete, c)
        }));

        // Sort by similarity descending
        scoredCandidates.sort((a, b) => b.similarity - a.similarity);

        // Return best match
        return scoredCandidates[0];

    }, [athlete, allAthletes]);

    if (!comparable || comparable.similarity < 50) {
        return (
            <div className="bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg p-5 relative overflow-hidden h-full flex items-center justify-center text-center">
                 <div className="text-slate-500 text-xs">
                     <AlertCircle className="mx-auto mb-2 opacity-50" size={24}/>
                     No historic matches found yet.
                 </div>
            </div>
        )
    }

    return (
        <div className="bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg p-5 relative overflow-hidden group h-full flex flex-col justify-between">
            <div className="absolute top-0 right-0 p-3 opacity-5">
                <Trophy size={60} />
            </div>

            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <TrendingUp size={14} className="text-[var(--fm-pink)]"/> Comparable Alumni
            </h4>

            <div className="flex items-center justify-between">
                <div>
                    <div className="text-white font-bold text-lg truncate max-w-[220px]">{comparable.fullName}</div>
                    <div className="text-xs text-slate-400">
                        {comparable.commitment ? comparable.commitment.university : 'Placed Athlete'}
                        <span className="opacity-50 mx-1">•</span>
                        {comparable.cohort}
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-2xl font-bold text-[var(--fm-cyan)]">{comparable.similarity}%</div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Match</div>
                </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[var(--fm-border)] flex items-center justify-between text-xs">
                <span className="text-slate-400 italic truncate max-w-[160px]">
                    "{comparable.scores.notes.substring(0, 40)}..."
                </span>
                <button
                    onClick={() => onViewComparison?.(athlete.id, comparable.id)}
                    className="text-[var(--fm-pink)] hover:text-white flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                    View Comp <ArrowRight size={12}/>
                </button>
            </div>
        </div>
    );
};
