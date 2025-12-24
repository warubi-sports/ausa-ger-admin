import { useState, useEffect, useRef, useCallback } from 'react'
import { getAthletes, updateAthlete } from '../lib/supabase'
import { COLUMNS, COLUMN_GROUPS, SAVED_VIEWS, getColumnsForView, calculateCompleteness } from '../lib/columnConfig'
import { GridCell } from './GridCell'
import { Button, IconButton, Icon } from './ui'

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
    const [athletes, setAthletes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [currentView, setCurrentView] = useState('recruiting')
    const [visibleColumns, setVisibleColumns] = useState(() => {
        const saved = localStorage.getItem('dataGridColumns')
        return saved ? JSON.parse(saved) : getColumnsForView('recruiting').map(c => c.key)
    })
    const [editingCell, setEditingCell] = useState(null)
    const [showColumnPicker, setShowColumnPicker] = useState(false)
    const gridRef = useRef(null)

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

    useEffect(() => {
        loadAthletes()
    }, [filters])

    useEffect(() => {
        localStorage.setItem('dataGridColumns', JSON.stringify(visibleColumns))
    }, [visibleColumns])

    const loadAthletes = async () => {
        try {
            setLoading(true)
            const data = await getAthletes(filters)
            setAthletes(data)
            setError(null)
        } catch (err) {
            console.error('Failed to load athletes:', err)
            setError('Failed to load athletes')
        } finally {
            setLoading(false)
        }
    }

    const handleUpdate = async (athleteId, field, value) => {
        try {
            await updateAthlete(athleteId, { [field]: value })
            setAthletes(prev =>
                prev.map(a => a.id === athleteId ? { ...a, [field]: value } : a)
            )
            if (onUpdate) {
                const athlete = athletes.find(a => a.id === athleteId)
                onUpdate({ athlete, field, value, success: true })
            }
        } catch (err) {
            console.error('Failed to update:', err)
            if (onUpdate) {
                onUpdate({ athlete: null, field, value, success: false, error: err })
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
        if (!editingCell) return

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
    }, [editingCell, visibleColumns, athletes])

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])

    const columns = COLUMNS.filter(c => visibleColumns.includes(c.key))

    if (loading) {
        return (
            <div className="loading">
                <Icon name="Loader2" size="xl" className="spinner" color="amber" />
            </div>
        )
    }

    if (error) {
        return (
            <div className="empty-state">
                <Icon name="AlertTriangle" size="xl" color="warning" />
                <p>{error}</p>
                <Button variant="secondary" leftIcon="RefreshCw" onClick={loadAthletes}>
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

            {/* Data Grid */}
            <div className="grid-scroll-container" ref={gridRef}>
                <table className="data-grid">
                    <thead>
                        <tr>
                            <th className="sticky-col select-col">
                                <input
                                    type="checkbox"
                                    checked={selectedForExport.length === athletes.length && athletes.length > 0}
                                    onChange={toggleAll}
                                    title="Select all"
                                />
                            </th>
                            <th className="sticky-col-2 completeness-col">%</th>
                            <th className="sticky-col-3 view-col"></th>
                            {columns.map(col => (
                                <th
                                    key={col.key}
                                    style={{ minWidth: col.width }}
                                    className={col.required === 'critical' ? 'th-critical' : col.required === 'important' ? 'th-important' : ''}
                                    title={`${col.label} (${col.required})`}
                                >
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {athletes.map(athlete => {
                            const completeness = calculateCompleteness(athlete)
                            return (
                                <tr
                                    key={athlete.id}
                                    className={isSelected(athlete) ? 'row-selected' : ''}
                                    onDoubleClick={() => onSelectAthlete?.(athlete)}
                                    title="Click cells to edit • Double-click row for details"
                                >
                                    <td className="sticky-col select-col">
                                        <input
                                            type="checkbox"
                                            checked={isSelected(athlete)}
                                            onChange={() => toggleSelection(athlete)}
                                        />
                                    </td>
                                    <td className="sticky-col-2 completeness-col">
                                        <div
                                            className={`completeness-badge ${completeness.isReady ? 'ready' : completeness.isComplete ? 'complete' : 'incomplete'}`}
                                            title={`Missing critical: ${completeness.missingCritical.join(', ') || 'None'}\nMissing important: ${completeness.missingImportant.join(', ') || 'None'}`}
                                        >
                                            {completeness.overallPercent}%
                                        </div>
                                    </td>
                                    <td className="sticky-col-3 view-col">
                                        <IconButton
                                            icon="Eye"
                                            label="View details"
                                            size="sm"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onSelectAthlete?.(athlete);
                                            }}
                                        />
                                    </td>
                                    {columns.map(col => (
                                        <td key={col.key} style={{ minWidth: col.width }}>
                                            <GridCell
                                                value={athlete[col.key]}
                                                column={col}
                                                onSave={(value) => handleUpdate(athlete.id, col.key, value)}
                                                isEditing={editingCell?.athleteId === athlete.id && editingCell?.columnKey === col.key}
                                                onStartEdit={() => col.editable && setEditingCell({ athleteId: athlete.id, columnKey: col.key })}
                                                onCancelEdit={() => setEditingCell(null)}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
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
