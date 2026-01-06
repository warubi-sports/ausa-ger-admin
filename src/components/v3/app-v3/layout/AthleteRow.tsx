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
    <tr className="group">
        {/* Fixed Name Column - FM squad list style with pink accent on hover */}
        <td className="sticky left-0 z-20 !pl-1 !pr-4 border-l-2 border-l-transparent group-hover:border-l-[var(--fm-pink)] bg-[var(--fm-bg-primary)] group-hover:bg-[var(--fm-bg-secondary)] shadow-[4px_0_8px_-2px_rgba(0,0,0,0.4)]">
            <div className="flex items-center gap-3">
                {/* FM-style Avatar */}
                <div
                    className="shrink-0 w-9 h-9 rounded bg-[var(--fm-bg-tertiary)] border border-[var(--fm-border)] flex items-center justify-center cursor-pointer hover:border-[var(--fm-pink)] transition-colors"
                    onClick={() => { setAthleteFocusField(null); onSelectAthlete(athlete, null); }}
                >
                    <span className="text-xs font-bold text-slate-400">
                        {athlete.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </span>
                </div>
                <div
                    className="cursor-pointer group/name min-w-0"
                    onClick={() => { setAthleteFocusField(null); onSelectAthlete(athlete, null); }}
                >
                    <div className="font-semibold text-sm text-slate-100 group-hover/name:text-[var(--fm-pink)] transition-colors truncate">{athlete.fullName}</div>
                    <div className="text-[11px] text-slate-500 leading-tight">{athlete.citizenship}</div>
                </div>
            </div>
        </td>

        {/* Dynamic Columns */}
        {visibleColumnIds.map(colId => (
            <td key={colId}>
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

        {/* Action Column - FM style buttons */}
        <td className="sticky right-0 z-20 fm-action-cell bg-[var(--fm-bg-primary)] group-hover:bg-[var(--fm-bg-secondary)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.4)]">
            <div className="fm-action-group">
                <button
                    onClick={() => onShareAthlete(athlete)}
                    className="fm-action-btn fm-action-btn--share"
                    title="Share Profile"
                >
                    <Share2 size={14} />
                </button>
                <button
                    onClick={() => { setAthleteFocusField(null); onSelectAthlete(athlete, null); }}
                    className="fm-action-btn fm-action-btn--view"
                >
                    View
                </button>
            </div>
        </td>
    </tr>
);
