/**
 * TableHeader - Column headers with sorting indicators
 *
 * Features:
 * - Sticky positioning
 * - Multi-column sort indicators with priority numbers
 * - Fixed Athlete and Action columns
 */

import React from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import {
    ColumnId,
    ALL_COLUMNS,
    SortConfig,
} from '../config/columns';

interface TableHeaderProps {
    visibleColumnIds: ColumnId[];
    sortConfigs: SortConfig[];
    onSort: (columnId: string, event: React.MouseEvent) => void;
}

export const TableHeader: React.FC<TableHeaderProps> = ({ visibleColumnIds, sortConfigs, onSort }) => (
    <thead className="bg-slate-950/95 backdrop-blur-xl text-slate-500 text-xs font-semibold uppercase tracking-wider">
        <tr>
            {/* Fixed Name Column */}
            <th
                className="sticky left-0 top-0 z-50 px-4 py-3 cursor-pointer hover:text-slate-300 transition-colors group bg-slate-950 border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)]"
                onClick={(e) => onSort('fullName', e)}
            >
                <div className="flex items-center gap-1">
                    Athlete
                    <SortIndicator sortConfigs={sortConfigs} columnKey="fullName" />
                </div>
            </th>

            {/* Dynamic Headers */}
            {visibleColumnIds.map(colId => {
                const colDef = ALL_COLUMNS.find(c => c.id === colId);
                if (!colDef) return null;

                const sortIndex = sortConfigs.findIndex(c => c.key === colId || (colId === 'scores_composite' && c.key === 'scores.athletic'));
                const isSorted = sortIndex > -1;

                return (
                    <th
                        key={colId}
                        className={`sticky top-0 z-30 bg-slate-950/95 px-4 py-3 ${colDef.width} ${colDef.sortable ? 'cursor-pointer hover:text-slate-300' : ''} transition-colors group`}
                        onClick={(e) => colDef.sortable && onSort(colId, e)}
                    >
                        <div className="flex items-center gap-1.5">
                            {colDef.label}
                            {colDef.sortable && (
                                isSorted
                                    ? sortConfigs[sortIndex].direction === 'asc' ? <ArrowUp size={12} className="text-indigo-400" /> : <ArrowDown size={12} className="text-indigo-400" />
                                    : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-40" />
                            )}
                            {sortConfigs.length > 1 && isSorted && (
                                <span className="ml-0.5 text-[10px] bg-indigo-500 text-white w-4 h-4 flex items-center justify-center rounded-full font-bold">
                                    {sortIndex + 1}
                                </span>
                            )}
                        </div>
                    </th>
                );
            })}

            <th className="sticky right-0 top-0 z-50 px-4 py-3 text-right bg-slate-950 border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)]">
                Action
            </th>
        </tr>
    </thead>
);

// --- SortIndicator ---

interface SortIndicatorProps {
    sortConfigs: SortConfig[];
    columnKey: string;
}

const SortIndicator: React.FC<SortIndicatorProps> = ({ sortConfigs, columnKey }) => {
    const sortConfig = sortConfigs.find(c => c.key === columnKey);
    const sortIndex = sortConfigs.findIndex(c => c.key === columnKey);

    return (
        <>
            {sortConfig ? (
                sortConfig.direction === 'asc' ? <ArrowUp size={14} className="text-indigo-400" /> : <ArrowDown size={14} className="text-indigo-400" />
            ) : (
                <ArrowUpDown size={14} className="opacity-0 group-hover:opacity-50" />
            )}
            {sortConfigs.length > 1 && sortIndex > -1 && (
                <span className="ml-1 text-[10px] bg-indigo-500 text-white w-4 h-4 flex items-center justify-center rounded-full font-bold">
                    {sortIndex + 1}
                </span>
            )}
        </>
    );
};
