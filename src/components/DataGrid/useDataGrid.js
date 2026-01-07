/**
 * useDataGrid Hook
 *
 * Manages state and business logic for the DataGrid component.
 * Handles column visibility, view switching, selection, and updates.
 */
import { useState, useEffect, useRef, useCallback, useMemo, useTransition } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useAthletes, useUpdateAthlete } from '../../lib/athleteQueries'
import { COLUMNS, SAVED_VIEWS, getColumnsForView, calculateCompleteness } from '../../lib/columnConfig'
import { applySorting, getNextSortConfig } from '../../lib/sortUtils'
import { useGridKeyboard } from './useGridKeyboard'
import { getTaskCounts } from '../../lib/taskService'
import { useToast } from '../ui/Toast'
import { getProfileReadiness } from '../../lib/scoringService'
import { useAuth } from '../../lib/auth'
import { supabase } from '../../lib/supabaseClient'

const ROW_HEIGHT = 44 // Fixed row height for virtualization

/**
 * Custom hook for DataGrid state and handlers
 */
export function useDataGrid({ filters, onUpdate, onSelectAthlete, selectedForExport = [], onSelectionChange }) {
    // Toast for error notifications
    const { toast } = useToast()

    // Auth context for saved columns
    const { user, profile } = useAuth()

    // Placement cycle filter state
    const [placementCycle, setPlacementCycle] = useState('')

    // Smart filter state (division, budget, readiness)
    const [smartFilters, setSmartFilters] = useState({
        divisions: [],
        budgetMin: null,
        budgetMax: null,
        readiness: null
    })

    // Merge placement cycle with external filters
    const mergedFilters = useMemo(() => {
        if (!placementCycle) return filters
        return { ...filters, placementCycle }
    }, [filters, placementCycle])

    // TanStack Query for data fetching
    // isLoading = true only on first load (no cached data) - show skeleton
    // isFetching = true during any fetch (including background refetch) - show subtle indicator
    // Stale-while-revalidate: show cached data immediately, refresh in background
    const { data: athletes = [], isLoading, isFetching, error, refetch } = useAthletes(mergedFilters)
    const isBackgroundRefresh = isFetching && !isLoading && athletes.length > 0
    const updateMutation = useUpdateAthlete()

    // Transition for non-urgent updates (like column changes)
    const [isPending, startTransition] = useTransition()

    // UI State
    const [currentView, setCurrentView] = useState('recruiting')
    const [visibleColumns, setVisibleColumns] = useState(() => {
        // First load: check localStorage for immediate render
        // Profile columns will be synced via useEffect once profile loads
        const saved = localStorage.getItem('dataGridColumns')
        return saved ? JSON.parse(saved) : getColumnsForView('recruiting').map(c => c.key)
    })
    const [hasLoadedFromProfile, setHasLoadedFromProfile] = useState(false)

    // Sync columns from profile when it loads (once per session)
    useEffect(() => {
        if (profile?.saved_columns?.length > 0 && !hasLoadedFromProfile) {
            // Filter out any invalid column keys that may have been removed
            const validColumns = profile.saved_columns.filter(key =>
                COLUMNS.some(c => c.key === key)
            )
            if (validColumns.length > 0) {
                setVisibleColumns(validColumns)
                setCurrentView('custom') // Mark as custom view
            }
            setHasLoadedFromProfile(true)
        } else if (profile && !profile.saved_columns && !hasLoadedFromProfile) {
            // Profile loaded but no saved columns - mark as loaded
            setHasLoadedFromProfile(true)
        }
    }, [profile, hasLoadedFromProfile])
    const [editingCell, setEditingCell] = useState(null)
    const [showColumnPicker, setShowColumnPicker] = useState(false)
    const [showIncompleteOnly, setShowIncompleteOnly] = useState(false)
    const [selectedRowIndex, setSelectedRowIndex] = useState(-1)
    const [taskCounts, setTaskCounts] = useState({})
    const parentRef = useRef(null)

    // Sort state - persisted to localStorage
    const [sortConfig, setSortConfig] = useState(() => {
        try {
            const saved = localStorage.getItem('dataGridSort')
            return saved ? JSON.parse(saved) : { columnKey: null, direction: 'asc' }
        } catch {
            return { columnKey: null, direction: 'asc' }
        }
    })

    // Persist sort config
    useEffect(() => {
        localStorage.setItem('dataGridSort', JSON.stringify(sortConfig))
    }, [sortConfig])

    // Calculate incomplete athletes
    const incompleteAthletes = useMemo(() =>
        athletes.filter(a => !calculateCompleteness(a).isComplete),
        [athletes]
    )

    // Apply smart filters (division, budget, readiness)
    const smartFilteredAthletes = useMemo(() => {
        let result = athletes

        // Filter by divisions
        if (smartFilters.divisions?.length > 0) {
            result = result.filter(a => {
                // Check eligible divisions for athlete
                const eligibleDivs = [
                    a.eligible_ncaa_d1 && 'D1',
                    a.eligible_ncaa_d2 && 'D2',
                    a.eligible_ncaa_d3 && 'D3',
                    a.eligible_naia && 'NAIA',
                    a.eligible_njcaa && 'NJCAA'
                ].filter(Boolean)
                return smartFilters.divisions.some(d => eligibleDivs.includes(d))
            })
        }

        // Filter by budget range
        if (smartFilters.budgetMin != null) {
            result = result.filter(a => (a.budget_min || 0) >= smartFilters.budgetMin)
        }
        if (smartFilters.budgetMax != null) {
            result = result.filter(a => (a.budget_min || 0) <= smartFilters.budgetMax)
        }

        // Filter by profile readiness
        if (smartFilters.readiness) {
            result = result.filter(a => {
                const readiness = getProfileReadiness(a)
                return readiness.level === smartFilters.readiness
            })
        }

        return result
    }, [athletes, smartFilters])

    // Filter athletes by completeness if toggle is on
    const filteredAthletes = useMemo(() => {
        if (!showIncompleteOnly) return smartFilteredAthletes
        return smartFilteredAthletes.filter(a => !calculateCompleteness(a).isComplete)
    }, [smartFilteredAthletes, showIncompleteOnly])

    // Apply sorting AFTER filtering
    const sortedAthletes = useMemo(() => {
        return applySorting(filteredAthletes, sortConfig)
    }, [filteredAthletes, sortConfig])

    // Sort handler - toggles direction on same column, starts asc on new column
    const handleSort = useCallback((columnKey) => {
        setSortConfig(prev => getNextSortConfig(prev, columnKey))
    }, [])

    // Fetch task counts for all athletes
    useEffect(() => {
        if (athletes.length === 0) return
        const ids = athletes.map(a => a.id)
        getTaskCounts(ids).then(setTaskCounts).catch(() => {})
    }, [athletes])

    // Virtual row renderer for 10K+ athlete support
    const rowVirtualizer = useVirtualizer({
        count: sortedAthletes.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => ROW_HEIGHT,
        overscan: 10,
    })

    // Filtered columns based on visibility
    const columns = useMemo(() =>
        COLUMNS.filter(c => visibleColumns.includes(c.key)),
        [visibleColumns]
    )

    // Generate CSS Grid template columns
    const gridTemplateColumns = useMemo(() => {
        const stickyWidths = '40px 50px 36px 180px' // select, completeness, view, scores
        const dynamicWidths = columns.map(col => `${col.width}px`).join(' ')
        return `${stickyWidths} ${dynamicWidths}`
    }, [columns])

    // Keyboard navigation (extracted hook)
    useGridKeyboard({
        athletes: sortedAthletes,
        columns,
        editingCell,
        setEditingCell,
        selectedRowIndex,
        setSelectedRowIndex,
        rowVirtualizer,
        onSelectAthlete
    })

    // Selection helpers
    const isSelected = useCallback(
        (athlete) => selectedForExport.some(a => a.id === athlete.id),
        [selectedForExport]
    )

    const toggleSelection = useCallback((athlete) => {
        if (isSelected(athlete)) {
            onSelectionChange?.(selectedForExport.filter(a => a.id !== athlete.id))
        } else {
            onSelectionChange?.([...selectedForExport, athlete])
        }
    }, [isSelected, selectedForExport, onSelectionChange])

    const toggleAll = useCallback(() => {
        if (selectedForExport.length === sortedAthletes.length) {
            onSelectionChange?.([])
        } else {
            onSelectionChange?.([...sortedAthletes])
        }
    }, [selectedForExport, sortedAthletes, onSelectionChange])

    // Persist column visibility
    useEffect(() => {
        localStorage.setItem('dataGridColumns', JSON.stringify(visibleColumns))
    }, [visibleColumns])

    // Handle athlete field updates
    const handleUpdate = useCallback(async (athleteId, field, value) => {
        const athlete = sortedAthletes.find(a => a.id === athleteId)
        try {
            await updateMutation.mutateAsync({ id: athleteId, updates: { [field]: value } })
            onUpdate?.({ athlete, field, value, success: true })
        } catch (err) {
            console.error('Failed to update:', err)
            // Show error toast - value was rolled back automatically by optimistic update
            toast.error(`Failed to save ${field}. Changes reverted.`)
            onUpdate?.({ athlete, field, value, success: false, error: err })
        }
    }, [sortedAthletes, updateMutation, onUpdate, toast])

    // Handle view switching - use transition for smooth column changes
    const handleViewChange = useCallback((viewKey) => {
        setCurrentView(viewKey)
        const view = SAVED_VIEWS[viewKey]

        // Wrap column changes in startTransition for non-blocking render
        // This prevents UI freeze when switching to "All Columns" (105+ columns)
        startTransition(() => {
            if (view.columns) {
                setVisibleColumns(view.columns)
            } else {
                setVisibleColumns(COLUMNS.map(c => c.key))
            }
        })
    }, [startTransition])

    // Toggle column visibility
    const toggleColumn = useCallback((columnKey) => {
        setVisibleColumns(prev => {
            if (prev.includes(columnKey)) {
                return prev.filter(k => k !== columnKey)
            }
            return [...prev, columnKey]
        })
    }, [])

    // Clear all smart filters
    const clearSmartFilters = useCallback(() => {
        setSmartFilters({
            divisions: [],
            budgetMin: null,
            budgetMax: null,
            readiness: null
        })
    }, [])

    // Save current columns as user's default view
    const [isSavingView, setIsSavingView] = useState(false)
    const saveView = useCallback(async () => {
        if (!user) {
            toast.error('Please log in to save your view')
            return false
        }

        setIsSavingView(true)
        try {
            const { error } = await supabase
                .from('user_profiles')
                .update({ saved_columns: visibleColumns })
                .eq('id', user.id)

            if (error) {
                console.error('Failed to save view:', error)
                toast.error('Failed to save view. Please try again.')
                return false
            }

            toast.success('View saved as your default')
            setCurrentView('custom') // Mark as custom view
            return true
        } catch (err) {
            console.error('Save view error:', err)
            toast.error('Failed to save view')
            return false
        } finally {
            setIsSavingView(false)
        }
    }, [user, visibleColumns, toast])

    return {
        // Data
        athletes: sortedAthletes,
        filteredCount: filteredAthletes.length,
        totalAthletes: athletes.length,
        incompleteCount: incompleteAthletes.length,
        isLoading,                    // First load (no cached data) - show skeleton
        isBackgroundRefresh,          // Background refresh (has data) - show subtle indicator
        error,
        refetch,
        columns,
        gridTemplateColumns,
        taskCounts,

        // UI State
        currentView,
        visibleColumns,
        isColumnChangePending: isPending, // True during column view transitions
        editingCell,
        setEditingCell,
        showColumnPicker,
        setShowColumnPicker,
        showIncompleteOnly,
        setShowIncompleteOnly,
        placementCycle,
        setPlacementCycle,
        selectedRowIndex,
        setSelectedRowIndex,
        parentRef,
        rowVirtualizer,

        // Smart filters
        smartFilters,
        setSmartFilters,
        clearSmartFilters,

        // Sort state
        sortConfig,
        handleSort,

        // Handlers
        handleUpdate,
        handleViewChange,
        toggleColumn,
        isSelected,
        toggleSelection,
        toggleAll,

        // Save view
        saveView,
        isSavingView
    }
}
