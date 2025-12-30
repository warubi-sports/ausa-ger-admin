/**
 * PulseModal - Feedback capture form
 *
 * Quick modal for submitting bugs, ideas, or questions.
 * Auto-captures current page context for better debugging.
 */
import { useState } from 'react'
import { Button, Icon } from '../ui'
import { useAuth } from '../../lib/auth'
import { createPulse } from '../../lib/pulseService'
import { useToast } from '../ui/Toast'

const PULSE_TYPES = [
    { id: 'bug', icon: 'Bug', label: 'Bug', color: 'var(--accent-danger)' },
    { id: 'idea', icon: 'Lightbulb', label: 'Idea', color: 'var(--accent-warning)' },
    { id: 'question', icon: 'HelpCircle', label: 'Question', color: 'var(--accent-primary)' }
]

export function PulseModal({ isOpen, onClose, onSuccess }) {
    const { user } = useAuth()
    const { toast } = useToast()
    const [type, setType] = useState('idea')
    const [message, setMessage] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Get current page context
    const getPageContext = () => {
        const path = window.location.pathname
        const hash = window.location.hash
        return `${path}${hash}`.replace(/^\/+/, '') || 'home'
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!message.trim() || !user) return

        setIsSubmitting(true)
        try {
            await createPulse({
                type,
                message: message.trim(),
                pageContext: getPageContext(),
                user
            })

            toast.success('Pulse received! Thanks for the feedback.')
            setMessage('')
            setType('idea')
            onSuccess?.()
        } catch (err) {
            console.error('Failed to submit pulse:', err)
            toast.error('Failed to submit feedback. Please try again.')
        } finally {
            setIsSubmitting(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="pulse-modal-overlay" onClick={onClose}>
            <div className="pulse-modal" onClick={e => e.stopPropagation()}>
                <div className="pulse-modal__header">
                    <h2>
                        <Icon name="Zap" size="sm" color="amber" />
                        What's on your mind?
                    </h2>
                    <button
                        className="pulse-modal__close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <Icon name="X" size="sm" />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    {/* Type selector */}
                    <div className="pulse-type-selector">
                        {PULSE_TYPES.map(t => (
                            <button
                                key={t.id}
                                type="button"
                                className={`pulse-type-btn ${type === t.id ? 'pulse-type-btn--active' : ''}`}
                                onClick={() => setType(t.id)}
                                style={{ '--type-color': t.color }}
                            >
                                <Icon name={t.icon} size="sm" />
                                <span>{t.label}</span>
                            </button>
                        ))}
                    </div>

                    {/* Message input */}
                    <div className="pulse-modal__field">
                        <textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder={
                                type === 'bug'
                                    ? "What went wrong? What did you expect to happen?"
                                    : type === 'idea'
                                    ? "What would make this app better for you?"
                                    : "What are you confused about?"
                            }
                            rows={4}
                            autoFocus
                            required
                        />
                    </div>

                    {/* Context indicator */}
                    <div className="pulse-modal__context">
                        <Icon name="MapPin" size="xs" />
                        <span>Captured from: {getPageContext()}</span>
                    </div>

                    {/* Submit button */}
                    <div className="pulse-modal__actions">
                        <Button
                            variant="ghost"
                            onClick={onClose}
                            type="button"
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            type="submit"
                            loading={isSubmitting}
                            disabled={!message.trim()}
                            leftIcon="Send"
                        >
                            Submit Pulse
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default PulseModal
