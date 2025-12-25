/**
 * GridHeader - Table header row
 *
 * Renders the header row with sticky columns and column headers.
 */

/**
 * Grid header row component
 */
export function GridHeader({ columns, allSelected, onToggleAll }) {
    return (
        <div className="grid-header-row">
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
            {columns.map(col => {
                const alignClass = col.type === 'number' ? 'align-center' :
                    col.type === 'url' ? 'align-center' : ''
                const requiredClass = col.required === 'critical' ? 'th-critical' :
                    col.required === 'important' ? 'th-important' : ''
                return (
                    <div
                        key={col.key}
                        className={`grid-header-cell ${requiredClass} ${alignClass}`.trim()}
                        title={`${col.label} (${col.required})`}
                    >
                        {col.label}
                    </div>
                )
            })}
        </div>
    )
}
