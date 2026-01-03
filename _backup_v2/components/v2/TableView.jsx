/**
 * TableView - Full data table with toggleable columns
 *
 * Features:
 * - All 100+ columns available
 * - Column groups for organization
 * - LocalStorage persistence of preferences
 * - Horizontal scroll for many columns
 * - Click row to open detail panel
 */

import { useState, useMemo, useCallback, memo, useEffect } from 'react'
import { Icon } from '../ui'
import { COLUMNS, COLUMN_GROUPS } from '../../lib/columnConfig'
import './TableView.css'

// Default visible columns (key columns for quick overview)
const DEFAULT_COLUMNS = [
  'first_name', 'last_name', 'process_status', 'recruiting_class',
  'sport', 'position_primary', 'height_cm', 'athletic_score',
  'academic_score', 'individual_rating', 'gpa_overall', 'sat_score',
  'budget_min', 'budget_max', 'highlight_video_url'
]

// LocalStorage key
const STORAGE_KEY = 'quickview_table_columns'

/**
 * Load saved columns from localStorage
 */
function loadSavedColumns() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      // Validate that saved columns still exist
      const validColumns = parsed.filter(key =>
        COLUMNS.some(col => col.key === key)
      )
      if (validColumns.length > 0) return validColumns
    }
  } catch (e) {
    console.warn('Failed to load saved columns:', e)
  }
  return DEFAULT_COLUMNS
}

/**
 * Save columns to localStorage
 */
function saveColumns(columns) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(columns))
  } catch (e) {
    console.warn('Failed to save columns:', e)
  }
}

/**
 * Format cell value for display
 */
function formatCellValue(value, column) {
  if (value === null || value === undefined || value === '') return '—'

  // URLs - show link icon
  if (column.type === 'url') {
    return value ? '🔗' : '—'
  }

  // Booleans
  if (column.type === 'boolean') {
    return value ? '✓' : '—'
  }

  // Numbers - format nicely
  if (column.type === 'number') {
    if (typeof value === 'number') {
      // Height in cm -> show ft/in too
      if (column.key === 'height_cm') {
        const inches = Math.round(value / 2.54)
        const feet = Math.floor(inches / 12)
        const rem = inches % 12
        return `${value} (${feet}'${rem}")`
      }
      // Scores - show decimal if needed
      if (column.key.includes('score') || column.key.includes('rating')) {
        return value.toFixed(1)
      }
      // Budget in thousands
      if (column.key.includes('budget')) {
        return `$${(value / 1000).toFixed(0)}k`
      }
      return value.toLocaleString()
    }
    return value
  }

  // Dates
  if (column.type === 'date') {
    try {
      return new Date(value).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    } catch {
      return value
    }
  }

  // Text - truncate long values
  if (typeof value === 'string' && value.length > 50) {
    return value.slice(0, 47) + '...'
  }

  return String(value)
}

/**
 * Column Picker Dropdown
 */
const ColumnPicker = memo(function ColumnPicker({
  visibleColumns,
  onToggle,
  onClose
}) {
  const groups = useMemo(() => {
    return Object.entries(COLUMN_GROUPS).map(([key, group]) => ({
      key,
      ...group,
      columns: COLUMNS.filter(col => col.group === key)
    }))
  }, [])

  return (
    <div className="table-column-picker">
      <div className="picker-header">
        <span>Columns</span>
        <button className="picker-close" onClick={onClose}>
          <Icon name="X" size="sm" />
        </button>
      </div>
      <div className="picker-groups">
        {groups.map(group => (
          <div key={group.key} className="picker-group">
            <div className="group-label" style={{ '--group-color': group.color }}>
              <span className="group-icon">{group.icon}</span>
              <span>{group.label}</span>
              <span className="group-count">
                {group.columns.filter(c => visibleColumns.includes(c.key)).length}/{group.columns.length}
              </span>
            </div>
            <div className="group-columns">
              {group.columns.map(col => (
                <label key={col.key} className="column-checkbox">
                  <input
                    type="checkbox"
                    checked={visibleColumns.includes(col.key)}
                    onChange={() => onToggle(col.key)}
                  />
                  <span className={col.required === 'critical' ? 'critical' : ''}>
                    {col.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="picker-actions">
        <button
          className="picker-btn"
          onClick={() => {
            DEFAULT_COLUMNS.forEach(key => {
              if (!visibleColumns.includes(key)) onToggle(key)
            })
            visibleColumns.forEach(key => {
              if (!DEFAULT_COLUMNS.includes(key)) onToggle(key)
            })
          }}
        >
          Reset to Default
        </button>
      </div>
    </div>
  )
})

/**
 * Table Header Cell
 */
const HeaderCell = memo(function HeaderCell({ column, sortKey, sortDir, onSort }) {
  const isActive = sortKey === column.key
  return (
    <th
      className={`table-th ${isActive ? 'sorted' : ''}`}
      style={{ minWidth: column.width, maxWidth: column.width * 1.5 }}
      onClick={() => onSort(column.key)}
    >
      <span className="th-content">
        {column.label}
        {isActive && (
          <Icon name={sortDir === 'asc' ? 'ChevronUp' : 'ChevronDown'} size="xs" />
        )}
      </span>
    </th>
  )
})

/**
 * Table Body Row
 */
const TableRow = memo(function TableRow({ athlete, columns, isSelected, onClick }) {
  return (
    <tr
      className={`table-row ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
    >
      {columns.map(col => (
        <td
          key={col.key}
          className={`table-td ${col.type}`}
          style={{ minWidth: col.width }}
        >
          {col.type === 'url' && athlete[col.key] ? (
            <a
              href={athlete[col.key]}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              className="cell-link"
            >
              <Icon name="ExternalLink" size="xs" />
            </a>
          ) : (
            formatCellValue(athlete[col.key], col)
          )}
        </td>
      ))}
    </tr>
  )
})

/**
 * Main TableView Component
 */
export const TableView = memo(function TableView({
  athletes,
  onSelectAthlete,
  selectedId
}) {
  // Column visibility state (persisted)
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(loadSavedColumns)
  const [showPicker, setShowPicker] = useState(false)

  // Sorting state
  const [sortKey, setSortKey] = useState('last_name')
  const [sortDir, setSortDir] = useState('asc')

  // Save columns when changed
  useEffect(() => {
    saveColumns(visibleColumnKeys)
  }, [visibleColumnKeys])

  // Toggle column visibility
  const toggleColumn = useCallback((key) => {
    setVisibleColumnKeys(prev => {
      if (prev.includes(key)) {
        return prev.filter(k => k !== key)
      }
      return [...prev, key]
    })
  }, [])

  // Handle sort
  const handleSort = useCallback((key) => {
    if (sortKey === key) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }, [sortKey])

  // Get visible column objects
  const visibleColumns = useMemo(() => {
    return visibleColumnKeys
      .map(key => COLUMNS.find(col => col.key === key))
      .filter(Boolean)
  }, [visibleColumnKeys])

  // Sort athletes
  const sortedAthletes = useMemo(() => {
    return [...athletes].sort((a, b) => {
      const aVal = a[sortKey] ?? ''
      const bVal = b[sortKey] ?? ''

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal
      }

      const aStr = String(aVal).toLowerCase()
      const bStr = String(bVal).toLowerCase()
      const cmp = aStr.localeCompare(bStr)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [athletes, sortKey, sortDir])

  return (
    <div className="table-view">
      {/* Toolbar */}
      <div className="table-toolbar">
        <div className="toolbar-info">
          <span className="athlete-count">{athletes.length} athletes</span>
          <span className="column-count">{visibleColumns.length} columns</span>
        </div>
        <div className="toolbar-actions">
          <button
            className="columns-btn"
            onClick={() => setShowPicker(prev => !prev)}
          >
            <Icon name="Columns" size="sm" />
            <span>Columns</span>
            <Icon name={showPicker ? 'ChevronUp' : 'ChevronDown'} size="xs" />
          </button>
        </div>

        {/* Column Picker Dropdown */}
        {showPicker && (
          <ColumnPicker
            visibleColumns={visibleColumnKeys}
            onToggle={toggleColumn}
            onClose={() => setShowPicker(false)}
          />
        )}
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {visibleColumns.map(col => (
                <HeaderCell
                  key={col.key}
                  column={col}
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedAthletes.map(athlete => (
              <TableRow
                key={athlete.id}
                athlete={athlete}
                columns={visibleColumns}
                isSelected={athlete.id === selectedId}
                onClick={() => onSelectAthlete?.(athlete)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {athletes.length === 0 && (
        <div className="table-empty">
          <Icon name="Users" size="lg" />
          <p>No athletes found</p>
        </div>
      )}
    </div>
  )
})

export default TableView
