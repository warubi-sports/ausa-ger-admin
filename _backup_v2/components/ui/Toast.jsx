/**
 * Toast Notification System
 *
 * A refined, non-blocking notification system with smooth animations,
 * progress countdown, and variant support.
 *
 * @example
 * // In your app root (App.jsx):
 * import { ToastProvider } from './components/ui/Toast'
 * <ToastProvider><App /></ToastProvider>
 *
 * // In any component:
 * import { useToast } from './components/ui/Toast'
 * const { toast } = useToast()
 * toast.success('Saved successfully')
 * toast.error('Failed to save')
 * toast.warning('Check your input')
 * toast.info('New update available')
 */

import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import { Icon } from './Icon'

// ============================================
// Toast Context
// ============================================

const ToastContext = createContext(null)

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

// ============================================
// Toast Provider
// ============================================

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const toastIdRef = useRef(0)

  const addToast = useCallback((message, variant = 'info', options = {}) => {
    const id = ++toastIdRef.current
    const duration = options.duration ?? 5000

    const newToast = {
      id,
      message,
      variant,
      duration,
      action: options.action,  // Optional { label, onClick } for retry buttons
      createdAt: Date.now(),
    }

    setToasts(prev => [...prev, newToast])

    // Auto-dismiss
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id)
      }, duration)
    }

    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  // Convenience methods
  const toast = {
    success: (message, options) => addToast(message, 'success', options),
    error: (message, options) => addToast(message, 'error', options),
    warning: (message, options) => addToast(message, 'warning', options),
    info: (message, options) => addToast(message, 'info', options),
    dismiss: removeToast,
    dismissAll: () => setToasts([]),
  }

  return (
    <ToastContext.Provider value={{ toast, toasts }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  )
}

// ============================================
// Toast Container (renders in portal position)
// ============================================

function ToastContainer({ toasts, onDismiss }) {
  if (toasts.length === 0) return null

  return (
    <div className="ui-toast-container" role="region" aria-label="Notifications" aria-live="polite">
      {toasts.map((toast, index) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          index={index}
          onDismiss={() => onDismiss(toast.id)}
        />
      ))}
    </div>
  )
}

// ============================================
// Individual Toast
// ============================================

const VARIANT_CONFIG = {
  success: {
    icon: 'CheckCircle',
    iconColor: 'success',
    label: 'Success',
  },
  error: {
    icon: 'XCircle',
    iconColor: 'danger',
    label: 'Error',
  },
  warning: {
    icon: 'AlertTriangle',
    iconColor: 'warning',
    label: 'Warning',
  },
  info: {
    icon: 'Info',
    iconColor: 'indigo',
    label: 'Info',
  },
}

function ToastItem({ toast, index, onDismiss }) {
  const [isExiting, setIsExiting] = useState(false)
  const [progress, setProgress] = useState(100)
  const config = VARIANT_CONFIG[toast.variant] || VARIANT_CONFIG.info

  // Progress bar animation
  useEffect(() => {
    if (toast.duration <= 0) return

    const startTime = toast.createdAt
    const endTime = startTime + toast.duration

    const updateProgress = () => {
      const now = Date.now()
      const remaining = Math.max(0, endTime - now)
      const percent = (remaining / toast.duration) * 100
      setProgress(percent)

      if (percent > 0) {
        requestAnimationFrame(updateProgress)
      }
    }

    const animationFrame = requestAnimationFrame(updateProgress)
    return () => cancelAnimationFrame(animationFrame)
  }, [toast.createdAt, toast.duration])

  const handleDismiss = () => {
    setIsExiting(true)
    setTimeout(onDismiss, 200) // Match exit animation duration
  }

  return (
    <div
      className={`
        ui-toast
        ui-toast--${toast.variant}
        ${isExiting ? 'ui-toast--exiting' : ''}
      `.trim().replace(/\s+/g, ' ')}
      role="alert"
      aria-live="assertive"
      style={{ '--toast-index': index }}
    >
      {/* Icon */}
      <div className="ui-toast__icon">
        <Icon name={config.icon} size="md" color={config.iconColor} />
      </div>

      {/* Content */}
      <div className="ui-toast__content">
        <span className="ui-toast__message">{toast.message}</span>
      </div>

      {/* Action button (e.g., Retry) */}
      {toast.action && (
        <button
          className="ui-toast__action"
          onClick={() => {
            toast.action.onClick()
            handleDismiss()
          }}
        >
          {toast.action.label}
        </button>
      )}

      {/* Dismiss button */}
      <button
        className="ui-toast__dismiss"
        onClick={handleDismiss}
        aria-label="Dismiss notification"
      >
        <Icon name="X" size="sm" />
      </button>

      {/* Progress bar */}
      {toast.duration > 0 && (
        <div className="ui-toast__progress">
          <div
            className="ui-toast__progress-bar"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  )
}

export default ToastProvider
