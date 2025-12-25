/**
 * Keyboard Shortcuts Help Modal
 *
 * Displays available keyboard shortcuts in a beautiful overlay.
 * Triggered by pressing "?" anywhere in the app.
 *
 * @example
 * // In App.jsx:
 * import { KeyboardHelp, useKeyboardHelp } from './components/KeyboardHelp'
 *
 * function App() {
 *   const { isOpen, open, close } = useKeyboardHelp()
 *
 *   return (
 *     <>
 *       {/* ... app content ... *\/}
 *       <KeyboardHelp isOpen={isOpen} onClose={close} />
 *     </>
 *   )
 * }
 */

import { useEffect, useCallback, useState } from 'react'
import { Icon } from './ui/Icon'

// ============================================
// Keyboard Shortcuts Data
// ============================================

const SHORTCUT_SECTIONS = [
  {
    title: 'Navigation',
    shortcuts: [
      { keys: ['j'], description: 'Move down one row' },
      { keys: ['k'], description: 'Move up one row' },
      { keys: ['Enter'], description: 'Open athlete details' },
      { keys: ['Esc'], description: 'Close panel / Cancel' },
    ],
  },
  {
    title: 'View Tabs',
    shortcuts: [
      { keys: ['1'], description: 'Recruiting view' },
      { keys: ['2'], description: 'Academic view' },
      { keys: ['3'], description: 'Placement view' },
      { keys: ['4'], description: 'Home Stats view' },
      { keys: ['5'], description: 'College Stats view' },
    ],
  },
  {
    title: 'Actions',
    shortcuts: [
      { keys: ['/'], description: 'Open AI assistant' },
      { keys: ['?'], description: 'Show this help' },
      { keys: ['Ctrl', 'k'], description: 'Quick search', isMac: ['⌘', 'K'] },
    ],
  },
  {
    title: 'Editing',
    shortcuts: [
      { keys: ['Tab'], description: 'Next field' },
      { keys: ['Shift', 'Tab'], description: 'Previous field' },
      { keys: ['Enter'], description: 'Save field' },
      { keys: ['Esc'], description: 'Cancel edit' },
    ],
  },
]

// ============================================
// Hook for managing keyboard help state
// ============================================

export function useKeyboardHelp() {
  const [isOpen, setIsOpen] = useState(false)

  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  const toggle = useCallback(() => setIsOpen(prev => !prev), [])

  // Global "?" listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger if user is typing in an input
      if (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.isContentEditable
      ) {
        return
      }

      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        toggle()
      }

      // Also close on Escape
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault()
        close()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, toggle, close])

  return { isOpen, open, close, toggle }
}

// ============================================
// KeyboardHelp Component
// ============================================

export function KeyboardHelp({ isOpen, onClose }) {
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

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose?.()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  // Detect if Mac for keyboard symbols
  const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform)

  return (
    <div
      className="ui-keyboard-help-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose?.()
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-help-title"
    >
      <div className="ui-keyboard-help">
        {/* Header */}
        <div className="ui-keyboard-help__header">
          <div className="ui-keyboard-help__title-row">
            <Icon name="Zap" size="md" color="amber" />
            <h2 id="keyboard-help-title" className="ui-keyboard-help__title">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            className="ui-keyboard-help__close"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
          >
            <Icon name="X" size="md" />
          </button>
        </div>

        {/* Shortcut sections */}
        <div className="ui-keyboard-help__content">
          {SHORTCUT_SECTIONS.map((section) => (
            <div key={section.title} className="ui-keyboard-help__section">
              <h3 className="ui-keyboard-help__section-title">{section.title}</h3>
              <div className="ui-keyboard-help__shortcuts">
                {section.shortcuts.map((shortcut, index) => {
                  // Use Mac-specific keys if available and on Mac
                  const displayKeys = (isMac && shortcut.isMac) ? shortcut.isMac : shortcut.keys

                  return (
                    <div key={index} className="ui-keyboard-help__shortcut">
                      <div className="ui-keyboard-help__keys">
                        {displayKeys.map((key, keyIndex) => (
                          <span key={keyIndex}>
                            <kbd className="ui-kbd">{key}</kbd>
                            {keyIndex < displayKeys.length - 1 && (
                              <span className="ui-keyboard-help__key-separator">+</span>
                            )}
                          </span>
                        ))}
                      </div>
                      <span className="ui-keyboard-help__description">
                        {shortcut.description}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer tip */}
        <div className="ui-keyboard-help__footer">
          <span className="ui-keyboard-help__tip">
            Press <kbd className="ui-kbd ui-kbd--sm">?</kbd> anytime to toggle this help
          </span>
        </div>
      </div>
    </div>
  )
}

export default KeyboardHelp
