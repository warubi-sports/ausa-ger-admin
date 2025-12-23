import { useState, useEffect, useRef, useCallback } from 'react'
import { getAthletes, updateAthlete } from '../lib/supabase'
import { COLUMNS, COLUMN_GROUPS, SAVED_VIEWS, getColumnsForView, calculateCompleteness } from '../lib/columnConfig'
import { GridCell } from './GridCell'

export function DataGrid({ filters, onUpdate, onSelectAthlete, selectedForExport = [], onSelectionChange }) {
    const [athletes, setAthletes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [currentView, setCurrentView] = useState('recruiting')
    const [visibleColumns, setVisibleColumns] = useState(() => {
        const saved = localStorage.getItem('dataGridColumns')
        return saved ? JSON.parse(saved) : getColumnsForView('recruiting').map(c => c.key)
    })
    const [editingCell, setEditingCell] = useState(null) // {athleteId, columnKey}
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
                <div className="spinner"></div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="empty-state">
                <p>⚠️ {error}</p>
                <button onClick={loadAthletes} style={{ marginTop: '1rem' }}>
                    Retry
                </button>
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
                            {view.icon} {view.label}
                        </button>
                    ))}
                </div>
                <div className="toolbar-actions">
                    <span className="column-count">{columns.length} columns</span>
                    <button
                        className="btn-icon"
                        onClick={() => setShowColumnPicker(!showColumnPicker)}
                        title="Toggle columns"
                    >
                        ⚙️ Columns
                    </button>
                </div>
            </div>

            {/* Column picker dropdown */}
            {showColumnPicker && (
                <div className="column-picker">
                    <div className="column-picker-header">
                        <strong>Show/Hide Columns</strong>
                        <button onClick={() => setShowColumnPicker(false)}>✕</button>
                    </div>
                    <div className="column-groups">
                        {Object.entries(COLUMN_GROUPS).map(([groupKey, group]) => (
                            <div key={groupKey} className="column-group">
                                <div className="group-header" style={{ borderLeftColor: group.color }}>
                                    {group.icon} {group.label}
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
                                        <button
                                            className="btn-view-details"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onSelectAthlete?.(athlete);
                                            }}
                                            title="View details"
                                        >
                                            👁
                                        </button>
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
                    <p>No athletes found</p>
                </div>
            )}
        </div>
    )
}
