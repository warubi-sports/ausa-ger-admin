/**
 * ColumnPicker - Dropdown for selecting visible table columns
 */

import { memo, useMemo } from 'react'
import { Icon } from '../../ui'
import { COLUMNS, COLUMN_GROUPS } from '../../../lib/columnConfig'
import { DEFAULT_COLUMNS } from './helpers'

export const ColumnPicker = memo(function ColumnPicker({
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

  const handleReset = () => {
    DEFAULT_COLUMNS.forEach(key => {
      if (!visibleColumns.includes(key)) onToggle(key)
    })
    visibleColumns.forEach(key => {
      if (!DEFAULT_COLUMNS.includes(key)) onToggle(key)
    })
  }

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
        <button className="picker-btn" onClick={handleReset}>
          Reset to Default
        </button>
      </div>
    </div>
  )
})
