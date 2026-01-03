/**
 * PulseBoard - Public feedback board
 *
 * Shows all feedback with voting, status indicators, and
 * a "Recently Shipped" section to close the loop.
 */
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Icon, Button } from '../ui'
import { useAuth } from '../../lib/auth'
import {
    getPulses,
    getShippedPulses,
    toggleVote,
    getUnreadNotifications,
    markAllNotificationsRead
} from '../../lib/pulseService'
import { PulseModal } from './PulseModal'

const STATUS_CONFIG = {
    new: { label: 'New', color: 'var(--text-secondary)', icon: 'Circle' },
    planned: { label: 'Planned', color: 'var(--accent-primary)', icon: 'Calendar' },
    in_progress: { label: 'In Progress', color: 'var(--accent-warning)', icon: 'Loader2' },
    shipped: { label: 'Shipped', color: 'var(--accent-success)', icon: 'CheckCircle' },
    wont_do: { label: "Won't Do", color: 'var(--text-secondary)', icon: 'XCircle' }
}

const TYPE_CONFIG = {
    bug: { icon: 'Bug', color: 'var(--accent-danger)' },
    idea: { icon: 'Lightbulb', color: 'var(--accent-warning)' },
    question: { icon: 'HelpCircle', color: 'var(--accent-primary)' }
}

export function PulseBoard() {
    const { user, isAdmin } = useAuth()
    const [pulses, setPulses] = useState([])
    const [shippedPulses, setShippedPulses] = useState([])
    const [notifications, setNotifications] = useState([])
    const [loading, setLoading] = useState(true)
    const [sortBy, setSortBy] = useState('votes')
    const [filterType, setFilterType] = useState('all')
    const [showModal, setShowModal] = useState(false)

    // Fetch data
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true)
            try {
                const [pulsesData, shippedData, notificationsData] = await Promise.all([
                    getPulses({ sortBy }),
                    getShippedPulses(5),
                    getUnreadNotifications()
                ])
                setPulses(pulsesData)
                setShippedPulses(shippedData)
                setNotifications(notificationsData)
            } catch (err) {
                console.error('Failed to load pulses:', err)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [sortBy])

    // Handle vote toggle
    const handleVote = async (pulseId) => {
        if (!user) return

        try {
            const result = await toggleVote(pulseId, user.id)
            // Optimistic update
            setPulses(prev => prev.map(p => {
                if (p.id === pulseId) {
                    return {
                        ...p,
                        vote_count: result.voted ? p.vote_count + 1 : p.vote_count - 1,
                        user_voted: result.voted
                    }
                }
                return p
            }))
        } catch (err) {
            console.error('Failed to vote:', err)
        }
    }

    // Dismiss all notifications
    const handleDismissNotifications = async () => {
        if (!user) return
        try {
            await markAllNotificationsRead(user.id)
            setNotifications([])
        } catch (err) {
            console.error('Failed to dismiss notifications:', err)
        }
    }

    // Filter pulses
    const filteredPulses = pulses.filter(p => {
        if (filterType === 'all') return p.status !== 'shipped' && p.status !== 'wont_do'
        return p.type === filterType && p.status !== 'shipped' && p.status !== 'wont_do'
    })

    // Up next (planned or in progress)
    const upNextPulses = pulses.filter(p =>
        p.status === 'planned' || p.status === 'in_progress'
    ).slice(0, 3)

    const formatDate = (dateStr) => {
        const date = new Date(dateStr)
        const now = new Date()
        const diffMs = now - date
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

        if (diffHours < 1) return 'Just now'
        if (diffHours < 24) return `${diffHours}h ago`
        if (diffDays < 7) return `${diffDays}d ago`
        return date.toLocaleDateString()
    }

    if (loading) {
        return (
            <div className="pulse-board">
                <div className="pulse-board__loading">
                    <Icon name="Loader2" size="lg" className="spinner" />
                    <p>Loading feedback...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="pulse-board">
            <header className="pulse-board__header">
                <div className="pulse-board__title">
                    <Link to="/" className="pulse-board__back">
                        <Icon name="ArrowLeft" size="sm" />
                    </Link>
                    <h1>
                        <Icon name="Zap" size="lg" color="amber" />
                        Pulse Board
                    </h1>
                </div>
                <div className="pulse-board__actions">
                    {isAdmin && (
                        <Link to="/pulse/admin">
                            <Button variant="ghost" size="sm" leftIcon="Settings">
                                Admin
                            </Button>
                        </Link>
                    )}
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon="Plus"
                        onClick={() => setShowModal(true)}
                    >
                        New Pulse
                    </Button>
                </div>
            </header>

            {/* Notifications banner */}
            {notifications.length > 0 && (
                <div className="pulse-notifications-banner">
                    <div className="pulse-notifications-banner__content">
                        <Icon name="Bell" size="sm" color="amber" />
                        <span>You have {notifications.length} update{notifications.length > 1 ? 's' : ''} on your feedback!</span>
                    </div>
                    <button onClick={handleDismissNotifications}>
                        <Icon name="X" size="sm" />
                    </button>
                </div>
            )}

            <div className="pulse-board__content">
                {/* Recently Shipped */}
                {shippedPulses.length > 0 && (
                    <section className="pulse-section pulse-section--shipped">
                        <h2>
                            <Icon name="Sparkles" size="sm" color="success" />
                            Recently Shipped
                        </h2>
                        <div className="pulse-shipped-list">
                            {shippedPulses.map(pulse => (
                                <div key={pulse.id} className="pulse-shipped-item">
                                    <Icon name="CheckCircle" size="sm" color="success" />
                                    <div className="pulse-shipped-item__content">
                                        <p>{pulse.message}</p>
                                        <span className="pulse-shipped-item__meta">
                                            Shipped {formatDate(pulse.shipped_at)} · Suggested by {pulse.user_name}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Up Next */}
                {upNextPulses.length > 0 && (
                    <section className="pulse-section pulse-section--up-next">
                        <h2>
                            <Icon name="Rocket" size="sm" color="primary" />
                            Up Next
                        </h2>
                        <div className="pulse-list">
                            {upNextPulses.map(pulse => (
                                <PulseCard
                                    key={pulse.id}
                                    pulse={pulse}
                                    onVote={handleVote}
                                    formatDate={formatDate}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* Open Ideas / Bugs / Questions */}
                <section className="pulse-section">
                    <div className="pulse-section__header">
                        <h2>
                            <Icon name="MessageSquare" size="sm" />
                            Open Feedback
                        </h2>
                        <div className="pulse-section__controls">
                            <select
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value)}
                                className="pulse-filter-select"
                            >
                                <option value="all">All Types</option>
                                <option value="idea">Ideas</option>
                                <option value="bug">Bugs</option>
                                <option value="question">Questions</option>
                            </select>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="pulse-filter-select"
                            >
                                <option value="votes">Most Votes</option>
                                <option value="created_at">Newest</option>
                            </select>
                        </div>
                    </div>

                    {filteredPulses.length === 0 ? (
                        <div className="pulse-empty">
                            <Icon name="Inbox" size="xl" />
                            <p>No open feedback yet. Be the first to submit!</p>
                        </div>
                    ) : (
                        <div className="pulse-list">
                            {filteredPulses.map(pulse => (
                                <PulseCard
                                    key={pulse.id}
                                    pulse={pulse}
                                    onVote={handleVote}
                                    formatDate={formatDate}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <PulseModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                onSuccess={() => {
                    setShowModal(false)
                    // Refetch
                    getPulses({ sortBy }).then(setPulses)
                }}
            />
        </div>
    )
}

function PulseCard({ pulse, onVote, formatDate }) {
    const typeConfig = TYPE_CONFIG[pulse.type]
    const statusConfig = STATUS_CONFIG[pulse.status]

    return (
        <div className="pulse-card">
            <button
                className={`pulse-card__vote ${pulse.user_voted ? 'pulse-card__vote--voted' : ''}`}
                onClick={() => onVote(pulse.id)}
                aria-label={pulse.user_voted ? 'Remove vote' : 'Vote for this'}
            >
                <Icon name="ChevronUp" size="sm" />
                <span>{pulse.vote_count}</span>
            </button>

            <div className="pulse-card__content">
                <div className="pulse-card__header">
                    <span
                        className="pulse-card__type"
                        style={{ color: typeConfig.color }}
                    >
                        <Icon name={typeConfig.icon} size="xs" />
                    </span>
                    <span
                        className="pulse-card__status"
                        style={{ color: statusConfig.color }}
                    >
                        <Icon name={statusConfig.icon} size="xs" />
                        {statusConfig.label}
                    </span>
                </div>
                <p className="pulse-card__message">{pulse.message}</p>
                <div className="pulse-card__meta">
                    <span>{pulse.user_name}</span>
                    <span>·</span>
                    <span>{formatDate(pulse.created_at)}</span>
                    {pulse.page_context && (
                        <>
                            <span>·</span>
                            <span className="pulse-card__context">
                                <Icon name="MapPin" size="xs" />
                                {pulse.page_context}
                            </span>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default PulseBoard
