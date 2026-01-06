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
import { Search, ChevronRight, ChevronUp, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { Athlete, CoachRequestFilters } from '../../types';
import { ColumnId, SortConfig } from '../config/columns';
import { getStatusColor } from '../helpers';
import { TableHeader } from './TableHeader';
import { AthleteRow } from './AthleteRow';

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
    error: string | null;
    coachFilters: CoachRequestFilters | null;
    readinessFilter: string;
    isGlobalSearch?: boolean;
    onSort: (columnId: string, event: React.MouseEvent) => void;
    onToggleGroup: (status: string) => void;
    onSelectAthlete: (athlete: Athlete, focusField?: string | null) => void;
    onShareAthlete: (athlete: Athlete) => void;
    onCellCommit: (id: string, path: string, value: any) => void;
    setEditingCell: (cell: EditingCell) => void;
    setAthleteFocusField: (field: string | null) => void;
    onRetry?: () => void;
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
    error,
    coachFilters,
    readinessFilter,
    isGlobalSearch = false,
    onSort,
    onToggleGroup,
    onSelectAthlete,
    onShareAthlete,
    onCellCommit,
    setEditingCell,
    setAthleteFocusField,
    onRetry,
}) => {
    return (
        <div className="flex-1 overflow-auto custom-scrollbar fm-panel relative">
            <table className="fm-table whitespace-nowrap">
                <TableHeader
                    visibleColumnIds={visibleColumnIds}
                    sortConfigs={sortConfigs}
                    onSort={onSort}
                />
                <tbody className="divide-y divide-slate-800">
                    {/* Error State */}
                    {error && !isLoading && (
                        <ErrorRow
                            colSpan={visibleColumnIds.length + 2}
                            error={error}
                            onRetry={onRetry}
                        />
                    )}

                    {/* Loading State */}
                    {isLoading && (
                        <LoadingRow
                            colSpan={visibleColumnIds.length + 2}
                            activeCohort={activeCohort}
                            onRetry={onRetry}
                        />
                    )}

                    {/* Empty State */}
                    {!isLoading && !error && athletes.length === 0 && (
                        <EmptyRow
                            colSpan={visibleColumnIds.length + 2}
                            coachFilters={coachFilters}
                            readinessFilter={readinessFilter}
                            isGlobalSearch={isGlobalSearch}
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
                                    showCohortBadge={isGlobalSearch}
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

// --- Small State Components (kept inline - under 80 lines total) ---

const LoadingRow: React.FC<{ colSpan: number; activeCohort: string; onRetry?: () => void }> = ({ colSpan, activeCohort, onRetry }) => (
    <tr>
        <td colSpan={colSpan} className="p-16 text-center">
            <div className="flex flex-col items-center gap-4">
                <Loader2 size={40} className="animate-spin text-[var(--fm-pink)]" />
                <div className="text-slate-400">
                    <p className="font-medium">Loading {activeCohort === 'Historic' ? 'historical data' : 'athletes'}...</p>
                    {activeCohort === 'Historic' && (
                        <p className="text-xs text-slate-500 mt-1">This may take a moment for 700+ athletes</p>
                    )}
                </div>
                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="mt-2 px-4 py-2 text-xs text-slate-400 hover:text-slate-200 border border-slate-700 hover:border-slate-600 rounded-lg transition-colors flex items-center gap-2"
                    >
                        <RefreshCw size={14} />
                        Taking too long? Refresh
                    </button>
                )}
            </div>
        </td>
    </tr>
);

const ErrorRow: React.FC<{ colSpan: number; error: string; onRetry?: () => void }> = ({ colSpan, error, onRetry }) => (
    <tr>
        <td colSpan={colSpan} className="p-16 text-center">
            <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
                    <AlertCircle size={32} className="text-red-400" />
                </div>
                <div className="text-slate-400 max-w-md">
                    <p className="font-medium text-red-400 mb-2">Failed to load athletes</p>
                    <p className="text-sm text-slate-500">{error}</p>
                </div>
                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="mt-2 px-5 py-2.5 bg-[var(--fm-pink)] hover:bg-[var(--fm-pink-hover)] text-white rounded-lg transition-colors flex items-center gap-2 font-medium"
                    >
                        <RefreshCw size={16} />
                        Try Again
                    </button>
                )}
            </div>
        </td>
    </tr>
);

const EmptyRow: React.FC<{ colSpan: number; coachFilters: CoachRequestFilters | null; readinessFilter: string; isGlobalSearch?: boolean }> = ({ colSpan, coachFilters, readinessFilter, isGlobalSearch }) => (
    <tr>
        <td colSpan={colSpan} className="p-12 text-center text-slate-500">
            <div className="flex flex-col items-center gap-3">
                <Search size={32} className="opacity-20" />
                {isGlobalSearch ? (
                    <p>No athletes found across all cohorts. Try a different search term.</p>
                ) : (
                    <>
                        <p>No athletes found matching your current filters.</p>
                        {coachFilters && <p className="text-[var(--fm-pink)] text-xs">Try clearing the magic search request.</p>}
                        {readinessFilter !== 'All' && <p className="text-[var(--fm-pink)] text-xs">Showing only: <strong>{readinessFilter}</strong> profiles.</p>}
                    </>
                )}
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
    <tr className="bg-[var(--fm-bg-secondary)] hover:bg-[var(--fm-bg-tertiary)] cursor-pointer transition-colors" onClick={onToggle}>
        <td className="sticky left-0 z-40 bg-[var(--fm-bg-primary)] border-r border-slate-800 px-4 py-3 border-b border-slate-700/50 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.5)]">
            <div className="flex items-center gap-2">
                {isCollapsed ? <ChevronRight size={16} className="text-slate-400" /> : <ChevronUp size={16} className="text-slate-400" />}
                <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide border ${getStatusColor(status)}`}>
                    {status}
                </span>
            </div>
        </td>
        <td colSpan={visibleColumnIds.length + 1} className="px-4 py-3 border-b border-slate-700/50">
            <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-mono">({count})</span>
                <div className="h-px bg-slate-700 flex-1 ml-2 opacity-50" />
            </div>
        </td>
    </tr>
);

