/**
 * DataGrid - Main athlete data grid component
 *
 * Orchestrates the data grid by composing:
 * - useDataGrid hook for state management
 * - GridToolbar for view tabs and column picker toggle
 * - ColumnPicker for column visibility controls
 * - GridVirtualTable for virtualized data rendering
 */
import { useDataGrid } from './useDataGrid'
import { GridToolbar } from './GridToolbar'
import { ColumnPicker } from './ColumnPicker'
import { GridVirtualTable } from './GridVirtualTable'
import { SkeletonTable } from '../SkeletonRow'
import { InsightsBar } from '../InsightsBar'
import { Button, Icon } from '../ui'

export function DataGrid({ filters, onUpdate, onSelectAthlete, selectedForExport = [], onSelectionChange }) {
    const grid = useDataGrid({
        filters,
        onUpdate,
        onSelectAthlete,
        selectedForExport,
        onSelectionChange
    })

    const {
        athletes,
        totalAthletes,
        incompleteCount,
        loading,
        error,
        refetch,
        columns,
        gridTemplateColumns,
        taskCounts,
        currentView,
        visibleColumns,
        editingCell,
        setEditingCell,
        showColumnPicker,
        setShowColumnPicker,
        showIncompleteOnly,
        setShowIncompleteOnly,
        selectedRowIndex,
        setSelectedRowIndex,
        parentRef,
        rowVirtualizer,
        handleUpdate,
        handleViewChange,
        toggleColumn,
        isSelected,
        toggleSelection,
        toggleAll
    } = grid

    // Loading state
    if (loading) {
        return (
            <div className="data-grid-container">
                <SkeletonTable rows={12} columns={visibleColumns.length || 8} />
            </div>
        )
    }

    // Error state
    if (error) {
        return (
            <div className="empty-state">
                <Icon name="AlertTriangle" size="xl" color="warning" />
                <p>{error.message || 'Failed to load athletes'}</p>
                <Button variant="secondary" leftIcon="RefreshCw" onClick={() => refetch()}>
                    Retry
                </Button>
            </div>
        )
    }

    return (
        <div className="data-grid-container">
            {/* Toolbar */}
            <GridToolbar
                currentView={currentView}
                onViewChange={handleViewChange}
                columnCount={columns.length}
                showColumnPicker={showColumnPicker}
                onToggleColumnPicker={setShowColumnPicker}
                showIncompleteOnly={showIncompleteOnly}
                onToggleIncomplete={setShowIncompleteOnly}
                incompleteCount={incompleteCount}
            />

            {/* AI Insights Bar */}
            <InsightsBar athletes={athletes} />

            {/* Column picker dropdown */}
            {showColumnPicker && (
                <ColumnPicker
                    visibleColumns={visibleColumns}
                    onToggleColumn={toggleColumn}
                    onClose={() => setShowColumnPicker(false)}
                />
            )}

            {/* Data Grid with Virtual Scrolling */}
            <GridVirtualTable
                athletes={athletes}
                columns={columns}
                gridTemplateColumns={gridTemplateColumns}
                taskCounts={taskCounts}
                parentRef={parentRef}
                rowVirtualizer={rowVirtualizer}
                selectedForExport={selectedForExport}
                selectedRowIndex={selectedRowIndex}
                editingCell={editingCell}
                isSelected={isSelected}
                toggleSelection={toggleSelection}
                toggleAll={toggleAll}
                setSelectedRowIndex={setSelectedRowIndex}
                onSelectAthlete={onSelectAthlete}
                handleUpdate={handleUpdate}
                setEditingCell={setEditingCell}
            />

            {/* Empty state */}
            {athletes.length === 0 && (
                <div className="empty-state">
                    <Icon name="Users" size="xl" color="muted" />
                    <p>No athletes found</p>
                </div>
            )}
        </div>
    )
}
