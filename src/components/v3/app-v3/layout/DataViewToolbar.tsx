/**
 * DataViewToolbar - Toolbar above the athlete table
 *
 * Contains:
 * - Cohort tabs (2025, 2026, Historic)
 * - View mode toggle (List/Pipeline)
 * - Keyboard shortcut hints
 */

import React from 'react';
import { List, AlignJustify } from 'lucide-react';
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
        <div className="pt-4 mb-4 flex justify-between items-end shrink-0">
            {/* Cohort Tabs */}
            <div className="flex">
                <CohortTab
                    label="2026 Season"
                    value="2026"
                    isActive={activeCohort === '2026'}
                    onClick={() => onCohortChange('2026')}
                />
                <CohortTab
                    label="2025 Season"
                    value="2025"
                    isActive={activeCohort === '2025'}
                    onClick={() => onCohortChange('2025')}
                />
                <CohortTab
                    label="Historical Data"
                    value="Historic"
                    isActive={activeCohort === 'Historic'}
                    isHistoric
                    onClick={() => onCohortChange('Historic')}
                />
            </div>

            {/* Right Side Controls */}
            <div className="flex items-center gap-3">
                {/* Keyboard Hints */}
                <div className="text-xs text-slate-600 flex items-center gap-2 px-3 py-1.5 rounded-md bg-slate-900/30">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/60" />
                    Double-click to edit • Shift+Click to multi-sort
                </div>

                {/* View Toggle */}
                <button
                    onClick={onToggleGrouping}
                    className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-md border transition-all duration-200 ${
                        !isGroupedByStatus
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25'
                            : 'bg-slate-900/50 text-slate-500 border-slate-800 hover:bg-slate-800/80 hover:text-slate-400'
                    }`}
                >
                    {isGroupedByStatus ? <AlignJustify size={14} /> : <List size={14} />}
                    {isGroupedByStatus ? 'Pipeline View' : 'List View'}
                </button>
            </div>
        </div>
    );
};

// --- Sub-component ---
interface CohortTabProps {
    label: string;
    value: Cohort;
    isActive: boolean;
    isHistoric?: boolean;
    onClick: () => void;
}

const CohortTab: React.FC<CohortTabProps> = ({
    label,
    value,
    isActive,
    isHistoric = false,
    onClick,
}) => (
    <button
        onClick={onClick}
        className={`px-5 py-3 font-medium text-sm transition-all duration-200 border-b-2 ${
            isActive
                ? isHistoric
                    ? 'border-amber-500 text-amber-400'
                    : 'border-indigo-500 text-white'
                : 'border-transparent text-slate-500 hover:text-slate-300'
        }`}
    >
        {label}
    </button>
);
