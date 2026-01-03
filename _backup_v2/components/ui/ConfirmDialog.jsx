/**
 * Confirmation Dialog
 *
 * A polished modal dialog for confirming destructive or important actions.
 * Features focus trap, keyboard navigation, and accessible ARIA attributes.
 *
 * @example
 * <ConfirmDialog
 *   isOpen={showConfirm}
 *   title="Delete Athlete?"
 *   message="This action cannot be undone. The athlete's data will be permanently removed."
 *   confirmText="Delete"
 *   variant="danger"
 *   onConfirm={handleDelete}
 *   onCancel={() => setShowConfirm(false)}
 * />
 */

import { useEffect, useRef, useCallback, useState } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'

const VARIANT_CONFIG = {
  default: {
    icon: 'AlertCircle',
    iconColor: 'indigo',
    confirmVariant: 'primary',
  },
  danger: {
    icon: 'AlertTriangle',
    iconColor: 'danger',
    confirmVariant: 'danger',
  },
  warning: {
    icon: 'AlertTriangle',
    iconColor: 'warning',
    confirmVariant: 'primary',
  },
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'default',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const cancelButtonRef = useRef(null)
  const confirmButtonRef = useRef(null)
  const previousActiveElement = useRef(null)

  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.default

  // Store previously focused element and focus cancel button on open
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement
      // Small delay to ensure dialog is rendered
      requestAnimationFrame(() => {
        cancelButtonRef.current?.focus()
      })
    } else {
      // Restore focus when closing
      previousActiveElement.current?.focus()
    }
  }, [isOpen])

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        e.preventDefault()
        onCancel?.()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, loading, onCancel])

  // Focus trap
  const handleKeyDown = useCallback((e) => {
    if (e.key !== 'Tab') return

    const focusableElements = dialogRef.current?.querySelectorAll(
      'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )

    if (!focusableElements?.length) return

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (e.shiftKey) {
      // Shift + Tab
      if (document.activeElement === firstElement) {
        e.preventDefault()
        lastElement.focus()
      }
    } else {
      // Tab
      if (document.activeElement === lastElement) {
        e.preventDefault()
        firstElement.focus()
      }
    }
  }, [])

  // Prevent body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className="ui-confirm-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onCancel?.()
        }
      }}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className={`ui-confirm-dialog ui-confirm-dialog--${variant}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        onKeyDown={handleKeyDown}
      >
        {/* Icon header */}
        <div className="ui-confirm-dialog__icon-wrapper">
          <div className={`ui-confirm-dialog__icon ui-confirm-dialog__icon--${variant}`}>
            <Icon name={config.icon} size="lg" color={config.iconColor} />
          </div>
        </div>

        {/* Content */}
        <div className="ui-confirm-dialog__content">
          <h2 id="confirm-dialog-title" className="ui-confirm-dialog__title">
            {title}
          </h2>
          {message && (
            <p id="confirm-dialog-message" className="ui-confirm-dialog__message">
              {message}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="ui-confirm-dialog__actions">
          <Button
            ref={cancelButtonRef}
            variant="ghost"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </Button>
          <Button
            ref={confirmButtonRef}
            variant={config.confirmVariant}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  )
}

/**
 * Hook for managing confirm dialog state
 *
 * @example
 * const { confirm, ConfirmDialogComponent } = useConfirmDialog()
 *
 * const handleDelete = async () => {
 *   const confirmed = await confirm({
 *     title: 'Delete Athlete?',
 *     message: 'This cannot be undone.',
 *     variant: 'danger',
 *     confirmText: 'Delete'
 *   })
 *   if (confirmed) {
 *     // proceed with deletion
 *   }
 * }
 *
 * return (
 *   <>
 *     <Button onClick={handleDelete}>Delete</Button>
 *     {ConfirmDialogComponent}
 *   </>
 * )
 */
export function useConfirmDialog() {
  const resolverRef = useRef(null)
  const [dialogState, setDialogState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    variant: 'default',
    loading: false,
  })

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve
      setDialogState({
        isOpen: true,
        title: options.title || 'Confirm',
        message: options.message || '',
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        variant: options.variant || 'default',
        loading: false,
      })
    })
  }, [])

  const handleConfirm = useCallback(() => {
    resolverRef.current?.(true)
    setDialogState(prev => ({ ...prev, isOpen: false }))
  }, [])

  const handleCancel = useCallback(() => {
    resolverRef.current?.(false)
    setDialogState(prev => ({ ...prev, isOpen: false }))
  }, [])

  const ConfirmDialogComponent = (
    <ConfirmDialog
      isOpen={dialogState.isOpen}
      title={dialogState.title}
      message={dialogState.message}
      confirmText={dialogState.confirmText}
      cancelText={dialogState.cancelText}
      variant={dialogState.variant}
      loading={dialogState.loading}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  )

  return { confirm, ConfirmDialogComponent }
}

export default ConfirmDialog
