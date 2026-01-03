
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

        // Map colors to Tailwind classes with enhanced visual treatments
        const colorMap: Record<string, {
            bg: string,
            border: string,
            text: string,
            iconBg: string,
            iconText: string,
            shadow: string,
            countColor: string
        }> = {
            emerald: {
                bg: isActive ? 'bg-gradient-to-br from-emerald-500/15 to-emerald-600/5' : 'bg-slate-900/60',
                border: isActive ? 'border-emerald-500/40' : 'border-slate-800',
                text: isActive ? 'text-emerald-400' : 'text-slate-500',
                iconBg: isActive ? 'bg-emerald-500/20' : 'bg-slate-800',
                iconText: isActive ? 'text-emerald-400' : 'text-slate-500',
                shadow: isActive ? 'shadow-lg shadow-emerald-500/10' : 'shadow-sm',
                countColor: isActive ? 'text-emerald-50' : 'text-slate-200'
            },
            amber: {
                bg: isActive ? 'bg-gradient-to-br from-amber-500/15 to-amber-600/5' : 'bg-slate-900/60',
                border: isActive ? 'border-amber-500/40' : 'border-slate-800',
                text: isActive ? 'text-amber-400' : 'text-slate-500',
                iconBg: isActive ? 'bg-amber-500/20' : 'bg-slate-800',
                iconText: isActive ? 'text-amber-400' : 'text-slate-500',
                shadow: isActive ? 'shadow-lg shadow-amber-500/10' : 'shadow-sm',
                countColor: isActive ? 'text-amber-50' : 'text-slate-200'
            },
            red: {
                bg: isActive ? 'bg-gradient-to-br from-red-500/15 to-red-600/5' : 'bg-slate-900/60',
                border: isActive ? 'border-red-500/40' : 'border-slate-800',
                text: isActive ? 'text-red-400' : 'text-slate-500',
                iconBg: isActive ? 'bg-red-500/20' : 'bg-slate-800',
                iconText: isActive ? 'text-red-400' : 'text-slate-500',
                shadow: isActive ? 'shadow-lg shadow-red-500/10' : 'shadow-sm',
                countColor: isActive ? 'text-red-50' : 'text-slate-200'
            }
        };

        const colors = colorMap[color] || colorMap.emerald;

        return (
            <button
                onClick={() => onFilterChange(isActive ? 'All' : filterKey)}
                className={`relative flex-1 flex items-center justify-between px-5 py-4 rounded-xl border transition-all duration-300 group text-left overflow-hidden
                    ${colors.bg} ${colors.border} ${colors.shadow}
                    hover:border-slate-600 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.98]`}
            >
                {/* Subtle top highlight */}
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />

                <div className="relative z-10">
                    <div className={`text-xs font-semibold uppercase tracking-wider leading-none mb-2.5 transition-colors ${colors.text}`}>
                        {label}
                    </div>
                    <div className={`text-3xl font-bold tracking-tight ${colors.countColor}`}>{count}</div>
                </div>
                <div className={`relative z-10 w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200 ${colors.iconBg} group-hover:scale-105`}>
                    <Icon size={22} className={`transition-colors ${colors.iconText}`} strokeWidth={2.5} />
                </div>
            </button>
        )
    };

    return (
        <div className="grid grid-cols-4 gap-3">
            <Card label="Ready to Promote" count={stats.ready} color="emerald" filterKey="Ready" icon={CheckCircle} />
            <Card label="Almost There" count={stats.almost} color="amber" filterKey="Almost" icon={AlertTriangle} />
            <Card label="Needs Work" count={stats.incomplete} color="red" filterKey="Incomplete" icon={AlertCircle} />

            {/* Quick Wins Card - Matching visual treatment */}
            <div className="relative bg-slate-900/60 border border-slate-800 rounded-xl px-5 py-4 flex flex-col h-full overflow-hidden shadow-sm">
                {/* Subtle top highlight */}
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />

                <h4 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider leading-none mb-3 flex items-center gap-2 relative z-10">
                    <SparklesIcon size={14} /> Quick Wins
                    <span className="ml-auto text-slate-500 font-normal normal-case text-[11px]">{stats.quickFixes.length} available</span>
                </h4>

                <div className="flex-1 overflow-y-auto custom-scrollbar -mr-2 pr-2 space-y-1.5 relative z-10">
                    {stats.quickFixes.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-slate-600">
                            All profiles are optimized!
                        </div>
                    ) : (
                        stats.quickFixes.slice(0, 3).map((item, i) => (
                            <div key={i} className="flex items-center justify-between p-2 bg-slate-800/40 rounded-lg border border-slate-700/40 hover:border-indigo-500/30 hover:bg-slate-800/60 transition-all group">
                                <div className="min-w-0 flex-1 mr-2">
                                    <div className="text-xs font-medium text-slate-300 truncate leading-tight">{item.athlete.fullName}</div>
                                    <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                                        Add <span className="text-indigo-400 font-medium">{item.label}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onQuickFix(item.athlete.id, item.missingField); }}
                                    className="shrink-0 bg-slate-700/60 hover:bg-indigo-500/20 text-slate-500 hover:text-indigo-400 p-1.5 rounded-md transition-all hover:-translate-y-px hover:shadow-md active:translate-y-0 active:scale-95"
                                    title="Fix Now"
                                >
                                    <ArrowRight size={12} />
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
