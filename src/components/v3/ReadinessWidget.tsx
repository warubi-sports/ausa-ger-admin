
import React, { useMemo } from 'react';
import { Athlete } from './types';
import { calculateDataHealth, ReadinessData, HealthItem } from './DataHealthRing';
import { CheckCircle, AlertTriangle, AlertCircle, ArrowRight, X, Filter } from 'lucide-react';

interface ReadinessWidgetProps {
    athletes: Athlete[];
    activeFilter: 'All' | 'Ready' | 'Almost' | 'Incomplete';
    onFilterChange: (filter: 'All' | 'Ready' | 'Almost' | 'Incomplete') => void;
    onQuickFix: (athleteId: string, fieldId: string) => void;
}

export const ReadinessWidget: React.FC<ReadinessWidgetProps> = ({ athletes, activeFilter, onFilterChange, onQuickFix }) => {
    
    // 1. Calculate Stats across entire fleet
    const stats = useMemo(() => {
        const data = {
            ready: 0,
            almost: 0,
            incomplete: 0,
            quickFixes: [] as { athlete: Athlete, missingField: string, label: string }[]
        };

        athletes.forEach(a => {
            const health = calculateDataHealth(a);
            if (health.status === 'Ready') data.ready++;
            else if (health.status === 'Almost') {
                data.almost++;
                // Identify Quick Fix Candidates (Score > 65 and missing <= 2 items)
                if (health.score >= 65 && health.missing.length > 0 && health.missing.length <= 2) {
                     // Prioritize Critical
                     const fix = health.missing.find(m => m.category === 'Critical') || health.missing[0];
                     data.quickFixes.push({
                         athlete: a,
                         missingField: fix.id,
                         label: fix.label
                     });
                }
            }
            else data.incomplete++;
        });
        
        // Sort quick fixes by "impact" (closest to 80%)
        // Not strictly implemented here but implicit by filter logic
        return data;
    }, [athletes]);

    const Card = ({ label, count, color, filterKey, icon: Icon }: any) => {
        const isActive = activeFilter === filterKey;

        // Simplified color map for cleaner design
        const colorMap: Record<string, {
            border: string,
            text: string,
            iconText: string,
            countColor: string
        }> = {
            emerald: {
                border: isActive ? 'border-emerald-500/40' : 'border-slate-700',
                text: isActive ? 'text-emerald-400' : 'text-slate-500',
                iconText: isActive ? 'text-emerald-400' : 'text-slate-500',
                countColor: 'text-slate-100'
            },
            amber: {
                border: isActive ? 'border-amber-500/40' : 'border-slate-700',
                text: isActive ? 'text-amber-400' : 'text-slate-500',
                iconText: isActive ? 'text-amber-400' : 'text-slate-500',
                countColor: 'text-slate-100'
            },
            red: {
                border: isActive ? 'border-red-500/40' : 'border-slate-700',
                text: isActive ? 'text-red-400' : 'text-slate-500',
                iconText: isActive ? 'text-red-400' : 'text-slate-500',
                countColor: 'text-slate-100'
            }
        };

        const colors = colorMap[color] || colorMap.emerald;

        return (
            <button
                onClick={() => onFilterChange(isActive ? 'All' : filterKey)}
                className={`flex-1 flex items-center justify-between px-5 py-4 rounded-xl border bg-slate-800/50 transition-all duration-200 group text-left
                    ${colors.border} hover:border-slate-600`}
            >
                <div>
                    <div className={`text-xs font-semibold uppercase tracking-wider leading-none mb-2 transition-colors ${colors.text}`}>
                        {label}
                    </div>
                    <div className={`text-4xl font-bold tracking-tight ${colors.countColor}`}>{count}</div>
                </div>
                <Icon size={24} className={`transition-colors ${colors.iconText}`} strokeWidth={2} />
            </button>
        )
    };

    return (
        <div className="grid grid-cols-4 gap-4">
            <Card label="Ready to Promote" count={stats.ready} color="emerald" filterKey="Ready" icon={CheckCircle} />
            <Card label="Almost There" count={stats.almost} color="amber" filterKey="Almost" icon={AlertTriangle} />
            <Card label="Needs Work" count={stats.incomplete} color="red" filterKey="Incomplete" icon={AlertCircle} />

            {/* Quick Wins Card */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl px-5 py-4 flex flex-col h-full">
                <h4 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider leading-none mb-3 flex items-center gap-2">
                    <SparklesIcon size={14} /> Quick Wins ({stats.quickFixes.length})
                </h4>

                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
                    {stats.quickFixes.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-slate-500">
                            No quick fixes available.
                        </div>
                    ) : (
                        stats.quickFixes.slice(0, 3).map((item, i) => (
                            <div key={i} className="flex items-center justify-between p-2.5 bg-slate-900/50 rounded-lg border border-slate-700/50 hover:border-slate-600 transition-all">
                                <div className="min-w-0 flex-1 mr-3">
                                    <div className="text-sm font-medium text-slate-300 truncate">{item.athlete.fullName}</div>
                                    <div className="text-xs text-slate-500 mt-0.5">
                                        Add <span className="text-indigo-400">{item.label}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onQuickFix(item.athlete.id, item.missingField); }}
                                    className="shrink-0 text-slate-500 hover:text-indigo-400 p-1.5 rounded transition-colors"
                                    title="Fix Now"
                                >
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

const SparklesIcon = ({size}:{size:number}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
);
