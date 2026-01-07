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
import { SmartFilterBar } from '../SmartFilterBar'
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
        filteredCount,
        totalAthletes,
        incompleteCount,
        isLoading,
        isBackgroundRefresh,
        error,
        refetch,
        columns,
        gridTemplateColumns,
        taskCounts,
        currentView,
        visibleColumns,
        isColumnChangePending,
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
        smartFilters,
        setSmartFilters,
        clearSmartFilters,
        handleUpdate,
        handleViewChange,
        toggleColumn,
        isSelected,
        toggleSelection,
        toggleAll,
        sortConfig,
        handleSort,
        saveView,
        isSavingView
    } = grid

    // ONLY show skeleton on first load when there's NO cached data
    // Stale-while-revalidate: show cached data immediately, refresh in background
    if (isLoading && athletes.length === 0) {
        return (
            <div className="data-grid-container">
                <SkeletonTable rows={12} columns={visibleColumns.length || 8} />
            </div>
        )
    }

    // Show skeleton during "All Columns" transition (105+ columns is heavy)
    if (isColumnChangePending && visibleColumns.length > 50) {
        return (
            <div className="data-grid-container">
                <GridToolbar
                    currentView={currentView}
                    onViewChange={handleViewChange}
                    columnCount={columns.length}
                    showColumnPicker={showColumnPicker}
                    onToggleColumnPicker={setShowColumnPicker}
                    showIncompleteOnly={showIncompleteOnly}
                    onToggleIncomplete={setShowIncompleteOnly}
                    incompleteCount={incompleteCount}
                    placementCycle={placementCycle}
                    onPlacementCycleChange={setPlacementCycle}
                    isBackgroundRefresh={false}
                    onSaveView={saveView}
                    isSavingView={isSavingView}
                />
                <div className="columns-loading-overlay">
                    <Icon name="Loader2" size="lg" className="spin" />
                    <p>Loading {visibleColumns.length} columns...</p>
                </div>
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
        <div className={`data-grid-container ${isColumnChangePending ? 'columns-loading' : ''}`}>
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
                placementCycle={placementCycle}
                onPlacementCycleChange={setPlacementCycle}
                isBackgroundRefresh={isBackgroundRefresh}
                onSaveView={saveView}
                isSavingView={isSavingView}
            />

            {/* AI Insights Bar */}
            <InsightsBar athletes={athletes} />

            {/* Smart Filters (Division, Budget, Readiness) */}
            <SmartFilterBar
                filters={smartFilters}
                onFilterChange={setSmartFilters}
                onClear={clearSmartFilters}
                athleteCount={filteredCount}
            />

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
                sortConfig={sortConfig}
                onSort={handleSort}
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
