/**
 * DataViewToolbar - Premium Tab Navigation
 *
 * Clean, modern toolbar with elegant cohort tabs
 * and contextual view controls.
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
        <div className="pt-3 pb-2 flex justify-between items-center shrink-0">
            {/* Cohort Tabs - Pill Style */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-800/40 border border-slate-700/40">
                <CohortTab
                    label="2026"
                    value="2026"
                    isActive={activeCohort === '2026'}
                    color="indigo"
                    onClick={() => onCohortChange('2026')}
                />
                <CohortTab
                    label="2025"
                    value="2025"
                    isActive={activeCohort === '2025'}
                    color="emerald"
                    onClick={() => onCohortChange('2025')}
                />
                <CohortTab
                    label="Historic"
                    value="Historic"
                    isActive={activeCohort === 'Historic'}
                    color="amber"
                    onClick={() => onCohortChange('Historic')}
                />
            </div>

            {/* Right Side Controls */}
            <div className="flex items-center gap-3">
                {/* Keyboard Hints - Subtle */}
                <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-500">
                    <Info size={12} className="opacity-50" />
                    <span>Double-click to edit</span>
                    <span className="text-slate-700">•</span>
                    <span>Shift+Click to multi-sort</span>
                </div>

                {/* View Toggle */}
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                    <button
                        onClick={() => !isGroupedByStatus && onToggleGrouping()}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${
                            !isGroupedByStatus
                                ? 'bg-slate-700/80 text-white shadow-sm'
                                : 'text-slate-500 hover:text-slate-300'
                        }`}
                    >
                        <LayoutList size={13} />
                        List
                    </button>
                    <button
                        onClick={() => isGroupedByStatus && onToggleGrouping()}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${
                            isGroupedByStatus
                                ? 'bg-slate-700/80 text-white shadow-sm'
                                : 'text-slate-500 hover:text-slate-300'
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
   CohortTab - Individual Tab Button
   ============================================ */
interface CohortTabProps {
    label: string;
    value: Cohort;
    isActive: boolean;
    color: 'indigo' | 'emerald' | 'amber';
    onClick: () => void;
}

const CohortTab: React.FC<CohortTabProps> = ({
    label,
    isActive,
    color,
    onClick,
}) => {
    const colorStyles = {
        indigo: {
            active: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
            inactive: 'text-slate-400 hover:text-slate-200 border-transparent',
        },
        emerald: {
            active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
            inactive: 'text-slate-400 hover:text-slate-200 border-transparent',
        },
        amber: {
            active: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
            inactive: 'text-slate-400 hover:text-slate-200 border-transparent',
        },
    }[color];

    return (
        <button
            onClick={onClick}
            className={`
                px-4 py-1.5 rounded-lg text-sm font-medium
                border transition-all duration-200
                ${isActive ? colorStyles.active : colorStyles.inactive}
            `}
        >
            {label}
        </button>
    );
};
