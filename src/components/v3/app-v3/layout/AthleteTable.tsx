/**
 * AthleteTable - Main data table for displaying athletes
 *
 * Features:
 * - Multi-column sorting with visual indicators
 * - Group by status (pipeline view)
 * - Inline cell editing
 * - Sticky name/action columns
 * - Loading and empty states
 */

import React from 'react';
import {
    Search, ChevronRight, ChevronUp, ArrowUpDown, ArrowUp, ArrowDown,
    Share2, Loader2
} from 'lucide-react';
import { Athlete, CoachRequestFilters } from '../../types';
import {
    ColumnId,
    ALL_COLUMNS,
    SortConfig,
} from '../config/columns';
import { CellRenderer } from '../components/CellRenderer';
import { DataHealthRing } from '../../DataHealthRing';
import { getStatusColor } from '../helpers';

type EditingCell = { id: string; colId: string; value: any } | null;

interface AthleteTableProps {
    athletes: Athlete[];
    groupedAthletes: [string, Athlete[]][];
    visibleColumnIds: ColumnId[];
    sortConfigs: SortConfig[];
    isGroupedByStatus: boolean;
    collapsedGroups: Record<string, boolean>;
    editingCell: EditingCell;
    activeCohort: string;
    isLoading: boolean;
    coachFilters: CoachRequestFilters | null;
    readinessFilter: string;
    onSort: (columnId: string, event: React.MouseEvent) => void;
    onToggleGroup: (status: string) => void;
    onSelectAthlete: (athlete: Athlete, focusField?: string | null) => void;
    onShareAthlete: (athlete: Athlete) => void;
    onCellCommit: (id: string, path: string, value: any) => void;
    setEditingCell: (cell: EditingCell) => void;
    setAthleteFocusField: (field: string | null) => void;
}

export const AthleteTable: React.FC<AthleteTableProps> = ({
    athletes,
    groupedAthletes,
    visibleColumnIds,
    sortConfigs,
    isGroupedByStatus,
    collapsedGroups,
    editingCell,
    activeCohort,
    isLoading,
    coachFilters,
    readinessFilter,
    onSort,
    onToggleGroup,
    onSelectAthlete,
    onShareAthlete,
    onCellCommit,
    setEditingCell,
    setAthleteFocusField,
}) => {
    return (
        <div className="flex-1 overflow-auto custom-scrollbar bg-slate-900/80 border border-slate-800/80 rounded-xl shadow-lg shadow-black/20 relative">
            <table className="w-full text-left text-sm whitespace-nowrap">
                <TableHeader
                    visibleColumnIds={visibleColumnIds}
                    sortConfigs={sortConfigs}
                    onSort={onSort}
                />
                <tbody className="divide-y divide-slate-800">
                    {/* Loading State */}
                    {isLoading && (
                        <LoadingRow
                            colSpan={visibleColumnIds.length + 2}
                            activeCohort={activeCohort}
                        />
                    )}

                    {/* Empty State */}
                    {!isLoading && athletes.length === 0 && (
                        <EmptyRow
                            colSpan={visibleColumnIds.length + 2}
                            coachFilters={coachFilters}
                            readinessFilter={readinessFilter}
                        />
                    )}

                    {/* Data Rows */}
                    {groupedAthletes.map(([status, statusAthletes]) => (
                        <React.Fragment key={status}>
                            {/* Group Header */}
                            {isGroupedByStatus && (
                                <GroupHeader
                                    status={status}
                                    count={statusAthletes.length}
                                    isCollapsed={!!collapsedGroups[status]}
                                    visibleColumnIds={visibleColumnIds}
                                    onToggle={() => onToggleGroup(status)}
                                />
                            )}

                            {/* Athlete Rows */}
                            {(!isGroupedByStatus || !collapsedGroups[status]) && statusAthletes.map((athlete) => (
                                <AthleteRow
                                    key={athlete.id}
                                    athlete={athlete}
                                    visibleColumnIds={visibleColumnIds}
                                    editingCell={editingCell}
                                    onSelectAthlete={onSelectAthlete}
                                    onShareAthlete={onShareAthlete}
                                    onCellCommit={onCellCommit}
                                    setEditingCell={setEditingCell}
                                    setAthleteFocusField={setAthleteFocusField}
                                />
                            ))}
                        </React.Fragment>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

// --- Sub-components ---

interface TableHeaderProps {
    visibleColumnIds: ColumnId[];
    sortConfigs: SortConfig[];
    onSort: (columnId: string, event: React.MouseEvent) => void;
}

const TableHeader: React.FC<TableHeaderProps> = ({ visibleColumnIds, sortConfigs, onSort }) => (
    <thead className="bg-slate-950/95 backdrop-blur-xl text-slate-500 text-[10px] font-semibold uppercase tracking-wider">
        <tr>
            {/* Fixed Name Column */}
            <th
                className="sticky left-0 top-0 z-50 px-4 py-2.5 cursor-pointer hover:text-slate-300 transition-colors group bg-slate-950 border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)]"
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
                        className={`sticky top-0 z-30 bg-slate-950/95 px-4 py-2.5 ${colDef.width} ${colDef.sortable ? 'cursor-pointer hover:text-slate-300' : ''} transition-colors group`}
                        onClick={(e) => colDef.sortable && onSort(colId, e)}
                    >
                        <div className="flex items-center gap-1">
                            {colDef.label}
                            {colDef.sortable && (
                                isSorted
                                    ? sortConfigs[sortIndex].direction === 'asc' ? <ArrowUp size={12} className="text-indigo-400" /> : <ArrowDown size={12} className="text-indigo-400" />
                                    : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-40" />
                            )}
                            {sortConfigs.length > 1 && isSorted && (
                                <span className="ml-0.5 text-[8px] bg-indigo-500 text-white w-3 h-3 flex items-center justify-center rounded-full font-bold">
                                    {sortIndex + 1}
                                </span>
                            )}
                        </div>
                    </th>
                );
            })}

            <th className="sticky right-0 top-0 z-50 px-4 py-2.5 text-right bg-slate-950 border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)]">
                Action
            </th>
        </tr>
    </thead>
);

const SortIndicator: React.FC<{ sortConfigs: SortConfig[]; columnKey: string }> = ({ sortConfigs, columnKey }) => {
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
                <span className="ml-1 text-[9px] bg-indigo-500 text-white w-3.5 h-3.5 flex items-center justify-center rounded-full font-bold">
                    {sortIndex + 1}
                </span>
            )}
        </>
    );
};

const LoadingRow: React.FC<{ colSpan: number; activeCohort: string }> = ({ colSpan, activeCohort }) => (
    <tr>
        <td colSpan={colSpan} className="p-16 text-center">
            <div className="flex flex-col items-center gap-4">
                <Loader2 size={40} className="animate-spin text-indigo-400" />
                <div className="text-slate-400">
                    <p className="font-medium">Loading {activeCohort === 'Historic' ? 'historical data' : 'athletes'}...</p>
                    {activeCohort === 'Historic' && (
                        <p className="text-xs text-slate-500 mt-1">This may take a moment for 700+ athletes</p>
                    )}
                </div>
            </div>
        </td>
    </tr>
);

const EmptyRow: React.FC<{ colSpan: number; coachFilters: CoachRequestFilters | null; readinessFilter: string }> = ({ colSpan, coachFilters, readinessFilter }) => (
    <tr>
        <td colSpan={colSpan} className="p-12 text-center text-slate-500">
            <div className="flex flex-col items-center gap-3">
                <Search size={32} className="opacity-20" />
                <p>No athletes found matching your current filters.</p>
                {coachFilters && <p className="text-indigo-400 text-xs">Try clearing the magic search request.</p>}
                {readinessFilter !== 'All' && <p className="text-indigo-400 text-xs">Showing only: <strong>{readinessFilter}</strong> profiles.</p>}
            </div>
        </td>
    </tr>
);

interface GroupHeaderProps {
    status: string;
    count: number;
    isCollapsed: boolean;
    visibleColumnIds: ColumnId[];
    onToggle: () => void;
}

const GroupHeader: React.FC<GroupHeaderProps> = ({ status, count, isCollapsed, visibleColumnIds, onToggle }) => (
    <tr className="bg-slate-800/50 hover:bg-slate-800 cursor-pointer transition-colors" onClick={onToggle}>
        <td className="sticky left-0 z-40 bg-slate-900 border-r border-slate-800 px-4 py-2 border-b border-slate-700/50 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.5)]">
            <div className="flex items-center gap-2">
                {isCollapsed ? <ChevronRight size={16} className="text-slate-400" /> : <ChevronUp size={16} className="text-slate-400" />}
                <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide border ${getStatusColor(status)}`}>
                    {status}
                </span>
            </div>
        </td>
        <td colSpan={visibleColumnIds.length + 1} className="px-4 py-2 border-b border-slate-700/50">
            <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-mono">({count})</span>
                <div className="h-px bg-slate-700 flex-1 ml-2 opacity-50" />
            </div>
        </td>
    </tr>
);

interface AthleteRowProps {
    athlete: Athlete;
    visibleColumnIds: ColumnId[];
    editingCell: EditingCell;
    onSelectAthlete: (athlete: Athlete, focusField?: string | null) => void;
    onShareAthlete: (athlete: Athlete) => void;
    onCellCommit: (id: string, path: string, value: any) => void;
    setEditingCell: (cell: EditingCell) => void;
    setAthleteFocusField: (field: string | null) => void;
}

const AthleteRow: React.FC<AthleteRowProps> = ({
    athlete,
    visibleColumnIds,
    editingCell,
    onSelectAthlete,
    onShareAthlete,
    onCellCommit,
    setEditingCell,
    setAthleteFocusField,
}) => (
    <tr className="hover:bg-gradient-to-r hover:from-indigo-500/[0.06] hover:to-slate-800/40 transition-all duration-200 group border-b border-slate-800/40">
        {/* Fixed Name Column - with left accent on hover */}
        <td className="sticky left-0 z-20 px-4 py-2.5 bg-slate-900/95 group-hover:bg-slate-800/80 border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)] transition-colors duration-200 border-l-2 border-l-transparent group-hover:border-l-indigo-500/60">
            <div className="flex items-center gap-2.5">
                <div className="shrink-0">
                    <DataHealthRing
                        athlete={athlete}
                        size="sm"
                        interactive={true}
                        onFix={(field) => {
                            setAthleteFocusField(field);
                            onSelectAthlete(athlete, field);
                        }}
                    />
                </div>
                <div
                    className="cursor-pointer group/name min-w-0"
                    onClick={() => { setAthleteFocusField(null); onSelectAthlete(athlete, null); }}
                >
                    <div className="font-medium text-sm text-white group-hover/name:text-indigo-400 transition-colors truncate">{athlete.fullName}</div>
                    <div className="text-[10px] text-slate-500 leading-tight">{athlete.citizenship}</div>
                </div>
            </div>
        </td>

        {/* Dynamic Columns */}
        {visibleColumnIds.map(colId => (
            <td key={colId} className="px-4 py-2.5 text-sm">
                <CellRenderer
                    athlete={athlete}
                    columnId={colId}
                    editingCell={editingCell}
                    setEditingCell={setEditingCell}
                    onCellCommit={onCellCommit}
                    onOpenDrawer={(a, field) => {
                        setAthleteFocusField(field || null);
                        onSelectAthlete(a, field);
                    }}
                />
            </td>
        ))}

        {/* Action Column */}
        <td className="sticky right-0 z-20 px-3 py-2.5 text-right bg-slate-900/95 group-hover:bg-slate-800/80 border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)] transition-colors duration-200">
            <div className="flex items-center justify-end gap-1">
                <button
                    onClick={() => onShareAthlete(athlete)}
                    className="text-slate-600 hover:text-slate-400 p-1.5 rounded-md hover:bg-slate-700/50 transition-all hover:-translate-y-px active:translate-y-0 active:scale-95"
                    title="Share Profile"
                >
                    <Share2 size={13} />
                </button>
                <button
                    onClick={() => { setAthleteFocusField(null); onSelectAthlete(athlete, null); }}
                    className="text-slate-500 hover:text-white font-medium text-[10px] px-2.5 py-1 rounded-md bg-slate-800/50 hover:bg-indigo-500/20 border border-slate-700/50 hover:border-indigo-500/40 transition-all hover:-translate-y-px hover:shadow-md active:translate-y-0 active:scale-95 uppercase tracking-wide"
                >
                    View
                </button>
            </div>
        </td>
    </tr>
);
