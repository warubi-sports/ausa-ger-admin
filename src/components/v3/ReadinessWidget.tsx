/**
 * ReadinessWidget - FM-Style Stats Overview
 *
 * Clean, Football Manager-inspired stat panels with minimal
 * styling and clear visual hierarchy.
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
        <div className="grid grid-cols-4 gap-4">
            {/* Ready Card */}
            <StatCard
                label="Ready"
                count={stats.ready}
                total={total}
                icon={CheckCircle2}
                color="cyan"
                isActive={activeFilter === 'Ready'}
                onClick={() => onFilterChange(activeFilter === 'Ready' ? 'All' : 'Ready')}
            />

            {/* Almost There Card */}
            <StatCard
                label="Almost"
                count={stats.almost}
                total={total}
                icon={Clock}
                color="yellow"
                isActive={activeFilter === 'Almost'}
                onClick={() => onFilterChange(activeFilter === 'Almost' ? 'All' : 'Almost')}
            />

            {/* Needs Work Card */}
            <StatCard
                label="Needs Work"
                count={stats.incomplete}
                total={total}
                icon={AlertCircle}
                color="red"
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
   StatCard - FM-Style Metric Panel
   ============================================ */
interface StatCardProps {
    label: string;
    count: number;
    total: number;
    icon: React.FC<{ size?: number; className?: string }>;
    color: 'cyan' | 'yellow' | 'red';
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

    // FM color palette
    const colorStyles = {
        cyan: {
            accent: 'var(--fm-cyan)',
            bar: 'bg-[var(--fm-cyan)]',
            text: 'text-[var(--fm-cyan)]',
        },
        yellow: {
            accent: 'var(--fm-yellow)',
            bar: 'bg-[var(--fm-yellow)]',
            text: 'text-[var(--fm-yellow)]',
        },
        red: {
            accent: 'var(--fm-red)',
            bar: 'bg-[var(--fm-red)]',
            text: 'text-[var(--fm-red)]',
        },
    }[color];

    return (
        <button
            onClick={onClick}
            className={`
                group text-left
                px-4 py-3.5 rounded-lg
                bg-[var(--fm-bg-secondary)]
                border transition-all duration-150
                hover:bg-[var(--fm-bg-tertiary)]
                ${isActive
                    ? 'border-[var(--fm-pink)] ring-1 ring-[var(--fm-pink)]/30'
                    : 'border-[var(--fm-border)] hover:border-slate-600'
                }
            `}
        >
            {/* Header row: Label + Icon */}
            <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    {label}
                </span>
                <Icon size={14} className={`${colorStyles.text} opacity-80`} />
            </div>

            {/* Count - Large */}
            <div className={`text-3xl font-bold tabular-nums mb-1 ${colorStyles.text}`}>
                {count}
            </div>

            {/* Percentage */}
            <div className="text-[10px] text-slate-500 mb-3">
                {percentage}% of total
            </div>

            {/* Progress Bar - FM style thin */}
            <div className="h-1 rounded-full overflow-hidden bg-[var(--fm-bg-tertiary)]">
                <div
                    className={`h-full rounded-full transition-all duration-300 ${colorStyles.bar}`}
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </button>
    );
};

/* ============================================
   QuickWinsCard - FM-Style Action Panel
   ============================================ */
interface QuickWinsCardProps {
    quickFixes: { athlete: Athlete; missingField: string; label: string }[];
    onQuickFix: (athleteId: string, fieldId: string) => void;
}

const QuickWinsCard: React.FC<QuickWinsCardProps> = ({ quickFixes, onQuickFix }) => {
    return (
        <div className="bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg px-4 py-3.5 flex flex-col">
            {/* Header row: Label + Icon */}
            <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Quick Wins
                </span>
                <Sparkles size={14} className="text-[var(--fm-pink)] opacity-80" />
            </div>

            {/* Count */}
            <div className="text-3xl font-bold tabular-nums mb-1 text-[var(--fm-pink)]">
                {quickFixes.length}
            </div>

            {/* Subtitle */}
            <div className="text-[10px] text-slate-500 mb-3">
                {quickFixes.length === 0 ? 'All caught up!' : 'athletes to fix'}
            </div>

            {/* Quick action items */}
            <div className="flex-1 space-y-1">
                {quickFixes.slice(0, 2).map((item, i) => (
                    <button
                        key={i}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded bg-[var(--fm-bg-tertiary)] hover:bg-[var(--fm-bg-primary)] border border-transparent hover:border-[var(--fm-pink)]/30 transition-all text-left"
                        onClick={() => onQuickFix(item.athlete.id, item.missingField)}
                    >
                        <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-medium text-slate-300 truncate">
                                {item.athlete.fullName}
                            </div>
                            <div className="text-[9px] text-slate-500">
                                + {item.label}
                            </div>
                        </div>
                        <ArrowRight size={10} className="text-slate-600 shrink-0" />
                    </button>
                ))}
            </div>
        </div>
    );
};
