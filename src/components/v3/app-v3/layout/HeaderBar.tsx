/**
 * HeaderBar - Top bar with search, filters, and column menu
 *
 * Uses unified design system spacing for consistency.
 */

import React from 'react';
import {
    Search, Plus, Layout, Check, Sparkles, Loader2, ArrowUpDown
} from 'lucide-react';
import { CoachRequestFilters } from '../../types';
import {
    ColumnId,
    ALL_COLUMNS,
    VIEW_PRESETS,
    CATEGORY_ICONS,
} from '../config/columns';
import { POSITION_GROUPS, QUICK_SORT_OPTIONS } from '../hooks/useAppV3Filters';
import { Row, ButtonPrimitive as Button, DividerVertical } from '../../../ui';

interface HeaderBarProps {
    searchQuery: string;
    activeSport: string;
    activePosition: string;
    quickSort: string;
    coachFilters: CoachRequestFilters | null;
    isMagicSearching: boolean;
    showColumnMenu: boolean;
    visibleColumnIds: ColumnId[];
    onSearchChange: (query: string) => void;
    onSearchSubmit: (query: string) => void;
    onSportChange: (sport: string) => void;
    onPositionChange: (position: string) => void;
    onQuickSortChange: (sort: string) => void;
    onAddAthleteOpen: () => void;
    onColumnMenuToggle: () => void;
    onVisibleColumnsChange: (cols: ColumnId[] | ((prev: ColumnId[]) => ColumnId[])) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
    searchQuery,
    activeSport,
    activePosition,
    quickSort,
    coachFilters,
    isMagicSearching,
    showColumnMenu,
    visibleColumnIds,
    onSearchChange,
    onSearchSubmit,
    onSportChange,
    onPositionChange,
    onQuickSortChange,
    onAddAthleteOpen,
    onColumnMenuToggle,
    onVisibleColumnsChange,
}) => {
    return (
        <header className="layout-toolbar shrink-0 relative z-[60]">
            {/* Search and Sport Filters */}
            <Row gap="xl" className="flex-1 mr-6">
                {/* Search Input */}
                <div className="relative flex-1 max-w-xl group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                        <Search className="text-slate-500 group-focus-within:text-[var(--fm-pink)] transition-colors" size={16} />
                    </div>
                    <input
                        type="text"
                        placeholder="Search athletes or use AI (e.g. '2026 GK under 15k')"
                        className="layout-input search-input-space pr-12 w-full"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSearchSubmit(searchQuery)}
                    />
                    <button
                        onClick={() => onSearchSubmit(searchQuery)}
                        disabled={isMagicSearching || !searchQuery}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded transition-all ${
                            coachFilters
                                ? 'bg-[var(--fm-pink)] text-white'
                                : 'text-slate-500 hover:text-[var(--fm-pink)]'
                        }`}
                        title="Magic Search"
                    >
                        {isMagicSearching ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    </button>
                </div>

                {/* Sport Filters */}
                <Row gap="xs" className="space-xs bg-[var(--fm-bg-secondary)] rounded-lg border border-[var(--fm-border)]">
                    {['All', 'Soccer', 'Golf', 'Tennis'].map(sport => (
                        <button
                            key={sport}
                            onClick={() => onSportChange(sport)}
                            className={`btn-space-md text-xs font-medium rounded transition-all ${
                                activeSport === sport
                                    ? 'bg-[var(--fm-pink-dim)] text-[var(--fm-pink)] border border-[var(--fm-pink)]/30'
                                    : 'text-slate-500 hover:text-slate-300 border border-transparent'
                            }`}
                        >
                            {sport}
                        </button>
                    ))}
                </Row>

                {/* Position Filters */}
                <Row gap="xs" className="space-xs bg-[var(--fm-bg-secondary)] rounded-lg border border-[var(--fm-border)]">
                    {['All', ...Object.keys(POSITION_GROUPS)].map(pos => (
                        <button
                            key={pos}
                            onClick={() => onPositionChange(pos)}
                            className={`btn-space-md text-xs font-medium rounded transition-all ${
                                activePosition === pos
                                    ? 'bg-[var(--fm-pink-dim)] text-[var(--fm-pink)] border border-[var(--fm-pink)]/30'
                                    : 'text-slate-500 hover:text-slate-300 border border-transparent'
                            }`}
                        >
                            {pos}
                        </button>
                    ))}
                </Row>
            </Row>

            {/* Right Side Actions */}
            <Row gap="md">
                {/* Quick Sort Dropdown */}
                <div className="relative">
                    <select
                        value={quickSort}
                        onChange={(e) => onQuickSortChange(e.target.value)}
                        className="appearance-none bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg px-3 py-2 pr-8 text-xs font-medium text-slate-300 cursor-pointer hover:border-slate-600 focus:border-[var(--fm-pink)] focus:outline-none transition-colors"
                    >
                        {QUICK_SORT_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>
                                {opt.value ? `Sort: ${opt.label}` : 'Sort by...'}
                            </option>
                        ))}
                    </select>
                    <ArrowUpDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                </div>

                <Button variant="primary" onClick={onAddAthleteOpen}>
                    <Plus size={14} strokeWidth={2.5} /> Add Athlete
                </Button>

                <DividerVertical />

                <ColumnMenu
                    showColumnMenu={showColumnMenu}
                    visibleColumnIds={visibleColumnIds}
                    onColumnMenuToggle={onColumnMenuToggle}
                    onVisibleColumnsChange={onVisibleColumnsChange}
                />
            </Row>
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

const COLUMN_CATEGORIES = ['Dynamic', 'Identity', 'Contact', 'Athletic', 'Scores', 'Predictions', 'Academic', 'Status', 'Placement', 'Financial', 'Staff', 'Links', 'AI', 'Meta'];

const ColumnMenu: React.FC<ColumnMenuProps> = ({
    showColumnMenu,
    visibleColumnIds,
    onColumnMenuToggle,
    onVisibleColumnsChange,
}) => (
    <div className="relative">
        {/* Trigger Button */}
        <button
            onClick={onColumnMenuToggle}
            className={`colmenu__trigger ${showColumnMenu ? 'colmenu__trigger--active' : ''}`}
        >
            <Layout size={15} />
            <span className="hidden lg:inline">Columns</span>
        </button>

        {/* Dropdown */}
        {showColumnMenu && (
            <div className="colmenu">
                {/* Presets Section */}
                <div className="colmenu__presets">
                    <div className="colmenu__title" style={{ marginBottom: '8px' }}>View Presets</div>
                    <div className="colmenu__presets-grid">
                        {Object.entries(VIEW_PRESETS).map(([name, cols]) => (
                            <button
                                key={name}
                                onClick={() => onVisibleColumnsChange(cols as ColumnId[])}
                                className="colmenu__preset"
                            >
                                {name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Header */}
                <div className="colmenu__header">
                    <div className="colmenu__title">Column Visibility</div>
                </div>

                {/* Column List */}
                <div className="colmenu__body">
                    {COLUMN_CATEGORIES.map(cat => {
                        const catColumns = ALL_COLUMNS.filter(c => c.category === cat);
                        if (catColumns.length === 0) return null;

                        return (
                            <div key={cat} className="colmenu__category">
                                <div className="colmenu__category-header">
                                    {CATEGORY_ICONS[cat]} {cat}
                                </div>
                                {catColumns.map(col => {
                                    const isChecked = visibleColumnIds.includes(col.id);
                                    return (
                                        <button
                                            key={col.id}
                                            onClick={() => {
                                                onVisibleColumnsChange(prev =>
                                                    prev.includes(col.id)
                                                        ? prev.filter(c => c !== col.id)
                                                        : [...prev, col.id]
                                                );
                                            }}
                                            className="colmenu__item"
                                        >
                                            <span className="colmenu__item-label">{col.label}</span>
                                            <div className={`colmenu__checkbox ${isChecked ? 'colmenu__checkbox--checked' : ''}`}>
                                                {isChecked && <Check size={12} />}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>

                {/* Footer */}
                <div className="colmenu__footer">
                    <span className="colmenu__footer-count">{visibleColumnIds.length}</span> columns visible
                </div>
            </div>
        )}
    </div>
);
