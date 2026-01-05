/**
 * DataViewToolbar - FM-Style Tab Navigation
 *
 * Clean Football Manager-inspired toolbar with cohort tabs
 * and view controls using FM color palette.
 */

import React from 'react';
import { LayoutList, Columns3, Info } from 'lucide-react';
import { Cohort } from '../../types';

interface DataViewToolbarProps {
    activeCohort: Cohort;
    isGroupedByStatus: boolean;
    onCohortChange: (cohort: Cohort) => void;
    onToggleGrouping: () => void;
}

export const DataViewToolbar: React.FC<DataViewToolbarProps> = ({
    activeCohort,
    isGroupedByStatus,
    onCohortChange,
    onToggleGrouping,
}) => {
    return (
        <div className="pt-4 pb-3 flex justify-between items-center shrink-0">
            {/* Cohort Tabs - FM Style */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)]">
                <CohortTab
                    label="2026"
                    value="2026"
                    isActive={activeCohort === '2026'}
                    onClick={() => onCohortChange('2026')}
                />
                <CohortTab
                    label="2025"
                    value="2025"
                    isActive={activeCohort === '2025'}
                    onClick={() => onCohortChange('2025')}
                />
                <CohortTab
                    label="Historic"
                    value="Historic"
                    isActive={activeCohort === 'Historic'}
                    onClick={() => onCohortChange('Historic')}
                />
            </div>

            {/* Right Side Controls */}
            <div className="flex items-center gap-4">
                {/* Keyboard Hints - FM muted style */}
                <div className="hidden lg:flex items-center gap-2 text-[10px] text-slate-600">
                    <Info size={11} className="opacity-60" />
                    <span>Double-click to edit</span>
                    <span className="opacity-30">|</span>
                    <span>Shift+Click to multi-sort</span>
                </div>

                {/* View Toggle - FM style */}
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)]">
                    <button
                        onClick={() => !isGroupedByStatus && onToggleGrouping()}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all ${
                            !isGroupedByStatus
                                ? 'bg-[var(--fm-pink-dim)] text-[var(--fm-pink)] border border-[var(--fm-pink)]/30'
                                : 'text-slate-500 hover:text-slate-300 border border-transparent'
                        }`}
                    >
                        <LayoutList size={13} />
                        List
                    </button>
                    <button
                        onClick={() => isGroupedByStatus && onToggleGrouping()}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all ${
                            isGroupedByStatus
                                ? 'bg-[var(--fm-pink-dim)] text-[var(--fm-pink)] border border-[var(--fm-pink)]/30'
                                : 'text-slate-500 hover:text-slate-300 border border-transparent'
                        }`}
                    >
                        <Columns3 size={13} />
                        Pipeline
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ============================================
   CohortTab - FM-Style Tab Button
   ============================================ */
interface CohortTabProps {
    label: string;
    value: Cohort;
    isActive: boolean;
    onClick: () => void;
}

const CohortTab: React.FC<CohortTabProps> = ({
    label,
    isActive,
    onClick,
}) => {
    return (
        <button
            onClick={onClick}
            className={`
                px-4 py-1.5 rounded text-xs font-medium
                border transition-all
                ${isActive
                    ? 'bg-[var(--fm-pink-dim)] text-[var(--fm-pink)] border-[var(--fm-pink)]/30'
                    : 'text-slate-500 hover:text-slate-300 border-transparent'
                }
            `}
        >
            {label}
        </button>
    );
};
