import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useAthletes, useUpdateAthlete, usePrefetchAthlete } from '../lib/queries'
import { COLUMNS, COLUMN_GROUPS, SAVED_VIEWS, getColumnsForView, calculateCompleteness } from '../lib/columnConfig'
import { getHighestSeverityFlag } from '../lib/ai'
import { GridCell } from './GridCell'
import { SkeletonTable } from './SkeletonRow'
import { InsightsBar } from './InsightsBar'
import { Button, IconButton, Icon } from './ui'

const ROW_HEIGHT = 44 // Fixed row height for virtualization (increased for better readability)

// Map view keys to icons
const VIEW_ICONS = {
    recruiting: 'Target',
    academic: 'GraduationCap',
    placement: 'Building',
    contact: 'Mail',
    physical: 'Activity',
    stats: 'TrendingUp',
    all: 'LayoutGrid'
}

// Map column group keys to icons
const GROUP_ICONS = {
    identity: 'User',
    pipeline: 'TrendingUp',
    athletic: 'Target',
    academic: 'GraduationCap',
    contact: 'Mail',
    placement: 'Building',
    media: 'Video',
    stats: 'BarChart3',
    meta: 'Clock'
}

export function DataGrid({ filters, onUpdate, onSelectAthlete, selectedForExport = [], onSelectionChange }) {
    // TanStack Query for data fetching (automatic caching & deduplication)
    const { data: athletes = [], isLoading: loading, error, refetch } = useAthletes(filters)
    const updateMutation = useUpdateAthlete()
    const prefetchAthlete = usePrefetchAthlete()

    const [currentView, setCurrentView] = useState('recruiting')
    const [visibleColumns, setVisibleColumns] = useState(() => {
        const saved = localStorage.getItem('dataGridColumns')
        return saved ? JSON.parse(saved) : getColumnsForView('recruiting').map(c => c.key)
    })
    const [editingCell, setEditingCell] = useState(null)
    const [showColumnPicker, setShowColumnPicker] = useState(false)
    const [selectedRowIndex, setSelectedRowIndex] = useState(-1) // For keyboard navigation
    const parentRef = useRef(null)

    // Virtual row renderer for 10K+ athlete support
    const rowVirtualizer = useVirtualizer({
        count: athletes.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => ROW_HEIGHT,
        overscan: 10, // Render 10 extra rows above/below viewport
    })

    // Selection helpers
    const isSelected = (athlete) => selectedForExport.some(a => a.id === athlete.id)

    const toggleSelection = (athlete) => {
        if (isSelected(athlete)) {
            onSelectionChange?.(selectedForExport.filter(a => a.id !== athlete.id))
        } else {
            onSelectionChange?.([...selectedForExport, athlete])
        }
    }

    const toggleAll = () => {
        if (selectedForExport.length === athletes.length) {
            onSelectionChange?.([])
        } else {
            onSelectionChange?.([...athletes])
        }
    }

    // Persist column visibility to localStorage
    useEffect(() => {
        localStorage.setItem('dataGridColumns', JSON.stringify(visibleColumns))
    }, [visibleColumns])

    // Handle updates with optimistic UI via mutation
    const handleUpdate = async (athleteId, field, value) => {
        const athlete = athletes.find(a => a.id === athleteId)
        try {
            await updateMutation.mutateAsync({ id: athleteId, updates: { [field]: value } })
            if (onUpdate) {
                onUpdate({ athlete, field, value, success: true })
            }
        } catch (err) {
            console.error('Failed to update:', err)
            if (onUpdate) {
                onUpdate({ athlete, field, value, success: false, error: err })
            }
        }
    }

    const handleViewChange = (viewKey) => {
        setCurrentView(viewKey)
        const view = SAVED_VIEWS[viewKey]
        if (view.columns) {
            setVisibleColumns(view.columns)
        } else {
            setVisibleColumns(COLUMNS.map(c => c.key))
        }
    }

    const toggleColumn = (columnKey) => {
        setVisibleColumns(prev => {
            if (prev.includes(columnKey)) {
                return prev.filter(k => k !== columnKey)
            } else {
                return [...prev, columnKey]
            }
        })
    }

    const handleKeyDown = useCallback((e) => {
        // Global keyboard shortcuts (when not editing)
        if (!editingCell) {
            // j/k navigation (vim-style)
            if (e.key === 'j' || e.key === 'ArrowDown') {
                e.preventDefault()
                setSelectedRowIndex(prev => {
                    const next = Math.min(prev + 1, athletes.length - 1)
                    // Scroll into view if needed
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
            // / to focus search (bubble up to App.jsx)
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
            const columns = COLUMNS.filter(c => visibleColumns.includes(c.key))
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
    }, [editingCell, visibleColumns, athletes, selectedRowIndex, rowVirtualizer, onSelectAthlete])

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])

    const columns = COLUMNS.filter(c => visibleColumns.includes(c.key))

    // Generate CSS Grid template columns for consistent header/body alignment
    // Use fixed widths (not minmax) to ensure perfect alignment
    const gridTemplateColumns = useMemo(() => {
        const stickyWidths = '40px 50px 36px' // select, completeness, view
        const dynamicWidths = columns
            .map(col => `${col.width}px`)
            .join(' ')
        return `${stickyWidths} ${dynamicWidths}`
    }, [columns])

    if (loading) {
        return (
            <div className="data-grid-container">
                <SkeletonTable rows={12} columns={visibleColumns.length || 8} />
            </div>
        )
    }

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
            <div className="grid-toolbar">
                <div className="view-tabs">
                    {Object.entries(SAVED_VIEWS).map(([key, view]) => (
                        <button
                            key={key}
                            className={`view-tab ${currentView === key ? 'active' : ''}`}
                            onClick={() => handleViewChange(key)}
                        >
                            <Icon name={VIEW_ICONS[key] || 'LayoutGrid'} size="sm" />
                            <span>{view.label.replace(' View', '')}</span>
                        </button>
                    ))}
                </div>
                <div className="toolbar-actions">
                    <span className="column-count">
                        <Icon name="Columns" size="sm" />
                        {columns.length}
                    </span>
                    <Button
                        variant="ghost"
                        size="sm"
                        leftIcon="Settings"
                        onClick={() => setShowColumnPicker(!showColumnPicker)}
                    >
                        Columns
                    </Button>
                </div>
            </div>

            {/* AI Insights Bar */}
            <InsightsBar athletes={athletes} />

            {/* Column picker dropdown */}
            {showColumnPicker && (
                <div className="column-picker">
                    <div className="column-picker-header">
                        <div className="column-picker-title">
                            <Icon name="Columns" size="md" color="amber" />
                            <strong>Show/Hide Columns</strong>
                        </div>
                        <IconButton
                            icon="X"
                            label="Close"
                            size="sm"
                            onClick={() => setShowColumnPicker(false)}
                        />
                    </div>
                    <div className="column-groups">
                        {Object.entries(COLUMN_GROUPS).map(([groupKey, group]) => (
                            <div key={groupKey} className="column-group">
                                <div className="group-header" style={{ borderLeftColor: group.color }}>
                                    <Icon name={GROUP_ICONS[groupKey] || 'Folder'} size="sm" />
                                    <span>{group.label}</span>
                                </div>
                                <div className="group-columns">
                                    {COLUMNS.filter(c => c.group === groupKey).map(col => (
                                        <label key={col.key} className="column-toggle">
                                            <input
                                                type="checkbox"
                                                checked={visibleColumns.includes(col.key)}
                                                onChange={() => toggleColumn(col.key)}
                                            />
                                            <span className={col.required === 'critical' ? 'text-critical' : col.required === 'important' ? 'text-important' : ''}>
                                                {col.label}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Data Grid with Virtual Scrolling - CSS Grid Layout */}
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
                    <div className="grid-header-row">
                        <div className="grid-header-cell sticky-col select-col">
                            <input
                                type="checkbox"
                                checked={selectedForExport.length === athletes.length && athletes.length > 0}
                                onChange={toggleAll}
                                title="Select all"
                            />
                        </div>
                        <div className="grid-header-cell sticky-col-2 completeness-col">%</div>
                        <div className="grid-header-cell sticky-col-3 view-col"></div>
                        {columns.map(col => {
                            const alignClass = col.type === 'number' ? 'align-center' : col.type === 'url' ? 'align-center' : ''
                            const requiredClass = col.required === 'critical' ? 'th-critical' : col.required === 'important' ? 'th-important' : ''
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

                    {/* Body Container */}
                    <div
                        className="grid-body"
                        style={{
                            height: `${rowVirtualizer.getTotalSize()}px`,
                        }}
                    >
                        {rowVirtualizer.getVirtualItems().map(virtualRow => {
                            const athlete = athletes[virtualRow.index]
                            const completeness = calculateCompleteness(athlete)
                            const riskFlag = getHighestSeverityFlag(athlete)
                            const isKeyboardSelected = selectedRowIndex === virtualRow.index
                            const isEvenRow = virtualRow.index % 2 === 0
                            return (
                                <div
                                    key={athlete.id}
                                    data-index={virtualRow.index}
                                    className={`grid-body-row ${isSelected(athlete) ? 'row-selected' : ''} ${isKeyboardSelected ? 'row-keyboard-selected' : ''} ${isEvenRow ? 'row-even' : 'row-odd'}`.trim()}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        height: `${virtualRow.size}px`,
                                        transform: `translateY(${virtualRow.start}px)`,
                                    }}
                                    onClick={() => setSelectedRowIndex(virtualRow.index)}
                                    onDoubleClick={() => onSelectAthlete?.(athlete)}
                                    title="Click to select • Double-click for details • j/k to navigate"
                                >
                                    <div className="grid-body-cell sticky-col select-col">
                                        <input
                                            type="checkbox"
                                            checked={isSelected(athlete)}
                                            onChange={() => toggleSelection(athlete)}
                                        />
                                    </div>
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
                                        </div>
                                    </div>
                                    <div className="grid-body-cell sticky-col-3 view-col">
                                        <IconButton
                                            icon="Eye"
                                            label="View details"
                                            size="sm"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onSelectAthlete?.(athlete);
                                            }}
                                        />
                                    </div>
                                    {columns.map(col => {
                                        const alignClass = col.type === 'number' ? 'align-center' : col.type === 'url' ? 'align-center' : ''
                                        return (
                                            <div key={col.key} className={`grid-body-cell ${alignClass}`.trim()}>
                                                <GridCell
                                                    value={athlete[col.key]}
                                                    column={col}
                                                    onSave={(value) => handleUpdate(athlete.id, col.key, value)}
                                                    isEditing={editingCell?.athleteId === athlete.id && editingCell?.columnKey === col.key}
                                                    onStartEdit={() => col.editable && setEditingCell({ athleteId: athlete.id, columnKey: col.key })}
                                                    onCancelEdit={() => setEditingCell(null)}
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>

            {athletes.length === 0 && (
                <div className="empty-state">
                    <Icon name="Users" size="xl" color="muted" />
                    <p>No athletes found</p>
                </div>
            )}
        </div>
    )
}
