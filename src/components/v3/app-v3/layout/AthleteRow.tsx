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
import { DataHealthRing } from '../../DataHealthRing';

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
    <tr className="hover:bg-gradient-to-r hover:from-indigo-500/[0.06] hover:to-slate-800/40 transition-all duration-200 group border-b border-slate-800/40">
        {/* Fixed Name Column - with left accent on hover */}
        <td className="sticky left-0 z-20 px-4 py-3 bg-slate-900/95 group-hover:bg-slate-800/80 border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)] transition-colors duration-200 border-l-2 border-l-transparent group-hover:border-l-indigo-500/60">
            <div className="flex items-center gap-3">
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
                    <div className="text-xs text-slate-500 leading-tight">{athlete.citizenship}</div>
                </div>
            </div>
        </td>

        {/* Dynamic Columns */}
        {visibleColumnIds.map(colId => (
            <td key={colId} className="px-4 py-3 text-sm">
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
        <td className="sticky right-0 z-20 px-4 py-3 text-right bg-slate-900/95 group-hover:bg-slate-800/80 border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)] transition-colors duration-200">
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
                    className="text-slate-500 hover:text-white font-medium text-xs px-3 py-1.5 rounded-md bg-slate-800/50 hover:bg-indigo-500/20 border border-slate-700/50 hover:border-indigo-500/40 transition-all hover:-translate-y-px hover:shadow-md active:translate-y-0 active:scale-95 uppercase tracking-wide"
                >
                    View
                </button>
            </div>
        </td>
    </tr>
);
