/**
 * EmptyState - Clean empty state display
 *
 * Shows when:
 * - No athletes match filters
 * - First time with no data
 */

import { memo } from 'react'
import { Icon } from '../ui'

export const EmptyState = memo(function EmptyState({
  icon = 'Users',
  title = 'No athletes found',
  message = 'Try adjusting your filters or search query',
  action
}) {
  return (
    <div className="empty-state-v2">
      <div className="empty-icon">
        <Icon name={icon} size="xl" />
      </div>
      <h3 className="empty-title">{title}</h3>
      <p className="empty-message">{message}</p>
      {action && (
        <div className="empty-action">
          {action}
        </div>
      )}
    </div>
  )
})

export default EmptyState
