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
        <div className="grid grid-cols-4 gap-6">
            {/* Ready Card */}
            <StatCard
                label="Ready"
                count={stats.ready}
                total={total}
                icon={CheckCircle2}
                color="emerald"
                isActive={activeFilter === 'Ready'}
                onClick={() => onFilterChange(activeFilter === 'Ready' ? 'All' : 'Ready')}
                animationDelay={50}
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
                animationDelay={100}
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
                animationDelay={150}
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
    animationDelay?: number;
}

const StatCard: React.FC<StatCardProps> = ({
    label,
    count,
    total,
    icon: Icon,
    color,
    isActive,
    onClick,
    animationDelay = 0,
}) => {
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

    const colorStyles = {
        emerald: {
            iconBg: 'bg-emerald-500/10',
            iconColor: 'text-emerald-400',
            bar: 'bg-emerald-500',
            barBg: 'bg-emerald-500/20',
            activeBorder: 'border-emerald-500/40',
            activeRing: 'ring-emerald-500/20',
        },
        amber: {
            iconBg: 'bg-amber-500/10',
            iconColor: 'text-amber-400',
            bar: 'bg-amber-500',
            barBg: 'bg-amber-500/20',
            activeBorder: 'border-amber-500/40',
            activeRing: 'ring-amber-500/20',
        },
        rose: {
            iconBg: 'bg-rose-500/10',
            iconColor: 'text-rose-400',
            bar: 'bg-rose-500',
            barBg: 'bg-rose-500/20',
            activeBorder: 'border-rose-500/40',
            activeRing: 'ring-rose-500/20',
        },
    }[color];

    return (
        <button
            onClick={onClick}
            className={`
                group relative overflow-hidden text-left
                px-5 py-4 rounded-xl
                bg-slate-800/30 backdrop-blur-sm
                border transition-all duration-200
                hover:bg-slate-800/50 hover:translate-y-[-2px]
                shadow-[0_2px_8px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.03)]
                hover:shadow-[0_4px_16px_rgba(0,0,0,0.4),0_8px_24px_rgba(0,0,0,0.25)]
                animate-[slideUp_0.4s_ease-out_backwards]
                ${isActive
                    ? `${colorStyles.activeBorder} ring-2 ${colorStyles.activeRing}`
                    : 'border-slate-700/40 hover:border-slate-600/60'
                }
            `}
            style={{ animationDelay: `${animationDelay}ms` }}
        >
            {/* Top row: Icon + Percentage */}
            <div className="flex items-center justify-between mb-4">
                <div className={`p-2.5 rounded-lg ${colorStyles.iconBg}`}>
                    <Icon size={18} className={colorStyles.iconColor} />
                </div>
                <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {percentage}%
                </span>
            </div>

            {/* Count */}
            <div className="text-2xl font-bold text-white tabular-nums mb-1">
                {count}
            </div>

            {/* Label */}
            <div className="text-xs font-medium text-slate-400 mb-4">
                {label}
            </div>

            {/* Progress Bar */}
            <div className={`h-1.5 rounded-full overflow-hidden ${colorStyles.barBg}`}>
                <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${colorStyles.bar}`}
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
        <div
            className="relative overflow-hidden bg-slate-800/30 backdrop-blur-sm border border-slate-700/40 rounded-xl px-5 py-4 flex flex-col shadow-[0_2px_8px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.03)] animate-[slideUp_0.4s_ease-out_backwards]"
            style={{ animationDelay: '200ms' }}
        >
            {/* Top row: Icon + Count */}
            <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-indigo-500/10">
                    <Sparkles size={18} className="text-indigo-400" />
                </div>
                <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {quickFixes.length}
                </span>
            </div>

            {/* Title */}
            <div className="text-xs font-medium text-slate-400 mb-4">
                Quick Wins
            </div>

            {/* Content */}
            <div className="flex-1">
                {quickFixes.length === 0 ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        <TrendingUp size={14} className="text-emerald-500/60" />
                        <span>All caught up</span>
                    </div>
                ) : (
                    <div className="space-y-1.5">
                        {quickFixes.slice(0, 2).map((item, i) => (
                            <div
                                key={i}
                                className="group flex items-center gap-2 p-2 rounded-lg bg-slate-900/30 hover:bg-slate-900/50 transition-colors cursor-pointer"
                                onClick={() => onQuickFix(item.athlete.id, item.missingField)}
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="text-xs font-medium text-slate-300 truncate">
                                        {item.athlete.fullName}
                                    </div>
                                    <div className="text-[10px] text-slate-500">
                                        Add {item.label}
                                    </div>
                                </div>
                                <ArrowRight size={12} className="text-slate-600 group-hover:text-indigo-400 transition-colors shrink-0" />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
