/**
 * ReadinessWidget - FM-Style Stats Overview
 *
 * Clean, Football Manager-inspired stat panels using widget__* CSS system.
 * All spacing via CSS variables for consistency.
 */

import React, { useMemo } from 'react';
import { Athlete } from './types';
import { calculateDataHealth } from './DataHealthRing';
import { CheckCircle2, Clock, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';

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
        <div className="widget__grid">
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

    return (
        <button
            onClick={onClick}
            className={`widget__card ${isActive ? 'widget__card--active' : ''}`}
        >
            {/* Header row: Label + Icon */}
            <div className="widget__header">
                <span className="widget__label">{label}</span>
                <Icon size={16} className={`widget__icon widget__icon--${color}`} />
            </div>

            {/* Count - Large */}
            <div className={`widget__value widget__value--${color}`}>
                {count}
            </div>

            {/* Percentage */}
            <div className="widget__subtitle">
                {percentage}% of total
            </div>

            {/* Progress Bar */}
            <div className="widget__progress">
                <div
                    className={`widget__progress-bar widget__progress-bar--${color}`}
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
        <div className="widget__card">
            {/* Header row: Label + Icon */}
            <div className="widget__header">
                <span className="widget__label">Quick Wins</span>
                <Sparkles size={16} className="widget__icon widget__icon--pink" />
            </div>

            {/* Count */}
            <div className="widget__value widget__value--pink">
                {quickFixes.length}
            </div>

            {/* Subtitle */}
            <div className="widget__subtitle">
                {quickFixes.length === 0 ? 'All caught up!' : 'athletes to fix'}
            </div>

            {/* Quick action items */}
            <div className="widget__actions">
                {quickFixes.slice(0, 2).map((item, i) => (
                    <button
                        key={i}
                        className="widget__action"
                        onClick={() => onQuickFix(item.athlete.id, item.missingField)}
                    >
                        <div className="widget__action-content">
                            <div className="widget__action-name">
                                {item.athlete.fullName}
                            </div>
                            <div className="widget__action-hint">
                                + {item.label}
                            </div>
                        </div>
                        <ArrowRight size={12} className="widget__action-arrow" />
                    </button>
                ))}
            </div>
        </div>
    );
};
