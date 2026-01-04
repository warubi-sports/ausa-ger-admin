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
import { COLUMNS } from '../../lib/columnConfig'
import { loadSavedColumns, saveColumns } from './table-view'
import { ColumnPicker } from './table-view/ColumnPicker'
import { HeaderCell, TableRow } from './table-view/TableRow'
import './TableView.css'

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
