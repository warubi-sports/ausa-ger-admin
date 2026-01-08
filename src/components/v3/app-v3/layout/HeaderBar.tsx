/**
 * HeaderBar - Top bar with search, add athlete, and column menu
 *
 * Filters have been moved to QuickFilterBar below this component.
 */

import React, { useState } from 'react';
import {
    Search, Plus, Layout, Check, Sparkles, Loader2, Save
} from 'lucide-react';
import { CoachRequestFilters } from '../../types';
import {
    ColumnId,
    ALL_COLUMNS,
    VIEW_PRESETS,
    CATEGORY_ICONS,
} from '../config/columns';
import { Row, ButtonPrimitive as Button, DividerVertical } from '../../../ui';
import { useAuth } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabaseClient';

interface HeaderBarProps {
    searchQuery: string;
    coachFilters: CoachRequestFilters | null;
    isMagicSearching: boolean;
    showColumnMenu: boolean;
    visibleColumnIds: ColumnId[];
    onSearchChange: (query: string) => void;
    onSearchSubmit: (query: string) => void;
    onAddAthleteOpen: () => void;
    onColumnMenuToggle: () => void;
    onVisibleColumnsChange: (cols: ColumnId[] | ((prev: ColumnId[]) => ColumnId[])) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
    searchQuery,
    coachFilters,
    isMagicSearching,
    showColumnMenu,
    visibleColumnIds,
    onSearchChange,
    onSearchSubmit,
    onAddAthleteOpen,
    onColumnMenuToggle,
    onVisibleColumnsChange,
}) => {
    return (
        <header className="layout-toolbar shrink-0 relative z-[60]">
            {/* Search */}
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
            </Row>

            {/* Right Side Actions */}
            <Row gap="md">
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
}) => {
    const { user } = useAuth();
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState<string | null>(null);

    const handleSaveView = async () => {
        if (!user) return;
        setIsSaving(true);
        setSaveMessage(null);
        try {
            const { error } = await supabase
                .from('user_profiles')
                .update({ saved_columns: visibleColumnIds })
                .eq('id', user.id);

            if (error) throw error;
            setSaveMessage('Saved!');
            setTimeout(() => setSaveMessage(null), 2000);
        } catch (err) {
            console.error('Failed to save view:', err);
            setSaveMessage('Failed to save');
            setTimeout(() => setSaveMessage(null), 3000);
        } finally {
            setIsSaving(false);
        }
    };

    return (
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

                    {/* Save as Default Button */}
                    {user && (
                        <div className="colmenu__save">
                            <button onClick={handleSaveView} disabled={isSaving}>
                                {isSaving ? (
                                    <Loader2 size={14} className="animate-spin" />
                                ) : saveMessage ? (
                                    <Check size={14} />
                                ) : (
                                    <Save size={14} />
                                )}
                                {isSaving ? 'Saving...' : saveMessage || 'Save as Default'}
                            </button>
                        </div>
                    )}

                    {/* Footer */}
                    <div className="colmenu__footer">
                        <span className="colmenu__footer-count">{visibleColumnIds.length}</span> columns visible
                    </div>
                </div>
            )}
        </div>
    );
};
