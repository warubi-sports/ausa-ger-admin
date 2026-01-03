/**
 * GridRow - Virtual table row
 *
 * Renders a single athlete row with selection, completeness, scores, and editable cells.
 * Memoized to prevent expensive re-renders when switching views.
 */
import { memo, useMemo } from 'react'
import { calculateCompleteness } from '../../lib/columnConfig'
import { getHighestSeverityFlag } from '../../lib/riskAnalyzer'
import { getAllScores } from '../../lib/scoringService'
import { GridCell } from '../GridCell'
import { ScoreCardCompact } from '../ScoreCard'
import { IconButton } from '../ui'

/**
 * Single grid row component (internal, will be wrapped with memo)
 */
function GridRowComponent({
    athlete,
    virtualRow,
    columns,
    taskCount = 0,
    isSelected,
    isKeyboardSelected,
    editingCell,
    onToggleSelection,
    onRowClick,
    onRowDoubleClick,
    onUpdate,
    onStartEdit,
    onCancelEdit
}) {
    // Memoize expensive calculations - only recalculate when athlete data changes
    const completeness = useMemo(() => calculateCompleteness(athlete), [athlete])
    const riskFlag = useMemo(() => getHighestSeverityFlag(athlete), [athlete])
    const scores = useMemo(() => getAllScores(athlete), [athlete])
    const isEvenRow = virtualRow.index % 2 === 0

    return (
        <div
            data-index={virtualRow.index}
            className={`grid-body-row ${isSelected ? 'row-selected' : ''} ${isKeyboardSelected ? 'row-keyboard-selected' : ''} ${isEvenRow ? 'row-even' : 'row-odd'}`.trim()}
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
            }}
            onClick={onRowClick}
            onDoubleClick={onRowDoubleClick}
            title="Click to select • Double-click for details • j/k to navigate"
        >
            {/* Selection checkbox */}
            <div className="grid-body-cell sticky-col select-col">
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={onToggleSelection}
                />
            </div>

            {/* Completeness badge with risk flag and task count */}
            <div className="grid-body-cell sticky-col-2 completeness-col">
                <div className="completeness-cell-with-flag">
                    {riskFlag && (
                        <div
                            className={`risk-flag-indicator ${riskFlag.severity}`}
                            title={riskFlag.message}
                        />
                    )}
                    <div
                        className={`completeness-badge ${completeness.isReady ? 'ready' : completeness.isComplete ? 'complete' : 'incomplete'}`}
                        title={`Missing critical: ${completeness.missingCritical.join(', ') || 'None'}\nMissing important: ${completeness.missingImportant.join(', ') || 'None'}${riskFlag ? `\n⚠ ${riskFlag.message}` : ''}`}
                    >
                        {completeness.overallPercent}%
                    </div>
                    {taskCount > 0 && (
                        <span className="task-count-badge" title={`${taskCount} pending task${taskCount > 1 ? 's' : ''}`}>
                            {taskCount}
                        </span>
                    )}
                </div>
            </div>

            {/* View details button */}
            <div className="grid-body-cell sticky-col-3 view-col">
                <IconButton
                    icon="Eye"
                    label="View details"
                    size="sm"
                    onClick={(e) => {
                        e.stopPropagation()
                        onRowDoubleClick()
                    }}
                />
            </div>

            {/* Score pills */}
            <div className="grid-body-cell sticky-col-4 scores-col">
                <ScoreCardCompact athlete={athlete} />
            </div>

            {/* Data cells */}
            {columns.map(col => {
                const alignClass = col.type === 'number' ? 'align-center' :
                    col.type === 'url' ? 'align-center' : ''
                const isEditing = editingCell?.athleteId === athlete.id &&
                    editingCell?.columnKey === col.key

                return (
                    <div key={col.key} className={`grid-body-cell ${alignClass}`.trim()}>
                        <GridCell
                            value={athlete[col.key]}
                            column={col}
                            onSave={(value) => onUpdate(athlete.id, col.key, value)}
                            isEditing={isEditing}
                            onStartEdit={() => col.editable && onStartEdit(athlete.id, col.key)}
                            onCancelEdit={onCancelEdit}
                        />
                    </div>
                )
            })}
        </div>
    )
}

/**
 * Memoized GridRow - prevents unnecessary re-renders.
 * Re-renders when: athlete changes, selection changes, columns change, or edit state changes.
 */
export const GridRow = memo(GridRowComponent)
