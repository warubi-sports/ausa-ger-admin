/**
 * MobileActionMenu - Bottom sheet action menu for mobile
 *
 * Reusable action menu with:
 * - Bottom sheet with swipe-to-dismiss
 * - Icon + label action items
 * - Haptic feedback on actions
 */
import { useState, useRef } from 'react'
import { Icon } from './ui'
import { hapticLight, hapticSuccess } from '../lib/haptic'

/**
 * @param {Object} props
 * @param {boolean} props.isOpen - Sheet visibility
 * @param {Function} props.onClose - Close handler
 * @param {Array} props.actions - Array of action objects { icon, label, onClick, variant? }
 * @param {string} props.title - Optional menu title
 */
export function MobileActionMenu({ isOpen, onClose, actions = [], title }) {
    const sheetRef = useRef(null)
    const [dragStart, setDragStart] = useState(null)
    const [dragOffset, setDragOffset] = useState(0)

    // Handle swipe-to-dismiss
    const handleTouchStart = (e) => {
        setDragStart(e.touches[0].clientY)
    }

    const handleTouchMove = (e) => {
        if (dragStart === null) return
        const offset = Math.max(0, e.touches[0].clientY - dragStart)
        setDragOffset(offset)
    }

    const handleTouchEnd = () => {
        if (dragOffset > 80) {
            hapticLight()
            onClose()
        }
        setDragStart(null)
        setDragOffset(0)
    }

    // Close on backdrop click
    const handleBackdropClick = (e) => {
        if (e.target.classList.contains('action-menu-backdrop')) {
            hapticLight()
            onClose()
        }
    }

    // Handle action click
    const handleAction = (action) => {
        hapticLight()
        action.onClick?.()
        if (!action.keepOpen) {
            onClose()
        }
    }

    if (!isOpen) return null

    return (
        <div
            className="action-menu-backdrop"
            onClick={handleBackdropClick}
            style={{ opacity: 1 - (dragOffset / 200) }}
        >
            <div
                ref={sheetRef}
                className="action-menu-sheet"
                style={{ transform: `translateY(${dragOffset}px)` }}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {/* Handle bar */}
                <div className="action-menu-handle">
                    <div className="handle-bar" />
                </div>

                {/* Optional title */}
                {title && (
                    <div className="action-menu-header">
                        <h3>{title}</h3>
                    </div>
                )}

                {/* Action items */}
                <div className="action-menu-items">
                    {actions.map((action, index) => (
                        <button
                            key={index}
                            className={`action-menu-item ${action.variant || ''}`}
                            onClick={() => handleAction(action)}
                            disabled={action.disabled}
                        >
                            <Icon name={action.icon} size="md" />
                            <span>{action.label}</span>
                        </button>
                    ))}
                </div>

                {/* Cancel button */}
                <div className="action-menu-footer">
                    <button className="action-menu-cancel" onClick={onClose}>
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    )
}
