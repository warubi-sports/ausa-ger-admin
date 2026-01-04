/**
 * ReadinessWidget - Premium Stats Overview
 *
 * Beautiful, modern cards showing athlete readiness status
 * with subtle animations and refined visual design.
 */

import React, { useMemo } from 'react';
import { Athlete } from './types';
import { calculateDataHealth } from './DataHealthRing';
import { CheckCircle2, Clock, AlertCircle, Sparkles, ArrowRight, TrendingUp } from 'lucide-react';

interface ReadinessWidgetProps {
    athletes: Athlete[];
    activeFilter: 'All' | 'Ready' | 'Almost' | 'Incomplete';
    onFilterChange: (filter: 'All' | 'Ready' | 'Almost' | 'Incomplete') => void;
    onQuickFix: (athleteId: string, fieldId: string) => void;
}

export const ReadinessWidget: React.FC<ReadinessWidgetProps> = ({
    athletes,
    activeFilter,
    onFilterChange,
    onQuickFix
}) => {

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
                if (health.score >= 65 && health.missing.length > 0 && health.missing.length <= 2) {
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

        return data;
    }, [athletes]);

    const total = stats.ready + stats.almost + stats.incomplete;

    return (
        <div className="grid grid-cols-4 gap-3">
            {/* Ready Card */}
            <StatCard
                label="Ready"
                count={stats.ready}
                total={total}
                icon={CheckCircle2}
                color="emerald"
                isActive={activeFilter === 'Ready'}
                onClick={() => onFilterChange(activeFilter === 'Ready' ? 'All' : 'Ready')}
            />

            {/* Almost There Card */}
            <StatCard
                label="Almost"
                count={stats.almost}
                total={total}
                icon={Clock}
                color="amber"
                isActive={activeFilter === 'Almost'}
                onClick={() => onFilterChange(activeFilter === 'Almost' ? 'All' : 'Almost')}
            />

            {/* Needs Work Card */}
            <StatCard
                label="Needs Work"
                count={stats.incomplete}
                total={total}
                icon={AlertCircle}
                color="rose"
                isActive={activeFilter === 'Incomplete'}
                onClick={() => onFilterChange(activeFilter === 'Incomplete' ? 'All' : 'Incomplete')}
            />

            {/* Quick Wins Card */}
            <QuickWinsCard
                quickFixes={stats.quickFixes}
                onQuickFix={onQuickFix}
            />
        </div>
    );
};

/* ============================================
   StatCard - Individual Metric Card
   ============================================ */
interface StatCardProps {
    label: string;
    count: number;
    total: number;
    icon: React.FC<{ size?: number; className?: string }>;
    color: 'emerald' | 'amber' | 'rose';
    isActive: boolean;
    onClick: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
    label,
    count,
    total,
    icon: Icon,
    color,
    isActive,
    onClick,
}) => {
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

    const colorStyles = {
        emerald: {
            bg: isActive ? 'bg-emerald-500/[0.08]' : 'bg-slate-800/40',
            border: isActive ? 'border-emerald-500/30' : 'border-slate-700/50',
            text: isActive ? 'text-emerald-400' : 'text-slate-400',
            icon: isActive ? 'text-emerald-400' : 'text-slate-500',
            bar: 'bg-emerald-500',
            glow: isActive ? 'shadow-emerald-500/10' : '',
        },
        amber: {
            bg: isActive ? 'bg-amber-500/[0.08]' : 'bg-slate-800/40',
            border: isActive ? 'border-amber-500/30' : 'border-slate-700/50',
            text: isActive ? 'text-amber-400' : 'text-slate-400',
            icon: isActive ? 'text-amber-400' : 'text-slate-500',
            bar: 'bg-amber-500',
            glow: isActive ? 'shadow-amber-500/10' : '',
        },
        rose: {
            bg: isActive ? 'bg-rose-500/[0.08]' : 'bg-slate-800/40',
            border: isActive ? 'border-rose-500/30' : 'border-slate-700/50',
            text: isActive ? 'text-rose-400' : 'text-slate-400',
            icon: isActive ? 'text-rose-400' : 'text-slate-500',
            bar: 'bg-rose-500',
            glow: isActive ? 'shadow-rose-500/10' : '',
        },
    }[color];

    return (
        <button
            onClick={onClick}
            className={`
                group relative overflow-hidden
                px-5 py-4 rounded-xl border
                transition-all duration-300 ease-out
                hover:border-slate-600 hover:bg-slate-800/60
                ${colorStyles.bg} ${colorStyles.border} ${colorStyles.glow}
                ${isActive ? 'shadow-lg' : ''}
            `}
        >
            {/* Content */}
            <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="text-left">
                    <div className={`text-[11px] font-semibold uppercase tracking-wider mb-1.5 transition-colors ${colorStyles.text}`}>
                        {label}
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-white tabular-nums">{count}</span>
                        <span className="text-xs text-slate-500 font-medium">{percentage}%</span>
                    </div>
                </div>
                <Icon size={22} className={`transition-colors ${colorStyles.icon}`} />
            </div>

            {/* Progress Bar */}
            <div className="mt-4 h-1 bg-slate-700/50 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all duration-500 ${colorStyles.bar}`}
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </button>
    );
};

/* ============================================
   QuickWinsCard - Actionable Items
   ============================================ */
interface QuickWinsCardProps {
    quickFixes: { athlete: Athlete; missingField: string; label: string }[];
    onQuickFix: (athleteId: string, fieldId: string) => void;
}

const QuickWinsCard: React.FC<QuickWinsCardProps> = ({ quickFixes, onQuickFix }) => {
    return (
        <div className="relative overflow-hidden bg-slate-800/40 border border-slate-700/50 rounded-xl px-5 py-4 flex flex-col">
            {/* Header */}
            <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} className="text-indigo-400" />
                <span className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider">
                    Quick Wins
                </span>
                <span className="ml-auto text-sm text-slate-400 font-medium tabular-nums">
                    {quickFixes.length}
                </span>
            </div>

            {/* List */}
            <div className="flex-1 space-y-1.5 overflow-y-auto custom-scrollbar">
                {quickFixes.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-xs text-slate-500 py-2">
                        <TrendingUp size={14} className="mr-1.5 opacity-50" />
                        All caught up
                    </div>
                ) : (
                    quickFixes.slice(0, 2).map((item, i) => (
                        <div
                            key={i}
                            className="group flex items-center gap-2 p-2 rounded-lg bg-slate-900/40 border border-slate-700/30 hover:border-slate-600/50 transition-all"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-slate-300 truncate">
                                    {item.athlete.fullName}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                    Add {item.label}
                                </div>
                            </div>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onQuickFix(item.athlete.id, item.missingField);
                                }}
                                className="shrink-0 p-1 rounded text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 transition-all"
                            >
                                <ArrowRight size={12} />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};
