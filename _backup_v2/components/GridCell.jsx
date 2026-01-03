import { useState, useRef, useEffect, memo } from 'react'
import { useToast } from './ui/Toast'

// Smart cell renderer based on column type
function GridCellComponent({ value, column, onSave, isEditing, onStartEdit, onCancelEdit }) {
    const { toast } = useToast()
    const [editValue, setEditValue] = useState(value ?? '')
    const [saveState, setSaveState] = useState('idle') // 'idle' | 'saving' | 'success' | 'error'
    const inputRef = useRef(null)

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus()
            // Only call select() on input elements (not select dropdowns)
            if (typeof inputRef.current.select === 'function') {
                inputRef.current.select()
            }
        }
    }, [isEditing])

    useEffect(() => {
        setEditValue(value ?? '')
    }, [value])

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSave()
        } else if (e.key === 'Escape') {
            setEditValue(value ?? '')
            onCancelEdit()
        } else if (e.key === 'Tab') {
            handleSave()
            // Let the grid handle tab navigation
        }
    }

    const handleSave = async () => {
        if (editValue !== value) {
            setSaveState('saving')
            try {
                await onSave(editValue)
                setSaveState('success')
                toast.success('Saved', { duration: 2000 })
                // Reset to idle after brief flash
                setTimeout(() => setSaveState('idle'), 800)
            } catch {
                setSaveState('error')
                toast.error('Save failed', {
                    duration: 0,  // Stay visible until dismissed
                    action: {
                        label: 'Retry',
                        onClick: () => handleSave()
                    }
                })
                setTimeout(() => setSaveState('idle'), 1500)
            }
        }
        onCancelEdit()
    }

    const handleBlur = () => {
        handleSave()
    }

    // Determine if value is empty (for gap highlighting)
    const isEmpty = value === null || value === undefined || value === ''
    const isCritical = column.required === 'critical' && isEmpty
    const isImportant = column.required === 'important' && isEmpty

    // Render based on column type
    if (isEditing && column.editable) {
        if (column.type === 'select' && column.options) {
            return (
                <select
                    ref={inputRef}
                    className="grid-cell-input grid-cell-select"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                >
                    <option value="">—</option>
                    {column.options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select>
            )
        }

        if (column.type === 'number') {
            return (
                <input
                    ref={inputRef}
                    type="number"
                    className="grid-cell-input"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    min={column.min}
                    max={column.max}
                />
            )
        }

        // Default text input
        return (
            <input
                ref={inputRef}
                type="text"
                className="grid-cell-input"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
            />
        )
    }

    // Display mode - include save state for visual feedback
    const saveStateClass = saveState === 'saving' ? 'cell-saving' : saveState === 'success' ? 'cell-saved' : saveState === 'error' ? 'cell-error' : ''
    const cellClass = `grid-cell ${isCritical ? 'cell-critical' : ''} ${isImportant ? 'cell-important' : ''} ${!column.editable ? 'cell-readonly' : ''} ${saveStateClass}`

    // Badge type - for status indicators like stats freshness
    if (column.type === 'badge') {
        const badgeClass = value === 'fresh' ? 'badge-fresh' : value === 'stale' ? 'badge-stale' : 'badge-none'
        const badgeLabel = value === 'fresh' ? '✓' : value === 'stale' ? '⚠️' : '—'
        const badgeTitle = value === 'fresh' ? 'Stats updated recently' : value === 'stale' ? 'Stats >30 days old' : 'No stats scraped'
        return (
            <div className={`${cellClass} cell-badge ${badgeClass}`} title={badgeTitle}>
                {badgeLabel}
            </div>
        )
    }

    // Source badge - shows where stats were scraped from
    if (column.type === 'source-badge') {
        const sourceConfig = {
            fupa: { icon: '⚽', label: 'FuPa', className: 'source-fupa' },
            transfermarkt: { icon: '📊', label: 'TM', className: 'source-tm' },
            unknown: { icon: '❓', label: '?', className: 'source-unknown' }
        }
        const config = sourceConfig[value] || sourceConfig.unknown
        if (!value) {
            return (
                <div className={`${cellClass} cell-badge badge-none`} title="No source">
                    —
                </div>
            )
        }
        return (
            <div className={`${cellClass} cell-badge ${config.className}`} title={`Source: ${config.label}`}>
                {config.icon}
            </div>
        )
    }

    // Scrape status badge - shows success/error state
    if (column.type === 'scrape-status') {
        if (!value) {
            return (
                <div className={`${cellClass} cell-badge badge-none`} title="Not scraped">
                    —
                </div>
            )
        }
        const isSuccess = value === 'success'
        const statusClass = isSuccess ? 'scrape-success' : 'scrape-error'
        const statusIcon = isSuccess ? '✓' : '⚠️'
        const statusTitle = isSuccess ? 'Last scrape successful' : 'Last scrape failed'
        return (
            <div className={`${cellClass} cell-badge ${statusClass}`} title={statusTitle}>
                {statusIcon}
            </div>
        )
    }

    // URL type - show as clickable link
    if (column.type === 'url' && value) {
        return (
            <div className={cellClass} onClick={onStartEdit} title={value}>
                <a
                    href={value}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="cell-link"
                >
                    🔗
                </a>
            </div>
        )
    }

    // Number with score styling
    if (column.type === 'number' && column.max === 10 && value) {
        const numVal = parseFloat(value)
        const scoreClass = numVal >= 7 ? 'score-high' : numVal >= 5 ? 'score-mid' : 'score-low'
        return (
            <div className={`${cellClass} ${scoreClass}`} onClick={onStartEdit}>
                {value}
            </div>
        )
    }

    // Empty cell
    if (isEmpty) {
        return (
            <div className={cellClass} onClick={onStartEdit}>
                <span className="cell-empty">—</span>
            </div>
        )
    }

    // Default display - ensure value is always rendered as string
    // Handle objects (like JSON ai_assessment) safely - JSON.stringify can throw on circular refs
    const displayValue = (() => {
        try {
            if (typeof value === 'object' && value !== null) {
                return JSON.stringify(value).substring(0, 50) + '…'
            }
            return String(value ?? '')
        } catch {
            return '[Complex data]'
        }
    })()

    return (
        <div className={cellClass} onClick={onStartEdit} title={displayValue}>
            {displayValue.length > 20 ? displayValue.substring(0, 20) + '…' : displayValue}
        </div>
    )
}

// Memoized export - only re-render when relevant props change
export const GridCell = memo(GridCellComponent, (prevProps, nextProps) => {
    // Return true if props are equal (skip re-render)
    return (
        prevProps.value === nextProps.value &&
        prevProps.isEditing === nextProps.isEditing &&
        prevProps.column.key === nextProps.column.key
    )
})
