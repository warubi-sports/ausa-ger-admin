/**
 * LoadingState - Beautiful loading indicators
 *
 * Multiple variants:
 * - Skeleton: For initial page load
 * - Spinner: For quick actions
 * - Progress: For longer operations
 *
 * Key principle: Always show SOMETHING is happening
 */

import { memo } from 'react'
import { Icon } from '../ui'

/**
 * Full page loading state
 */
export const PageLoading = memo(function PageLoading({
  message = 'Loading athletes...'
}) {
  return (
    <div className="loading-page">
      <div className="loading-content">
        <div className="loading-spinner">
          <Icon name="Loader2" size="xl" className="spin" />
        </div>
        <p className="loading-message">{message}</p>
      </div>
    </div>
  )
})

/**
 * Skeleton loader for list items
 */
export const SkeletonList = memo(function SkeletonList({
  count = 8,
  isMobile = false
}) {
  return (
    <div className={`skeleton-list ${isMobile ? 'mobile' : 'desktop'}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="skeleton-item"
          style={{ '--delay': `${i * 50}ms` }}
        >
          <div className="skeleton-avatar" />
          <div className="skeleton-content">
            <div className="skeleton-line skeleton-name" />
            <div className="skeleton-line skeleton-meta" />
          </div>
          <div className="skeleton-badge" />
        </div>
      ))}
    </div>
  )
})

/**
 * Inline spinner for buttons/actions
 */
export const InlineSpinner = memo(function InlineSpinner({
  size = 'sm',
  color = 'currentColor'
}) {
  return (
    <span className={`inline-spinner inline-spinner-${size}`}>
      <Icon name="Loader2" size={size} className="spin" style={{ color }} />
    </span>
  )
})

/**
 * Error state with retry
 */
export const ErrorState = memo(function ErrorState({
  title = 'Something went wrong',
  message = 'Failed to load data. Please try again.',
  onRetry,
  error
}) {
  return (
    <div className="error-state">
      <div className="error-icon">
        <Icon name="AlertTriangle" size="xl" />
      </div>
      <h3 className="error-title">{title}</h3>
      <p className="error-message">{message}</p>
      {error && (
        <code className="error-details">{error}</code>
      )}
      {onRetry && (
        <button className="error-retry-btn" onClick={onRetry}>
          <Icon name="RefreshCw" size="sm" />
          Try again
        </button>
      )}
    </div>
  )
})

export default {
  PageLoading,
  SkeletonList,
  InlineSpinner,
  ErrorState
}
