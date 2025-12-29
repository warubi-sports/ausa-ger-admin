/**
 * StatusBadge - Clean status indicator
 *
 * Visual status with:
 * - Color coding
 * - Optional dot indicator
 * - Compact and readable
 */

import { memo } from 'react'

const STATUS_STYLES = {
  'New': {
    bg: 'rgba(100, 116, 139, 0.15)',
    color: '#94a3b8',
    dot: '#64748b'
  },
  'Building Profile': {
    bg: 'rgba(251, 191, 36, 0.15)',
    color: '#fbbf24',
    dot: '#fbbf24'
  },
  'Ready to Promote': {
    bg: 'rgba(34, 197, 94, 0.15)',
    color: '#22c55e',
    dot: '#22c55e'
  },
  'In Conversation': {
    bg: 'rgba(59, 130, 246, 0.15)',
    color: '#3b82f6',
    dot: '#3b82f6'
  },
  'Offer Received': {
    bg: 'rgba(168, 85, 247, 0.15)',
    color: '#a855f7',
    dot: '#a855f7'
  },
  'Committed': {
    bg: 'rgba(20, 184, 166, 0.15)',
    color: '#14b8a6',
    dot: '#14b8a6'
  },
  'Placed': {
    bg: 'rgba(6, 182, 212, 0.15)',
    color: '#06b6d4',
    dot: '#06b6d4'
  },
  'On Hold': {
    bg: 'rgba(251, 146, 60, 0.15)',
    color: '#fb923c',
    dot: '#fb923c'
  },
  'Unresponsive': {
    bg: 'rgba(239, 68, 68, 0.15)',
    color: '#ef4444',
    dot: '#ef4444'
  },
  'Lost': {
    bg: 'rgba(107, 114, 128, 0.15)',
    color: '#6b7280',
    dot: '#6b7280'
  }
}

const DEFAULT_STYLE = {
  bg: 'rgba(100, 116, 139, 0.15)',
  color: '#94a3b8',
  dot: '#64748b'
}

export const StatusBadge = memo(function StatusBadge({
  status,
  size = 'md',
  showDot = true
}) {
  const styles = STATUS_STYLES[status] || DEFAULT_STYLE
  const displayStatus = status || 'Unknown'

  const sizeClasses = {
    sm: 'status-badge-sm',
    md: 'status-badge-md',
    lg: 'status-badge-lg'
  }

  return (
    <span
      className={`status-badge ${sizeClasses[size]}`}
      style={{
        backgroundColor: styles.bg,
        color: styles.color
      }}
    >
      {showDot && (
        <span
          className="status-dot"
          style={{ backgroundColor: styles.dot }}
        />
      )}
      {displayStatus}
    </span>
  )
})

export default StatusBadge
