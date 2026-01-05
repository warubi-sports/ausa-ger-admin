/**
 * AthleteRow - Individual athlete row in the data table
 *
 * Handles:
 * - Sticky name column with DataHealthRing
 * - Dynamic columns via CellRenderer
 * - Action buttons (Share, View)
 */

import React from 'react';
import { Share2 } from 'lucide-react';
import { Athlete } from '../../types';
import { ColumnId } from '../config/columns';
import { CellRenderer } from '../components/CellRenderer';
import { calculateDataHealth } from '../../DataHealthRing';

type EditingCell = { id: string; colId: string; value: any } | null;

export interface AthleteRowProps {
    athlete: Athlete;
    visibleColumnIds: ColumnId[];
    editingCell: EditingCell;
    onSelectAthlete: (athlete: Athlete, focusField?: string | null) => void;
    onShareAthlete: (athlete: Athlete) => void;
    onCellCommit: (id: string, path: string, value: any) => void;
    setEditingCell: (cell: EditingCell) => void;
    setAthleteFocusField: (field: string | null) => void;
}

export const AthleteRow: React.FC<AthleteRowProps> = ({
    athlete,
    visibleColumnIds,
    editingCell,
    onSelectAthlete,
    onShareAthlete,
    onCellCommit,
    setEditingCell,
    setAthleteFocusField,
}) => (
    <tr className="hover:bg-[var(--fm-bg-hover)] transition-all duration-200 group border-b border-slate-800/40">
        {/* Fixed Name Column - with left accent on hover */}
        <td className="sticky left-0 z-20 px-4 py-4 bg-[var(--fm-bg-primary)] group-hover:bg-[var(--fm-bg-tertiary)] border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)] transition-colors duration-200 border-l-2 border-l-transparent group-hover:border-l-[var(--fm-pink)]">
            <div className="flex items-center gap-3">
                {/* Clean Avatar with Initials */}
                <div
                    className="shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-[var(--fm-bg-secondary)] to-[var(--fm-bg-tertiary)] border border-slate-600 flex items-center justify-center cursor-pointer hover:border-[var(--fm-pink)] transition-colors"
                    onClick={() => { setAthleteFocusField(null); onSelectAthlete(athlete, null); }}
                >
                    <span className="text-sm font-bold text-slate-300">
                        {athlete.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </span>
                </div>
                <div
                    className="cursor-pointer group/name min-w-0"
                    onClick={() => { setAthleteFocusField(null); onSelectAthlete(athlete, null); }}
                >
                    <div className="font-medium text-sm text-white group-hover/name:text-[var(--fm-pink)] transition-colors truncate">{athlete.fullName}</div>
                    <div className="text-xs text-slate-500 leading-tight">{athlete.citizenship}</div>
                </div>
            </div>
        </td>

        {/* Dynamic Columns */}
        {visibleColumnIds.map(colId => (
            <td key={colId} className="px-4 py-4 text-sm">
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
        <td className="sticky right-0 z-20 px-4 py-4 text-right bg-[var(--fm-bg-primary)] group-hover:bg-[var(--fm-bg-tertiary)] border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)] transition-colors duration-200">
            <div className="flex items-center justify-end gap-2">
                <button
                    onClick={() => onShareAthlete(athlete)}
                    className="text-slate-600 hover:text-slate-400 p-2 rounded-md hover:bg-slate-700/50 transition-all hover:-translate-y-px active:translate-y-0 active:scale-95"
                    title="Share Profile"
                >
                    <Share2 size={15} />
                </button>
                <button
                    onClick={() => { setAthleteFocusField(null); onSelectAthlete(athlete, null); }}
                    className="text-slate-400 hover:text-white font-medium text-xs px-3 py-1.5 rounded-md bg-[var(--fm-bg-secondary)] hover:bg-[var(--fm-pink-dim)] border border-slate-700/50 hover:border-[var(--fm-pink)] transition-all hover:-translate-y-px hover:shadow-md active:translate-y-0 active:scale-95 uppercase tracking-wide"
                >
                    View
                </button>
            </div>
        </td>
    </tr>
);
