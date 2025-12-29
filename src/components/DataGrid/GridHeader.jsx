/**
 * GridHeader - Table header row with sortable columns
 *
 * Renders the header row with sticky columns and clickable column headers.
 * Click a column header to sort by that column (toggles asc/desc).
 */

/**
 * Grid header row component
 * @param {Object} props
 * @param {Array} props.columns - Column definitions
 * @param {boolean} props.allSelected - Whether all rows are selected
 * @param {Function} props.onToggleAll - Handler for select all checkbox
 * @param {Object} props.sortConfig - Current sort state { columnKey, direction }
 * @param {Function} props.onSort - Handler for column header click
 */
export function GridHeader({ columns, allSelected, onToggleAll, sortConfig, onSort }) {
    return (
        <div className="grid-header-row">
            {/* Sticky columns - not sortable */}
            <div className="grid-header-cell sticky-col select-col">
                <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={onToggleAll}
                    title="Select all"
                />
            </div>
            <div className="grid-header-cell sticky-col-2 completeness-col">%</div>
            <div className="grid-header-cell sticky-col-3 view-col"></div>
            <div className="grid-header-cell sticky-col-4 scores-col" title="Athletic / Academic / Eligibility / Budget">
                Scores
            </div>

            {/* Sortable column headers */}
            {columns.map(col => {
                const isSorted = sortConfig?.columnKey === col.key
                const alignClass = col.type === 'number' ? 'align-center' :
                    col.type === 'url' ? 'align-center' : ''
                const requiredClass = col.required === 'critical' ? 'th-critical' :
                    col.required === 'important' ? 'th-important' : ''
                const sortedClass = isSorted ? `sorted-${sortConfig.direction}` : ''

                return (
                    <button
                        key={col.key}
                        type="button"
                        className={`grid-header-cell sortable ${requiredClass} ${alignClass} ${sortedClass}`.trim()}
                        onClick={() => onSort(col.key)}
                        title={`Sort by ${col.label}`}
                    >
                        <span className="header-label">{col.label}</span>
                        {isSorted && (
                            <span className="sort-indicator">
                                {sortConfig.direction === 'asc' ? '↑' : '↓'}
                            </span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
