/**
 * Sort Utilities for DataGrid
 *
 * Type-aware sorting with proper null handling.
 * Nulls/empty values always sort to the end regardless of direction.
 */

import { COLUMNS } from './columnConfig'

/**
 * Compare two values with type-aware logic
 */
function compareValues(a, b, column, direction) {
  // Nulls/empty always sort to the end
  const aEmpty = a == null || a === ''
  const bEmpty = b == null || b === ''
  if (aEmpty && bEmpty) return 0
  if (aEmpty) return 1  // a goes after b
  if (bEmpty) return -1 // b goes after a

  const multiplier = direction === 'asc' ? 1 : -1

  switch (column.type) {
    case 'number':
      return (Number(a) - Number(b)) * multiplier

    case 'boolean':
      return ((a ? 1 : 0) - (b ? 1 : 0)) * multiplier

    case 'text':
    case 'select':
    case 'url':
    case 'badge':
    case 'source-badge':
    case 'scrape-status':
    default:
      return String(a).localeCompare(String(b), undefined, {
        numeric: true,        // "10" > "2" (not "1" < "10" < "2")
        sensitivity: 'base'   // case-insensitive
      }) * multiplier
  }
}

/**
 * Sort athletes array by column
 * @param {Array} athletes - Array of athlete objects
 * @param {Object} sortConfig - { columnKey: string, direction: 'asc'|'desc' }
 * @returns {Array} - Sorted copy of athletes array
 */
export function applySorting(athletes, sortConfig) {
  if (!sortConfig?.columnKey || !athletes?.length) return athletes

  const column = COLUMNS.find(c => c.key === sortConfig.columnKey)
  if (!column) return athletes

  return [...athletes].sort((a, b) =>
    compareValues(a[column.key], b[column.key], column, sortConfig.direction)
  )
}

/**
 * Get next sort config when clicking a column header
 * - Same column: toggle asc/desc
 * - New column: start with asc
 * @param {Object} current - Current sort config
 * @param {string} columnKey - Column being clicked
 * @returns {Object} - New sort config
 */
export function getNextSortConfig(current, columnKey) {
  if (current?.columnKey === columnKey) {
    // Same column: toggle direction
    return {
      columnKey,
      direction: current.direction === 'asc' ? 'desc' : 'asc'
    }
  }
  // New column: start with ascending
  return { columnKey, direction: 'asc' }
}
