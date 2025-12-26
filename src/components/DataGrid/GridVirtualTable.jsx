/**
 * GridVirtualTable - Virtualized data table
 *
 * Renders header and virtual rows using CSS Grid for alignment.
 */
import { GridHeader } from './GridHeader'
import { GridRow } from './GridRow'

/**
 * Virtual table with header and body
 */
export function GridVirtualTable({
    athletes,
    columns,
    gridTemplateColumns,
    taskCounts = {},
    parentRef,
    rowVirtualizer,
    selectedForExport,
    selectedRowIndex,
    editingCell,
    isSelected,
    toggleSelection,
    toggleAll,
    setSelectedRowIndex,
    onSelectAthlete,
    handleUpdate,
    setEditingCell,
    sortConfig,
    onSort
}) {
    const allSelected = selectedForExport.length === athletes.length && athletes.length > 0

    return (
        <div
            className="grid-scroll-container"
            ref={parentRef}
            tabIndex={0}
        >
            <div
                className="data-grid"
                style={{ '--grid-columns': gridTemplateColumns }}
            >
                {/* Header Row */}
                <GridHeader
                    columns={columns}
                    allSelected={allSelected}
                    onToggleAll={toggleAll}
                    sortConfig={sortConfig}
                    onSort={onSort}
                />

                {/* Body Container */}
                <div
                    className="grid-body"
                    style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
                >
                    {rowVirtualizer.getVirtualItems().map(virtualRow => {
                        const athlete = athletes[virtualRow.index]
                        // Safety check: skip rendering if athlete is undefined
                        // This can happen when filter changes shrink the athlete list
                        if (!athlete) return null
                        return (
                            <GridRow
                                key={athlete.id}
                                athlete={athlete}
                                virtualRow={virtualRow}
                                columns={columns}
                                taskCount={taskCounts[athlete.id] || 0}
                                isSelected={isSelected(athlete)}
                                isKeyboardSelected={selectedRowIndex === virtualRow.index}
                                editingCell={editingCell}
                                onToggleSelection={() => toggleSelection(athlete)}
                                onRowClick={() => setSelectedRowIndex(virtualRow.index)}
                                onRowDoubleClick={() => onSelectAthlete?.(athlete)}
                                onUpdate={handleUpdate}
                                onStartEdit={(athleteId, columnKey) =>
                                    setEditingCell({ athleteId, columnKey })
                                }
                                onCancelEdit={() => setEditingCell(null)}
                            />
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
