/**
 * useGridKeyboard Hook
 *
 * Handles keyboard navigation for the DataGrid.
 * Supports vim-style j/k navigation, Enter to open, Tab between cells.
 */
import { useEffect, useCallback } from 'react'

/**
 * Keyboard navigation hook for DataGrid
 * @param {Object} params - Hook parameters
 * @param {Array} params.athletes - Athletes array for navigation bounds
 * @param {Array} params.columns - Visible columns for tab navigation
 * @param {Object} params.editingCell - Currently editing cell {athleteId, columnKey}
 * @param {Function} params.setEditingCell - Set editing cell state
 * @param {number} params.selectedRowIndex - Currently selected row index
 * @param {Function} params.setSelectedRowIndex - Set selected row index
 * @param {Object} params.rowVirtualizer - TanStack virtualizer instance
 * @param {Function} params.onSelectAthlete - Callback when athlete selected for detail view
 */
export function useGridKeyboard({
    athletes,
    columns,
    editingCell,
    setEditingCell,
    selectedRowIndex,
    setSelectedRowIndex,
    rowVirtualizer,
    onSelectAthlete
}) {
    const handleKeyDown = useCallback((e) => {
        // Navigation mode (not editing)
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

        // Editing mode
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

            // Wrap to next/prev row
            if (nextColIndex >= columns.length) {
                nextColIndex = 0
                nextRowIndex = currentRowIndex + 1
            } else if (nextColIndex < 0) {
                nextColIndex = columns.length - 1
                nextRowIndex = currentRowIndex - 1
            }

            // Move to next cell if within bounds
            if (nextRowIndex >= 0 && nextRowIndex < athletes.length) {
                setEditingCell({
                    athleteId: athletes[nextRowIndex].id,
                    columnKey: columns[nextColIndex].key
                })
            }
        }
    }, [editingCell, columns, athletes, selectedRowIndex, rowVirtualizer, onSelectAthlete, setEditingCell, setSelectedRowIndex])

    // Attach/detach keyboard listener
    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])
}
