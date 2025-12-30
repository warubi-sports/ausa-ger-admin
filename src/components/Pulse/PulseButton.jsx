/**
 * PulseButton - Floating feedback trigger
 *
 * Always-visible button in bottom-right corner that opens
 * the feedback modal. Shows notification badge when there
 * are unread status updates.
 */
import { useState, useEffect } from 'react'
import { Icon } from '../ui'
import { getUnreadCount } from '../../lib/pulseService'
import { useAuth } from '../../lib/auth'
import { PulseModal } from './PulseModal'

export function PulseButton() {
    const { user } = useAuth()
    const [isOpen, setIsOpen] = useState(false)
    const [unreadCount, setUnreadCount] = useState(0)

    // Fetch unread notification count
    useEffect(() => {
        if (!user) return

        const fetchCount = async () => {
            try {
                const count = await getUnreadCount()
                setUnreadCount(count)
            } catch (err) {
                console.error('Failed to fetch notification count:', err)
            }
        }

        fetchCount()
        // Poll every 30 seconds for new notifications
        const interval = setInterval(fetchCount, 30000)
        return () => clearInterval(interval)
    }, [user])

    if (!user) return null

    return (
        <>
            <button
                className="pulse-fab"
                onClick={() => setIsOpen(true)}
                aria-label="Give feedback"
                title="Give feedback (Pulse)"
            >
                <Icon name="MessageCircle" size="md" />
                <span className="pulse-fab__label">Pulse</span>
                {unreadCount > 0 && (
                    <span className="pulse-fab__badge">{unreadCount}</span>
                )}
            </button>

            <PulseModal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                onSuccess={() => {
                    setIsOpen(false)
                }}
            />
        </>
    )
}

export default PulseButton
