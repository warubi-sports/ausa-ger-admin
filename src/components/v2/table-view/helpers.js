/**
 * TableView Helpers - Constants and utility functions
 */

import { COLUMNS } from '../../../lib/columnConfig'

// Default visible columns (key columns for quick overview)
export const DEFAULT_COLUMNS = [
  'first_name', 'last_name', 'process_status', 'recruiting_class',
  'sport', 'position_primary', 'height_cm', 'athletic_score',
  'academic_score', 'individual_rating', 'gpa_overall', 'sat_score',
  'budget_min', 'budget_max', 'highlight_video_url'
]

// LocalStorage key
export const STORAGE_KEY = 'quickview_table_columns'

/**
 * Load saved columns from localStorage
 */
export function loadSavedColumns() {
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
export function saveColumns(columns) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(columns))
  } catch (e) {
    console.warn('Failed to save columns:', e)
  }
}

/**
 * Format cell value for display
 */
export function formatCellValue(value, column) {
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
