/**
 * useDataGrid Hook
 *
 * Manages all state and business logic for the DataGrid component.
 * Handles column visibility, view switching, selection, and keyboard navigation.
 */
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useAthletes, useUpdateAthlete, usePrefetchAthlete } from '../../lib/athleteQueries'
import { COLUMNS, SAVED_VIEWS, getColumnsForView } from '../../lib/columnConfig'

const ROW_HEIGHT = 44 // Fixed row height for virtualization

/**
 * Custom hook for DataGrid state and handlers
 * @param {Object} filters - Filter criteria for athletes query
 * @param {Function} onUpdate - Callback when athlete is updated
 * @param {Function} onSelectAthlete - Callback when athlete is selected for detail view
 * @param {Array} selectedForExport - Currently selected athletes for export
 * @param {Function} onSelectionChange - Callback when selection changes
 */
export function useDataGrid({ filters, onUpdate, onSelectAthlete, selectedForExport = [], onSelectionChange }) {
    // TanStack Query for data fetching
    const { data: athletes = [], isLoading: loading, error, refetch } = useAthletes(filters)
    const updateMutation = useUpdateAthlete()
    const prefetchAthlete = usePrefetchAthlete()

    // UI State
    const [currentView, setCurrentView] = useState('recruiting')
    const [visibleColumns, setVisibleColumns] = useState(() => {
        const saved = localStorage.getItem('dataGridColumns')
        return saved ? JSON.parse(saved) : getColumnsForView('recruiting').map(c => c.key)
    })
    const [editingCell, setEditingCell] = useState(null)
    const [showColumnPicker, setShowColumnPicker] = useState(false)
    const [selectedRowIndex, setSelectedRowIndex] = useState(-1)
    const parentRef = useRef(null)

    // Virtual row renderer for 10K+ athlete support
    const rowVirtualizer = useVirtualizer({
        count: athletes.length,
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
        const stickyWidths = '40px 50px 36px' // select, completeness, view
        const dynamicWidths = columns.map(col => `${col.width}px`).join(' ')
        return `${stickyWidths} ${dynamicWidths}`
    }, [columns])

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
        if (selectedForExport.length === athletes.length) {
            onSelectionChange?.([])
        } else {
            onSelectionChange?.([...athletes])
        }
    }, [selectedForExport, athletes, onSelectionChange])

    // Persist column visibility
    useEffect(() => {
        localStorage.setItem('dataGridColumns', JSON.stringify(visibleColumns))
    }, [visibleColumns])

    // Handle athlete field updates
    const handleUpdate = useCallback(async (athleteId, field, value) => {
        const athlete = athletes.find(a => a.id === athleteId)
        try {
            await updateMutation.mutateAsync({ id: athleteId, updates: { [field]: value } })
            onUpdate?.({ athlete, field, value, success: true })
        } catch (err) {
            console.error('Failed to update:', err)
            onUpdate?.({ athlete, field, value, success: false, error: err })
        }
    }, [athletes, updateMutation, onUpdate])

    // Handle view switching
    const handleViewChange = useCallback((viewKey) => {
        setCurrentView(viewKey)
        const view = SAVED_VIEWS[viewKey]
        if (view.columns) {
            setVisibleColumns(view.columns)
        } else {
            setVisibleColumns(COLUMNS.map(c => c.key))
        }
    }, [])

    // Toggle column visibility
    const toggleColumn = useCallback((columnKey) => {
        setVisibleColumns(prev => {
            if (prev.includes(columnKey)) {
                return prev.filter(k => k !== columnKey)
            }
            return [...prev, columnKey]
        })
    }, [])

    // Keyboard navigation handler
    const handleKeyDown = useCallback((e) => {
        if (!editingCell) {
            // j/k navigation (vim-style)
            if (e.key === 'j' || e.key === 'ArrowDown') {
                e.preventDefault()
                setSelectedRowIndex(prev => {
                    const next = Math.min(prev + 1, athletes.length - 1)
                    rowVirtualizer.scrollToIndex(next, { align: 'auto' })
                    return next
                })
                return
            }
            if (e.key === 'k' || e.key === 'ArrowUp') {
                e.preventDefault()
                setSelectedRowIndex(prev => {
                    const next = Math.max(prev - 1, 0)
                    rowVirtualizer.scrollToIndex(next, { align: 'auto' })
                    return next
                })
                return
            }
            // Enter to open detail panel
            if (e.key === 'Enter' && selectedRowIndex >= 0 && athletes[selectedRowIndex]) {
                e.preventDefault()
                onSelectAthlete?.(athletes[selectedRowIndex])
                return
            }
            return
        }

        // Escape to cancel editing
        if (e.key === 'Escape') {
            e.preventDefault()
            setEditingCell(null)
            return
        }

        // Tab navigation while editing
        if (e.key === 'Tab') {
            e.preventDefault()
            const currentColIndex = columns.findIndex(c => c.key === editingCell.columnKey)
            const currentRowIndex = athletes.findIndex(a => a.id === editingCell.athleteId)

            let nextColIndex = e.shiftKey ? currentColIndex - 1 : currentColIndex + 1
            let nextRowIndex = currentRowIndex

            if (nextColIndex >= columns.length) {
                nextColIndex = 0
                nextRowIndex = currentRowIndex + 1
            } else if (nextColIndex < 0) {
                nextColIndex = columns.length - 1
                nextRowIndex = currentRowIndex - 1
            }

            if (nextRowIndex >= 0 && nextRowIndex < athletes.length) {
                setEditingCell({
                    athleteId: athletes[nextRowIndex].id,
                    columnKey: columns[nextColIndex].key
                })
            }
        }
    }, [editingCell, columns, athletes, selectedRowIndex, rowVirtualizer, onSelectAthlete])

    // Attach keyboard listener
    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])

    return {
        // Data
        athletes,
        loading,
        error,
        refetch,
        columns,
        gridTemplateColumns,

        // UI State
        currentView,
        visibleColumns,
        editingCell,
        setEditingCell,
        showColumnPicker,
        setShowColumnPicker,
        selectedRowIndex,
        setSelectedRowIndex,
        parentRef,
        rowVirtualizer,

        // Handlers
        handleUpdate,
        handleViewChange,
        toggleColumn,
        isSelected,
        toggleSelection,
        toggleAll
    }
}
