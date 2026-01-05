/**
 * HeaderBar - Top bar with search, filters, and column menu
 *
 * Features:
 * - AI-powered magic search
 * - Sport filter buttons
 * - Add athlete button
 * - Column visibility menu with presets
 */

import React from 'react';
import {
    Search, Plus, Layout, Check, Sparkles, Loader2
} from 'lucide-react';
import { CoachRequestFilters } from '../../types';
import {
    ColumnId,
    ALL_COLUMNS,
    VIEW_PRESETS,
    CATEGORY_ICONS,
} from '../config/columns';

interface HeaderBarProps {
    searchQuery: string;
    activeSport: string;
    coachFilters: CoachRequestFilters | null;
    isMagicSearching: boolean;
    showColumnMenu: boolean;
    visibleColumnIds: ColumnId[];
    onSearchChange: (query: string) => void;
    onSearchSubmit: (query: string) => void;
    onSportChange: (sport: string) => void;
    onAddAthleteOpen: () => void;
    onColumnMenuToggle: () => void;
    onVisibleColumnsChange: (cols: ColumnId[] | ((prev: ColumnId[]) => ColumnId[])) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
    searchQuery,
    activeSport,
    coachFilters,
    isMagicSearching,
    showColumnMenu,
    visibleColumnIds,
    onSearchChange,
    onSearchSubmit,
    onSportChange,
    onAddAthleteOpen,
    onColumnMenuToggle,
    onVisibleColumnsChange,
}) => {
    return (
        <header className="h-20 border-b border-slate-800/60 bg-slate-950/98 flex items-center justify-between px-6 backdrop-blur-xl shrink-0 relative z-[60]">
            {/* Subtle bottom glow */}
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-slate-700/40 to-transparent" />

            {/* Search and Sport Filters */}
            <div className="flex items-center gap-4 flex-1 mr-6">
                {/* Search Input - Icon at 14px (left-3.5), 18px wide = ends at 32px. Text at 44px (pl-11) = 12px gap */}
                <div className="relative flex-1 max-w-2xl group">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                        <Search className="text-slate-400 group-focus-within:text-indigo-400 transition-colors duration-200" size={18} />
                    </div>
                    <input
                        type="text"
                        placeholder="Search athletes or use AI (e.g. '2026 GK under 15k')"
                        className="bg-slate-900/60 border border-slate-700/50 text-white text-sm py-3 rounded-xl w-full
                            placeholder:text-slate-500 focus:bg-slate-900 focus:border-indigo-500/50 focus:outline-none
                            shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]
                            focus:shadow-[inset_0_2px_4px_rgba(0,0,0,0.2),0_0_0_3px_rgba(99,102,241,0.15)]
                            transition-all duration-200"
                        style={{ paddingLeft: '44px', paddingRight: '48px' }}
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSearchSubmit(searchQuery)}
                    />
                    <button
                        onClick={() => onSearchSubmit(searchQuery)}
                        disabled={isMagicSearching || !searchQuery}
                        className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-all duration-200 ${
                            coachFilters
                                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                                : 'hover:bg-slate-700/80 text-slate-500 hover:text-indigo-400'
                        }`}
                        title="Magic Search"
                    >
                        {isMagicSearching ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                    </button>
                </div>

                {/* Sport Filters - Segmented control style */}
                <div className="flex items-center gap-0.5 p-1.5 ml-8 bg-slate-800/40 rounded-xl border border-slate-700/40">
                    {['All', 'Soccer', 'Golf', 'Tennis'].map(sport => (
                        <button
                            key={sport}
                            onClick={() => onSportChange(sport)}
                            className={`px-4 py-2.5 text-[13px] font-medium rounded-lg transition-all duration-200 ${
                                activeSport === sport
                                    ? 'bg-slate-600 text-white shadow-sm'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-700/40'
                            }`}
                        >
                            {sport}
                        </button>
                    ))}
                </div>
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center gap-4">
                {/* Add Athlete Button */}
                <button
                    onClick={onAddAthleteOpen}
                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold
                        shadow-lg shadow-emerald-900/30 hover:shadow-xl hover:shadow-emerald-900/25 transition-all duration-200 active:scale-[0.98]"
                >
                    <Plus size={16} strokeWidth={2.5} /> Add Athlete
                </button>

                {/* Gradient divider */}
                <div className="h-6 w-px bg-gradient-to-b from-transparent via-slate-700/60 to-transparent" />

                {/* Column Menu */}
                <ColumnMenu
                    showColumnMenu={showColumnMenu}
                    visibleColumnIds={visibleColumnIds}
                    onColumnMenuToggle={onColumnMenuToggle}
                    onVisibleColumnsChange={onVisibleColumnsChange}
                />
            </div>
        </header>
    );
};

// --- Column Menu Sub-component ---
interface ColumnMenuProps {
    showColumnMenu: boolean;
    visibleColumnIds: ColumnId[];
    onColumnMenuToggle: () => void;
    onVisibleColumnsChange: (cols: ColumnId[] | ((prev: ColumnId[]) => ColumnId[])) => void;
}

const ColumnMenu: React.FC<ColumnMenuProps> = ({
    showColumnMenu,
    visibleColumnIds,
    onColumnMenuToggle,
    onVisibleColumnsChange,
}) => (
    <div className="relative">
        <button
            onClick={onColumnMenuToggle}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                showColumnMenu
                    ? 'bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30'
                    : 'bg-slate-800/50 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
        >
            <Layout size={15} />
            <span className="hidden lg:inline">Columns</span>
        </button>

        {showColumnMenu && (
            <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-4 z-[100]">
                {/* View Presets */}
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">View Presets</div>
                <div className="flex flex-wrap gap-2 mb-4">
                    {Object.entries(VIEW_PRESETS).map(([name, cols]) => (
                        <button
                            key={name}
                            onClick={() => onVisibleColumnsChange(cols as ColumnId[])}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[10px] border border-slate-700 text-slate-300 transition-colors"
                        >
                            {name}
                        </button>
                    ))}
                </div>

                <div className="h-px bg-slate-800 mb-3" />

                {/* Column Visibility */}
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Column Visibility</div>
                <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                    {['Dynamic', 'Identity', 'Contact', 'Athletic', 'Scores', 'Predictions', 'Academic', 'Status', 'Placement', 'Financial', 'Staff', 'Links', 'AI', 'Meta'].map(cat => (
                        <div key={cat}>
                            <div className="text-[10px] font-bold text-indigo-400 mb-1 flex items-center gap-1.5 bg-slate-800/50 py-1 px-2 rounded">
                                {CATEGORY_ICONS[cat]} {cat}
                            </div>
                            <div className="space-y-0.5">
                                {ALL_COLUMNS.filter(c => c.category === cat).map(col => (
                                    <button
                                        key={col.id}
                                        onClick={() => {
                                            onVisibleColumnsChange(prev =>
                                                prev.includes(col.id)
                                                    ? prev.filter(c => c !== col.id)
                                                    : [...prev, col.id]
                                            );
                                        }}
                                        className="w-full flex items-center justify-between px-2 py-1 text-sm text-slate-300 hover:bg-slate-800 rounded group transition-colors"
                                    >
                                        <span className="group-hover:text-white truncate">{col.label}</span>
                                        {visibleColumnIds.includes(col.id)
                                            ? <Check size={14} className="text-emerald-400 shrink-0" />
                                            : <div className="w-3.5 h-3.5 border border-slate-600 rounded shrink-0" />
                                        }
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}
    </div>
);
