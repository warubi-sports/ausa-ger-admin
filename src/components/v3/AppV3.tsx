
import React, { useState } from 'react';
import { Athlete, Cohort, CoachRequestFilters } from './types';
import { useAthleteData } from './useAthleteData';
import { useAuth } from '../../lib/auth';
import { Login } from '../Login';
import { AthleteDrawer } from './AthleteDrawer';
import { FeedbackModal } from './FeedbackModal';
import { AddAthleteModal } from './AddAthleteModal';
import { DataImportModal } from './DataImportModal';
import { PlacementModal } from './PlacementModal';
import { QuickShareModal } from './QuickShareModal';
import { DataHealthRing } from './DataHealthRing';
import { ReadinessWidget } from './ReadinessWidget';
import { ComparisonView } from './ComparisonView';
import { parseCoachCriteria } from './geminiService';
import {
    Search, List, MessageSquarePlus,
    ChevronRight, ChevronUp, ArrowUpDown, ArrowUp, ArrowDown,
    Plus, AlignJustify, Sparkles, XCircle, Layout, Check,
    Share2, Loader2, TrendingUp
} from 'lucide-react';

// Extracted modules
import {
    ColumnId,
    ALL_COLUMNS,
    PIPELINE_ORDER,
    VIEW_PRESETS,
    CATEGORY_ICONS,
    RECRUITING_COLUMNS,
    ALUMNI_COLUMNS,
    SortConfig,
    CellRenderer,
    useAppV3Filters,
    useAppV3Handlers,
    getStatusColor,
} from './app-v3';

const App: React.FC = () => {
    // Auth check - hooks must all be at top before any conditional returns
    const { user, loading: authLoading } = useAuth();

    // Filter State (must be before useAthleteData since it uses activeCohort)
    const [activeCohort, setActiveCohort] = useState<Cohort>('2026');
    const [activeSport, setActiveSport] = useState<string>('All');
    const [readinessFilter, setReadinessFilter] = useState<'All' | 'Ready' | 'Almost' | 'Incomplete'>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [isMagicSearching, setIsMagicSearching] = useState(false);

    // View State
    const [viewMode, setViewMode] = useState<'dashboard' | 'comparison'>('dashboard');

    // Magic Coach Search State
    const [coachFilters, setCoachFilters] = useState<CoachRequestFilters | null>(null);

    // View State
    const [isGroupedByStatus, setIsGroupedByStatus] = useState(false);
    const [selectedAthlete, setSelectedAthlete] = useState<Athlete | null>(null);
    const [athleteFocusField, setAthleteFocusField] = useState<string | null>(null);

    // Modals
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);

    // Placement Modal State
    const [placingAthlete, setPlacingAthlete] = useState<Athlete | null>(null);

    // Share Modal State
    const [shareAthlete, setShareAthlete] = useState<Athlete | null>(null);

    const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

    // Column & Sort State
    const [visibleColumnIds, setVisibleColumnIds] = useState<ColumnId[]>(RECRUITING_COLUMNS);
    const [sortConfigs, setSortConfigs] = useState<SortConfig[]>([]);
    const [showColumnMenu, setShowColumnMenu] = useState(false);

    // Editing State
    const [editingCell, setEditingCell] = useState<{ id: string; colId: string; value: any } | null>(null);

    // Data State - from Supabase via hook (only fetch when authenticated)
    const { athletes, loading: athletesLoading, error: athletesError, updateAthlete: updateAthleteDb, addAthlete: addAthleteDb } = useAthleteData(user ? activeCohort : undefined);

    // --- Filtering & Sorting (extracted hook) ---
    const { filteredAthletes, groupedAthletes } = useAppV3Filters({
        athletes: athletes || [],
        activeCohort,
        activeSport,
        searchQuery,
        coachFilters,
        readinessFilter,
        sortConfigs,
        isGroupedByStatus,
    });

    // --- Event Handlers (extracted hook) ---
    const {
        handleCohortChange,
        handleUpdateAthlete,
        handleCellCommit,
        handleSort,
        handleQuickFix,
        handleMagicSearch,
        handleClearCoachFilters,
    } = useAppV3Handlers({
        athletes: athletes || [],
        activeCohort,
        selectedAthlete,
        sortConfigs,
        visibleColumnIds,
        updateAthleteDb,
        setActiveCohort,
        setViewMode,
        setVisibleColumnIds,
        setIsGroupedByStatus,
        setReadinessFilter,
        setPlacingAthlete,
        setSelectedAthlete,
        setEditingCell,
        setSortConfigs,
        setAthleteFocusField,
        setCoachFilters,
        setSearchQuery,
        setActiveSport,
        setIsMagicSearching,
        parseCoachCriteria,
    });

    // Auth guards - AFTER all hooks
    if (authLoading) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-950">
                <Loader2 className="animate-spin text-indigo-400" size={48} />
            </div>
        );
    }

    if (!user) {
        return <Login />;
    }

    // --- Local Handlers (not extracted) ---
    const handlePlacementConfirm = async (data: { university: string; division: string; year: number; scholarshipAmount: number; moveToHistoric: boolean }) => {
        if (!placingAthlete) return;

        const updatedData: Partial<Athlete> = {
            status: 'Placed',
            cohort: data.moveToHistoric ? 'Historic' : placingAthlete.cohort,
            commitment: {
                university: data.university,
                division: data.division,
                year: data.year,
                scholarshipAmount: data.scholarshipAmount
            },
            placement: {
                ...placingAthlete.placement,
                season: `Fall ${data.year}`
            }
        };

        const updated = await updateAthleteDb(placingAthlete.id, updatedData);

        // Close modal and drawer
        setPlacingAthlete(null);
        if (updated && selectedAthlete && selectedAthlete.id === updated.id) {
            setSelectedAthlete(updated);
        }
    };

    const handleAddAthlete = async (newAthlete: Athlete) => {
        await addAthleteDb(newAthlete);
    };

    const handleImportAthletes = async (imported: Athlete[]) => {
        // Import athletes one by one (could be optimized with bulk insert)
        for (const athlete of imported) {
            await addAthleteDb(athlete);
        }
    };

    const toggleGroup = (status: string) => {
        setCollapsedGroups(prev => ({ ...prev, [status]: !prev[status] }));
    };

    const CohortTab = ({ label, value }: { label: string; value: Cohort }) => (
        <button
            onClick={() => handleCohortChange(value)}
            className={`px-4 py-2.5 font-medium text-xs transition-all duration-200 border-b-2 ${activeCohort === value
                ? (value === 'Historic' ? 'border-amber-500 text-amber-400' : 'border-indigo-500 text-white')
                : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
        >
            {label}
        </button>
    );

    // Cell rendering is handled by the CellRenderer component

    return (
        <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden">

            {/* Sidebar Navigation */}
            <aside className="w-56 bg-slate-950 border-r border-slate-800/60 flex flex-col shrink-0">
                {/* Logo */}
                <div className="p-4 border-b border-slate-800/40">
                    <h1 className="text-base font-bold text-white tracking-tight flex items-center gap-2.5">
                        <span className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-500/20">A</span>
                        <span className="text-slate-200">Athletes USA</span>
                    </h1>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    <div className="px-2 py-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Cohorts</div>
                    {['2026', '2025', 'Historic'].map((c) => (
                        <button
                            key={c}
                            onClick={() => handleCohortChange(c as Cohort)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-all duration-200 ${activeCohort === c && viewMode === 'dashboard'
                                ? 'bg-indigo-500/10 text-indigo-400 shadow-sm'
                                : 'text-slate-500 hover:bg-slate-800/60 hover:text-slate-300'
                                }`}
                        >
                            <div className={`w-1.5 h-1.5 rounded-full transition-colors ${activeCohort === c ? 'bg-indigo-400' : 'bg-slate-700'}`} />
                            {c} Placement
                        </button>
                    ))}

                    <div className="mt-6 px-2 py-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Analysis</div>
                    <button
                        onClick={() => setViewMode('comparison')}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-all duration-200 ${viewMode === 'comparison'
                            ? 'bg-indigo-500/10 text-indigo-400 shadow-sm'
                            : 'text-slate-500 hover:bg-slate-800/60 hover:text-slate-300'
                            }`}
                    >
                        <TrendingUp size={14} /> Comparison Tool
                    </button>
                </nav>

                <div className="p-3 border-t border-slate-800/40">
                    <button
                        onClick={() => setIsFeedbackOpen(true)}
                        className="w-full flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-300 py-2 rounded-lg text-xs font-medium transition-all border border-slate-800 hover:border-slate-700"
                    >
                        <MessageSquarePlus size={13} /> Feedback
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0">

                {viewMode === 'comparison' ? (
                    <ComparisonView athletes={athletes} />
                ) : (
                    <>
                        {/* Top Bar - OMNIBAR IMPLEMENTATION */}
                        <header className="h-14 border-b border-slate-800/80 bg-slate-950/95 flex items-center justify-between px-5 backdrop-blur-xl shrink-0 relative z-[60]">
                            {/* Subtle bottom glow */}
                            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-slate-700/50 to-transparent" />

                            <div className="flex items-center gap-3 flex-1 mr-6">
                                <div className="relative flex-1 max-w-xl group">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors duration-200" size={16} />
                                    <input
                                        type="text"
                                        placeholder="Search athletes or use AI (e.g. '2026 GK under 15k')"
                                        className="bg-slate-900/70 border border-slate-700/60 text-white text-sm pl-10 pr-11 py-2 rounded-lg w-full
                                            placeholder:text-slate-500 focus:bg-slate-900 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none
                                            transition-all duration-200 shadow-inner shadow-black/20"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleMagicSearch()}
                                    />
                                    <button
                                        onClick={handleMagicSearch}
                                        disabled={isMagicSearching || !searchQuery}
                                        className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition-all duration-200 ${coachFilters
                                            ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                                            : 'hover:bg-slate-700/80 text-slate-500 hover:text-indigo-400'
                                            }`}
                                        title="Magic Search"
                                    >
                                        {isMagicSearching ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                                    </button>
                                </div>

                                {/* Gradient divider */}
                                <div className="h-5 w-px bg-gradient-to-b from-transparent via-slate-700 to-transparent" />

                                <div className="flex gap-1.5">
                                    {['All', 'Soccer', 'Golf', 'Tennis'].map(sport => (
                                        <button
                                            key={sport}
                                            onClick={() => setActiveSport(sport)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${activeSport === sport
                                                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30 shadow-sm shadow-indigo-500/10'
                                                : 'bg-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-800/60 border-transparent'
                                                }`}
                                        >
                                            {sport}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex items-center gap-3">

                                {/* ADD ATHLETE BUTTON */}
                                <button
                                    onClick={() => setIsAddModalOpen(true)}
                                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold
                                        shadow-md shadow-emerald-900/40 hover:shadow-lg hover:shadow-emerald-900/30 transition-all duration-200 active:scale-[0.97] border border-emerald-500/30"
                                >
                                    <Plus size={14} strokeWidth={2.5} /> Add Athlete
                                </button>

                                {/* Gradient divider */}
                                <div className="h-5 w-px bg-gradient-to-b from-transparent via-slate-700 to-transparent" />

                                {/* VIEW CUSTOMIZATION */}
                                <div className="relative">
                                    <button
                                        onClick={() => setShowColumnMenu(!showColumnMenu)}
                                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${showColumnMenu
                                            ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                            : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                                            }`}
                                    >
                                        <Layout size={14} />
                                        <span className="hidden lg:inline">Columns</span>
                                    </button>
                                    {showColumnMenu && (
                                        <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-4 z-[100]">
                                            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">View Presets</div>
                                            <div className="flex flex-wrap gap-2 mb-4">
                                                {Object.entries(VIEW_PRESETS).map(([name, cols]) => (
                                                    <button
                                                        key={name}
                                                        onClick={() => setVisibleColumnIds(cols as ColumnId[])}
                                                        className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[10px] border border-slate-700 text-slate-300 transition-colors"
                                                    >
                                                        {name}
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="h-px bg-slate-800 mb-3"></div>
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
                                                                        setVisibleColumnIds(prev =>
                                                                            prev.includes(col.id)
                                                                                ? prev.filter(c => c !== col.id)
                                                                                : [...prev, col.id]
                                                                        );
                                                                    }}
                                                                    className="w-full flex items-center justify-between px-2 py-1 text-sm text-slate-300 hover:bg-slate-800 rounded group transition-colors"
                                                                >
                                                                    <span className="group-hover:text-white truncate">{col.label}</span>
                                                                    {visibleColumnIds.includes(col.id) ? <Check size={14} className="text-emerald-400 shrink-0" /> : <div className="w-3.5 h-3.5 border border-slate-600 rounded shrink-0" />}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </header>

                        {/* Coach Request Banner */}
                        {coachFilters && (
                            <div className="bg-indigo-600 text-white px-6 py-3 flex items-center justify-between animate-in slide-in-from-top-2">
                                <div className="flex items-center gap-3">
                                    <Sparkles className="text-indigo-200" size={18} />
                                    <div className="text-sm">
                                        <span className="font-bold opacity-80 uppercase tracking-wider text-xs mr-2">Coach Request Active:</span>
                                        <span className="font-bold">"{coachFilters.summary}"</span>
                                        <span className="mx-2 opacity-50">•</span>
                                        <span className="opacity-80 text-xs">Filtering by {Object.keys(coachFilters).filter(k => k !== 'summary').join(', ')}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={handleClearCoachFilters}
                                    className="flex items-center gap-1 text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition-colors font-bold"
                                >
                                    <XCircle size={14} /> Clear Request
                                </button>
                            </div>
                        )}

                        {/* Data View */}
                        <div className="flex-1 overflow-hidden flex flex-col px-6 pb-6">

                            {/* READINESS WIDGET - Only for active pipelines */}
                            {activeCohort !== 'Historic' && !coachFilters && (
                                <div className="pt-6">
                                    <ReadinessWidget
                                        athletes={filteredAthletes}
                                        activeFilter={readinessFilter}
                                        onFilterChange={setReadinessFilter}
                                        onQuickFix={handleQuickFix}
                                    />
                                </div>
                            )}

                            <div className="pt-3 mb-2 flex justify-between items-end shrink-0">
                                <div className="flex">
                                    <CohortTab label="2026 Season" value="2026" />
                                    <CohortTab label="2025 Season" value="2025" />
                                    <CohortTab label="Historical Data" value="Historic" />
                                </div>

                                <div className="flex items-center gap-2">
                                    {/* Double Click Tip - More subtle */}
                                    <div className="text-[10px] text-slate-600 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/30">
                                        <div className="w-1 h-1 rounded-full bg-indigo-500/60"></div>
                                        Double-click to edit • Shift+Click to multi-sort
                                    </div>

                                    <button
                                        onClick={() => setIsGroupedByStatus(!isGroupedByStatus)}
                                        className={`flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-md border transition-all duration-200 ${!isGroupedByStatus
                                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25'
                                            : 'bg-slate-900/50 text-slate-500 border-slate-800 hover:bg-slate-800/80 hover:text-slate-400'
                                            }`}
                                    >
                                        {isGroupedByStatus ? <AlignJustify size={12} /> : <List size={12} />}
                                        {isGroupedByStatus ? 'Pipeline View' : 'List View'}
                                    </button>
                                </div>
                            </div>

                            {/* MAIN TABLE VIEW */}
                            <div className={`flex-1 overflow-auto custom-scrollbar bg-slate-900/80 border border-slate-800/80 rounded-xl shadow-lg shadow-black/20 relative`}>
                                <table className="w-full text-left text-sm whitespace-nowrap">
                                    <thead className="bg-slate-950/95 backdrop-blur-xl text-slate-500 text-[10px] font-semibold uppercase tracking-wider">
                                        <tr>
                                            {/* Name is always fixed */}
                                            <th
                                                className="sticky left-0 top-0 z-50 px-4 py-2.5 cursor-pointer hover:text-slate-300 transition-colors group bg-slate-950 border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)]"
                                                onClick={(e) => handleSort('fullName', e)}
                                            >
                                                <div className="flex items-center gap-1">
                                                    Athlete
                                                    {sortConfigs.find(c => c.key === 'fullName') ? (
                                                        sortConfigs.find(c => c.key === 'fullName')?.direction === 'asc' ? <ArrowUp size={14} className="text-indigo-400" /> : <ArrowDown size={14} className="text-indigo-400" />
                                                    ) : <ArrowUpDown size={14} className="opacity-0 group-hover:opacity-50" />}

                                                    {/* Sort Order Badge */}
                                                    {sortConfigs.length > 1 && sortConfigs.findIndex(c => c.key === 'fullName') > -1 && (
                                                        <span className="ml-1 text-[9px] bg-indigo-500 text-white w-3.5 h-3.5 flex items-center justify-center rounded-full font-bold">
                                                            {sortConfigs.findIndex(c => c.key === 'fullName') + 1}
                                                        </span>
                                                    )}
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
                                                        onClick={(e) => colDef.sortable && handleSort(colId, e)}
                                                    >
                                                        <div className="flex items-center gap-1">
                                                            {colDef.label}
                                                            {colDef.sortable && (
                                                                isSorted ? (
                                                                    sortConfigs[sortIndex].direction === 'asc' ? <ArrowUp size={12} className="text-indigo-400" /> : <ArrowDown size={12} className="text-indigo-400" />
                                                                ) : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-40" />
                                                            )}
                                                            {/* Sort Order Badge */}
                                                            {sortConfigs.length > 1 && isSorted && (
                                                                <span className="ml-0.5 text-[8px] bg-indigo-500 text-white w-3 h-3 flex items-center justify-center rounded-full font-bold">
                                                                    {sortIndex + 1}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </th>
                                                );
                                            })}
                                            <th className="sticky right-0 top-0 z-50 px-4 py-2.5 text-right bg-slate-950 border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)]">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800">
                                        {/* Loading State */}
                                        {athletesLoading && (
                                            <tr>
                                                <td colSpan={visibleColumnIds.length + 2} className="p-16 text-center">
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
                                        )}
                                        {/* Empty State */}
                                        {!athletesLoading && filteredAthletes.length === 0 && (
                                            <tr>
                                                <td colSpan={visibleColumnIds.length + 2} className="p-12 text-center text-slate-500">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <Search size={32} className="opacity-20" />
                                                        <p>No athletes found matching your current filters.</p>
                                                        {coachFilters && <p className="text-indigo-400 text-xs">Try clearing the magic search request.</p>}
                                                        {readinessFilter !== 'All' && <p className="text-indigo-400 text-xs">Showing only: <strong>{readinessFilter}</strong> profiles.</p>}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                        {groupedAthletes.map(([status, athletes]) => (
                                            <React.Fragment key={status}>
                                                {/* Group Header (Only if Grouped) */}
                                                {isGroupedByStatus && (
                                                    <tr
                                                        className="bg-slate-800/50 hover:bg-slate-800 cursor-pointer transition-colors"
                                                        onClick={() => toggleGroup(status)}
                                                    >
                                                        {/* Sticky Placeholder for Group Header */}
                                                        <td className="sticky left-0 z-40 bg-slate-900 border-r border-slate-800 px-4 py-2 border-b border-slate-700/50 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.5)]">
                                                            <div className="flex items-center gap-2">
                                                                {collapsedGroups[status] ? <ChevronRight size={16} className="text-slate-400" /> : <ChevronUp size={16} className="text-slate-400" />}
                                                                <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide border ${getStatusColor(status)}`}>
                                                                    {status}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td colSpan={visibleColumnIds.length + 1} className="px-4 py-2 border-b border-slate-700/50">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-xs text-slate-500 font-mono">({athletes.length})</span>
                                                                <div className="h-px bg-slate-700 flex-1 ml-2 opacity-50"></div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}

                                                {/* Group Rows */}
                                                {(!isGroupedByStatus || !collapsedGroups[status]) && athletes.map((athlete) => (
                                                    <tr key={athlete.id} className="hover:bg-slate-800/40 transition-all duration-150 group border-b border-slate-800/40">

                                                        {/* Fixed Name Col */}
                                                        <td className="sticky left-0 z-20 px-4 py-2.5 bg-slate-900/95 group-hover:bg-slate-850 border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)]">
                                                            <div className="flex items-center gap-2.5">
                                                                {/* DATA HEALTH RING - Small interactive for list */}
                                                                <div className="shrink-0">
                                                                    <DataHealthRing
                                                                        athlete={athlete}
                                                                        size="sm"
                                                                        interactive={true}
                                                                        onFix={(field) => {
                                                                            setAthleteFocusField(field);
                                                                            setSelectedAthlete(athlete);
                                                                        }}
                                                                    />
                                                                </div>
                                                                <div
                                                                    className="cursor-pointer group/name min-w-0"
                                                                    onClick={() => { setAthleteFocusField(null); setSelectedAthlete(athlete); }}
                                                                >
                                                                    <div className="font-medium text-sm text-white group-hover/name:text-indigo-400 transition-colors truncate">{athlete.fullName}</div>
                                                                    <div className="text-[10px] text-slate-500 leading-tight">{athlete.citizenship}</div>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Dynamic Cols */}
                                                        {visibleColumnIds.map(colId => (
                                                            <td key={colId} className="px-4 py-2.5 text-sm">
                                                                <CellRenderer
                                                                    athlete={athlete}
                                                                    columnId={colId}
                                                                    editingCell={editingCell}
                                                                    setEditingCell={setEditingCell}
                                                                    onCellCommit={handleCellCommit}
                                                                    onOpenDrawer={(a, field) => {
                                                                        setAthleteFocusField(field || null);
                                                                        setSelectedAthlete(a);
                                                                    }}
                                                                />
                                                            </td>
                                                        ))}

                                                        <td className="sticky right-0 z-20 px-3 py-2.5 text-right bg-slate-900/95 group-hover:bg-slate-850 border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)]">
                                                            <div className="flex items-center justify-end gap-0.5">
                                                                {/* Share Action */}
                                                                <button
                                                                    onClick={() => setShareAthlete(athlete)}
                                                                    className="text-slate-600 hover:text-slate-400 p-1.5 rounded-md hover:bg-slate-700/50 transition-all"
                                                                    title="Share Profile"
                                                                >
                                                                    <Share2 size={13} />
                                                                </button>

                                                                <button
                                                                    onClick={() => { setAthleteFocusField(null); setSelectedAthlete(athlete); }}
                                                                    className="text-slate-500 hover:text-white font-medium text-[10px] px-2.5 py-1 rounded-md hover:bg-slate-700/50 transition-all uppercase tracking-wide"
                                                                >
                                                                    View
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </React.Fragment>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </main>

            {/* Slide-over Drawer with Edit Capability */}
            {selectedAthlete && (
                <AthleteDrawer
                    athlete={selectedAthlete}
                    allAthletes={athletes}
                    initialFocus={athleteFocusField}
                    onClose={() => { setSelectedAthlete(null); setAthleteFocusField(null); }}
                    onSave={handleUpdateAthlete}
                    onShare={(athlete) => setShareAthlete(athlete)}
                />
            )}

            {/* Placement Modal - Triggered when status changes to 'Placed' */}
            <PlacementModal
                isOpen={!!placingAthlete}
                athlete={placingAthlete}
                onClose={() => setPlacingAthlete(null)}
                onConfirm={handlePlacementConfirm}
            />

            {/* Quick Share Modal */}
            <QuickShareModal
                athlete={shareAthlete}
                onClose={() => setShareAthlete(null)}
            />

            {/* Feedback Modal */}
            <FeedbackModal isOpen={isFeedbackOpen} onClose={() => setIsFeedbackOpen(false)} />

            {/* Add Athlete Modal */}
            <AddAthleteModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onAdd={handleAddAthlete}
            />

            {/* Import Modal */}
            <DataImportModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onImport={handleImportAthletes}
            />
        </div>
    );
};

export default App;
