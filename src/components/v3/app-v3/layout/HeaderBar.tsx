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
        <header className="border-b border-[var(--fm-border)] bg-[var(--fm-bg-primary)] shrink-0 relative z-[60]">
            {/* FM-style header content with proper padding */}
            <div className="flex items-center justify-between px-8 py-4">
                {/* Search and Sport Filters */}
                <div className="flex items-center gap-6 flex-1 mr-8">
                    {/* FM-style Search Input */}
                    <div className="relative flex-1 max-w-xl group">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                            <Search className="text-slate-500 group-focus-within:text-[var(--fm-pink)] transition-colors" size={16} />
                        </div>
                        <input
                            type="text"
                            placeholder="Search athletes or use AI (e.g. '2026 GK under 15k')"
                            className="w-full bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] text-white text-sm py-2.5 pl-10 pr-12 rounded-lg
                                placeholder:text-slate-600 focus:bg-[var(--fm-bg-tertiary)] focus:border-[var(--fm-pink)]/50 focus:outline-none
                                transition-all duration-200"
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && onSearchSubmit(searchQuery)}
                        />
                        <button
                            onClick={() => onSearchSubmit(searchQuery)}
                            disabled={isMagicSearching || !searchQuery}
                            className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded transition-all ${
                                coachFilters
                                    ? 'bg-[var(--fm-pink)] text-white'
                                    : 'text-slate-500 hover:text-[var(--fm-pink)]'
                            }`}
                            title="Magic Search"
                        >
                            {isMagicSearching ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                        </button>
                    </div>

                    {/* FM-style Sport Filters */}
                    <div className="flex items-center gap-1 p-1 bg-[var(--fm-bg-secondary)] rounded-lg border border-[var(--fm-border)]">
                        {['All', 'Soccer', 'Golf', 'Tennis'].map(sport => (
                            <button
                                key={sport}
                                onClick={() => onSportChange(sport)}
                                className={`px-3 py-1.5 text-xs font-medium rounded transition-all ${
                                    activeSport === sport
                                        ? 'bg-[var(--fm-pink-dim)] text-[var(--fm-pink)] border border-[var(--fm-pink)]/30'
                                        : 'text-slate-500 hover:text-slate-300 border border-transparent'
                                }`}
                            >
                                {sport}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Right Side Actions */}
                <div className="flex items-center gap-3">
                    {/* FM-style Add Athlete Button */}
                    <button
                        onClick={onAddAthleteOpen}
                        className="fm-btn-primary flex items-center gap-2 px-4 py-2"
                    >
                        <Plus size={14} strokeWidth={2.5} /> Add Athlete
                    </button>

                    {/* Divider */}
                    <div className="h-5 w-px bg-[var(--fm-border)]" />

                    {/* Column Menu */}
                    <ColumnMenu
                        showColumnMenu={showColumnMenu}
                        visibleColumnIds={visibleColumnIds}
                        onColumnMenuToggle={onColumnMenuToggle}
                        onVisibleColumnsChange={onVisibleColumnsChange}
                    />
                </div>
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
