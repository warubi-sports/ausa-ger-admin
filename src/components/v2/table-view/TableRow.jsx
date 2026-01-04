/**
 * TableRow - Table row components for header and body
 */

import { memo } from 'react'
import { Icon } from '../../ui'
import { formatCellValue } from './helpers'

/**
 * Table Header Cell
 */
export const HeaderCell = memo(function HeaderCell({ column, sortKey, sortDir, onSort }) {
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
export const TableRow = memo(function TableRow({ athlete, columns, isSelected, onClick }) {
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
