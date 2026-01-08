
import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Athlete, Cohort, CoachRequestFilters } from './types';
import { useAthleteData } from './useAthleteData';
import { useGlobalSearch } from './useGlobalSearch';
import { useAuth } from '../../lib/auth';
import { useViewport } from '../../lib/useViewport';
import { Login } from '../Login';
import { ReadinessWidget } from './ReadinessWidget';
import { parseCoachCriteria } from './geminiService';
import { Loader2 } from 'lucide-react';
import { MobileHeader } from './MobileHeader';
import { MobileBottomNav } from './MobileBottomNav';
import { MobileFilterSheet } from './MobileFilterSheet';

// Lazy load heavy components for better initial bundle size
const AthleteDrawer = lazy(() => import('./AthleteDrawerV2').then(m => ({ default: m.AthleteDrawerV2 })));
const ComparisonView = lazy(() => import('./ComparisonViewV2').then(m => ({ default: m.ComparisonViewV2 })));
const FeedbackModal = lazy(() => import('./FeedbackModal').then(m => ({ default: m.FeedbackModal })));
const FeedbackPanel = lazy(() => import('./FeedbackPanel').then(m => ({ default: m.FeedbackPanel })));
const AddAthleteModal = lazy(() => import('./AddAthleteModal').then(m => ({ default: m.AddAthleteModal })));
const DataImportModal = lazy(() => import('./DataImportModal').then(m => ({ default: m.DataImportModal })));
const PlacementModal = lazy(() => import('./PlacementModal').then(m => ({ default: m.PlacementModal })));
const QuickShareModal = lazy(() => import('./QuickShareModal').then(m => ({ default: m.QuickShareModal })));

// Extracted modules
import {
    ColumnId,
    RECRUITING_COLUMNS,
    ALL_COLUMNS,
    SortConfig,
    useAppV3Filters,
    useAppV3Handlers,
    Sidebar,
    HeaderBar,
    AthleteTable,
    CoachRequestBanner,
    DataViewToolbar,
    QuickFilterBar,
} from './app-v3';

const App: React.FC = () => {
    // Auth check - hooks must all be at top before any conditional returns
    const { user, profile, loading: authLoading } = useAuth();
    const { isMobile } = useViewport();

    // Filter State (must be before useAthleteData since it uses activeCohort)
    const [activeCohort, setActiveCohort] = useState<Cohort>('2026');
    const [activeSport, setActiveSport] = useState<string>('All');
    const [activePosition, setActivePosition] = useState<string>('All');
    const [budgetRange, setBudgetRange] = useState<[number, number]>([0, 50000]);
    const [statusFilter, setStatusFilter] = useState<string>('All');
    const [eligibilityFilter, setEligibilityFilter] = useState<string>('All');
    const [genderFilter, setGenderFilter] = useState<string>('All');
    const [readinessFilter, setReadinessFilter] = useState<'All' | 'Ready' | 'Almost' | 'Incomplete'>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [isMagicSearching, setIsMagicSearching] = useState(false);
    const [isGlobalSearch, setIsGlobalSearch] = useState(false);

    // Global search hook for cross-cohort searching
    const globalSearch = useGlobalSearch();

    // View State
    const [viewMode, setViewMode] = useState<'dashboard' | 'comparison'>('dashboard');

    // Comparison View Initial Selection (from "View Comp" in drawer)
    const [comparisonInitial, setComparisonInitial] = useState<{ prospectId: string; matchId: string } | null>(null);

    // Magic Coach Search State
    const [coachFilters, setCoachFilters] = useState<CoachRequestFilters | null>(null);

    // View State
    const [isGroupedByStatus, setIsGroupedByStatus] = useState(false);
    const [selectedAthlete, setSelectedAthlete] = useState<Athlete | null>(null);
    const [athleteFocusField, setAthleteFocusField] = useState<string | null>(null);

    // Modals
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const [isTicketPanelOpen, setIsTicketPanelOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

    // Placement Modal State
    const [placingAthlete, setPlacingAthlete] = useState<Athlete | null>(null);

    // Share Modal State
    const [shareAthlete, setShareAthlete] = useState<Athlete | null>(null);

    const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

    // Column & Sort State
    const [visibleColumnIds, setVisibleColumnIds] = useState<ColumnId[]>(RECRUITING_COLUMNS);
    const [sortConfigs, setSortConfigs] = useState<SortConfig[]>([]);
    const [showColumnMenu, setShowColumnMenu] = useState(false);
    const [hasLoadedSavedColumns, setHasLoadedSavedColumns] = useState(false);

    // Load saved columns from user profile
    useEffect(() => {
        if (profile?.saved_columns?.length > 0 && !hasLoadedSavedColumns) {
            // Filter out invalid columns (in case some were removed from the system)
            const validColumns = (profile.saved_columns as string[]).filter((col: string) =>
                ALL_COLUMNS.some(c => c.id === col)
            );
            if (validColumns.length > 0) {
                setVisibleColumnIds(validColumns as ColumnId[]);
            }
            setHasLoadedSavedColumns(true);
        }
    }, [profile, hasLoadedSavedColumns]);

    // Editing State
    const [editingCell, setEditingCell] = useState<{ id: string; colId: string; value: any } | null>(null);

    // Data State - from Supabase via hook (only fetch when authenticated)
    const { athletes, loading: athletesLoading, error: athletesError, refetch: refetchAthletes, updateAthlete: updateAthleteDb, addAthlete: addAthleteDb } = useAthleteData(user ? activeCohort : undefined);

    // --- Filtering & Sorting (extracted hook) ---
    const { filteredAthletes, groupedAthletes } = useAppV3Filters({
        athletes: athletes || [],
        activeCohort,
        activeSport,
        activePosition,
        searchQuery: isGlobalSearch ? '' : searchQuery, // Don't filter locally when global search is active
        coachFilters,
        readinessFilter,
        sortConfigs,
        isGroupedByStatus,
        budgetRange,
        statusFilter,
        eligibilityFilter,
        genderFilter,
    });

    // Use global search results when active, otherwise use filtered athletes
    const displayAthletes = isGlobalSearch && searchQuery.length >= 2
        ? globalSearch.results
        : filteredAthletes;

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
            <div className="flex h-screen items-center justify-center bg-[var(--fm-bg-primary)]">
                <Loader2 className="animate-spin text-[var(--fm-pink)]" size={48} />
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

    const handleViewComparison = (prospectId: string, matchId: string) => {
        // Close the drawer and navigate to comparison view with pre-selected athletes
        setSelectedAthlete(null);
        setAthleteFocusField(null);
        setComparisonInitial({ prospectId, matchId });
        setViewMode('comparison');
    };

    return (
        <div className="flex h-screen bg-[var(--fm-bg-primary)] text-slate-200 overflow-hidden">

            {/* Mobile Header - Fixed at top on mobile */}
            <MobileHeader
                searchQuery={searchQuery}
                onSearchChange={(query) => {
                    setSearchQuery(query);
                    // Trigger global search when enabled and query is long enough
                    if (isGlobalSearch && query.length >= 2) {
                        globalSearch.search(query);
                    } else if (isGlobalSearch && query.length < 2) {
                        globalSearch.clear();
                    }
                }}
                onSearchSubmit={handleMagicSearch}
                onFilterOpen={() => setIsMobileFilterOpen(true)}
                onAddAthleteOpen={() => setIsAddModalOpen(true)}
                isMagicSearching={isMagicSearching}
                hasActiveFilters={activeSport !== 'All' || readinessFilter !== 'All'}
                viewMode={viewMode}
                isGlobalSearch={isGlobalSearch}
                onGlobalSearchToggle={() => {
                    setIsGlobalSearch(!isGlobalSearch);
                    // Clear results when toggling off
                    if (isGlobalSearch) {
                        globalSearch.clear();
                    } else if (searchQuery.length >= 2) {
                        // Trigger search when toggling on with existing query
                        globalSearch.search(searchQuery);
                    }
                }}
                isGlobalSearchLoading={globalSearch.loading}
            />

            {/* Mobile Bottom Nav - Fixed at bottom on mobile */}
            <MobileBottomNav
                activeCohort={activeCohort}
                viewMode={viewMode}
                onCohortChange={handleCohortChange}
                onViewModeChange={setViewMode}
            />

            {/* Mobile Filter Sheet */}
            <MobileFilterSheet
                isOpen={isMobileFilterOpen}
                onClose={() => setIsMobileFilterOpen(false)}
                activeSport={activeSport}
                onSportChange={setActiveSport}
                readinessFilter={readinessFilter}
                onReadinessChange={setReadinessFilter}
            />

            {/* Sidebar Navigation - Hidden on mobile */}
            <Sidebar
                activeCohort={activeCohort}
                viewMode={viewMode}
                onCohortChange={handleCohortChange}
                onViewModeChange={setViewMode}
                onFeedbackOpen={() => setIsFeedbackOpen(true)}
                onTicketPanelOpen={() => setIsTicketPanelOpen(true)}
            />

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">

                {viewMode === 'comparison' ? (
                    <Suspense fallback={<div className="flex items-center justify-center p-8"><Loader2 className="animate-spin" /></div>}>
                        <ComparisonView athletes={athletes} initialSelection={comparisonInitial} />
                    </Suspense>
                ) : (
                    <>
                        {/* Top Bar - Search + Add + Columns */}
                        <HeaderBar
                            searchQuery={searchQuery}
                            coachFilters={coachFilters}
                            isMagicSearching={isMagicSearching}
                            showColumnMenu={showColumnMenu}
                            visibleColumnIds={visibleColumnIds}
                            onSearchChange={setSearchQuery}
                            onSearchSubmit={handleMagicSearch}
                            onAddAthleteOpen={() => setIsAddModalOpen(true)}
                            onColumnMenuToggle={() => setShowColumnMenu(!showColumnMenu)}
                            onVisibleColumnsChange={setVisibleColumnIds}
                        />

                        {/* Quick Filter Bar - Above table */}
                        <QuickFilterBar
                            activeSport={activeSport}
                            onSportChange={setActiveSport}
                            activePosition={activePosition}
                            onPositionChange={setActivePosition}
                            budgetRange={budgetRange}
                            budgetMax={50000}
                            onBudgetChange={setBudgetRange}
                            statusFilter={statusFilter}
                            onStatusChange={setStatusFilter}
                            eligibilityFilter={eligibilityFilter}
                            onEligibilityChange={setEligibilityFilter}
                            genderFilter={genderFilter}
                            onGenderChange={setGenderFilter}
                            filteredCount={displayAthletes.length}
                            totalCount={(athletes || []).length}
                        />

                        {/* Coach Request Banner */}
                        {coachFilters && (
                            <CoachRequestBanner
                                filters={coachFilters}
                                onClear={handleClearCoachFilters}
                                resultCount={displayAthletes.length}
                            />
                        )}

                        {/* Data View */}
                        <div className="flex-1 overflow-hidden flex flex-col px-8 pb-6">

                            {/* READINESS WIDGET - Only for active pipelines */}
                            {activeCohort !== 'Historic' && !coachFilters && !isGlobalSearch && (
                                <div className="pt-8 mb-4">
                                    <ReadinessWidget
                                        athletes={displayAthletes}
                                        activeFilter={readinessFilter}
                                        onFilterChange={setReadinessFilter}
                                        onQuickFix={handleQuickFix}
                                    />
                                </div>
                            )}

                            <DataViewToolbar
                                activeCohort={activeCohort}
                                isGroupedByStatus={isGroupedByStatus}
                                onCohortChange={handleCohortChange}
                                onToggleGrouping={() => setIsGroupedByStatus(!isGroupedByStatus)}
                            />

                            {/* MAIN TABLE VIEW */}
                            <AthleteTable
                                athletes={displayAthletes}
                                groupedAthletes={isGlobalSearch ? [['Search Results', displayAthletes]] : groupedAthletes}
                                visibleColumnIds={visibleColumnIds}
                                sortConfigs={sortConfigs}
                                isGroupedByStatus={isGlobalSearch ? false : isGroupedByStatus}
                                collapsedGroups={collapsedGroups}
                                editingCell={editingCell}
                                activeCohort={activeCohort}
                                isLoading={isGlobalSearch ? globalSearch.loading : athletesLoading}
                                error={isGlobalSearch ? globalSearch.error : athletesError}
                                coachFilters={coachFilters}
                                readinessFilter={readinessFilter}
                                isGlobalSearch={isGlobalSearch}
                                onSort={handleSort}
                                onToggleGroup={toggleGroup}
                                onSelectAthlete={setSelectedAthlete}
                                onShareAthlete={setShareAthlete}
                                onCellCommit={handleCellCommit}
                                setEditingCell={setEditingCell}
                                setAthleteFocusField={setAthleteFocusField}
                                onRetry={refetchAthletes}
                            />
                        </div>
                    </>
                )}
            </main>

            {/* Lazy-loaded components wrapped in Suspense */}
            <Suspense fallback={null}>
                {/* Slide-over Drawer with Edit Capability */}
                {selectedAthlete && (
                    <AthleteDrawer
                        athlete={selectedAthlete}
                        allAthletes={athletes}
                        initialFocus={athleteFocusField}
                        onClose={() => { setSelectedAthlete(null); setAthleteFocusField(null); }}
                        onSave={handleUpdateAthlete}
                        onShare={(athlete) => setShareAthlete(athlete)}
                        onViewComparison={handleViewComparison}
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

                {/* Feedback Ticket Panel */}
                <FeedbackPanel
                    isOpen={isTicketPanelOpen}
                    onClose={() => setIsTicketPanelOpen(false)}
                    onNewTicket={() => {
                        setIsTicketPanelOpen(false);
                        setIsFeedbackOpen(true);
                    }}
                />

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
            </Suspense>
        </div>
    );
};

export default App;
