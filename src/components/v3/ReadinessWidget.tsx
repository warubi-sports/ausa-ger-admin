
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
        return (
            <button 
                onClick={() => onFilterChange(isActive ? 'All' : filterKey)}
                className={`flex-1 flex items-center justify-between p-4 rounded-xl border transition-all duration-200 group text-left ${
                    isActive 
                    ? `bg-${color}-500/10 border-${color}-500 ring-1 ring-${color}-500/50` 
                    : `bg-slate-900 border-slate-800 hover:border-${color}-500/50 hover:bg-slate-800`
                }`}
            >
                <div>
                    <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${isActive ? `text-${color}-400` : 'text-slate-500 group-hover:text-slate-400'}`}>
                        {label}
                    </div>
                    <div className="text-2xl font-black text-white">{count}</div>
                </div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isActive ? `bg-${color}-500 text-white` : `bg-slate-950 text-${color}-500 border border-slate-800`}`}>
                    <Icon size={20} />
                </div>
            </button>
        )
    };

    return (
        <div className="grid grid-cols-4 gap-6 mb-6">
            <Card label="Ready to Promote" count={stats.ready} color="emerald" filterKey="Ready" icon={CheckCircle} />
            <Card label="Almost There" count={stats.almost} color="yellow" filterKey="Almost" icon={AlertTriangle} />
            <Card label="Needs Work" count={stats.incomplete} color="red" filterKey="Incomplete" icon={AlertCircle} />
            
            {/* Quick Fix List */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-full relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-500/10 blur-xl rounded-full"></div>
                <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-3 flex items-center gap-2 relative z-10">
                    <SparklesIcon size={12} /> Quick Wins ({stats.quickFixes.length})
                </h4>
                
                <div className="flex-1 overflow-y-auto custom-scrollbar -mr-2 pr-2 space-y-2 relative z-10">
                    {stats.quickFixes.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">
                            No quick fixes available.
                        </div>
                    ) : (
                        stats.quickFixes.slice(0, 3).map((item, i) => (
                            <div key={i} className="flex items-center justify-between p-2 bg-slate-950/50 rounded-lg border border-slate-800/50 hover:border-indigo-500/30 transition-colors">
                                <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-300 truncate">{item.athlete.fullName}</div>
                                    <div className="text-[10px] text-red-400 flex items-center gap-1">
                                        Missing {item.label}
                                    </div>
                                </div>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); onQuickFix(item.athlete.id, item.missingField); }}
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white p-1.5 rounded transition-colors"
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
