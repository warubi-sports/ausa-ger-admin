/**
 * PulseAdmin - Admin feedback management
 *
 * View all feedback grouped by status, update statuses,
 * add notes, and manage the feedback pipeline.
 */
import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Icon, Button } from '../ui'
import { useAuth } from '../../lib/auth'
import { getPulsesByStatus, updatePulseStatus } from '../../lib/pulseService'
import { useToast } from '../ui/Toast'

const STATUS_CONFIG = {
    new: { label: 'New', color: 'var(--text-secondary)', icon: 'Circle', next: 'planned' },
    planned: { label: 'Planned', color: 'var(--accent-primary)', icon: 'Calendar', next: 'in_progress' },
    in_progress: { label: 'In Progress', color: 'var(--accent-warning)', icon: 'Loader2', next: 'shipped' },
    shipped: { label: 'Shipped', color: 'var(--accent-success)', icon: 'CheckCircle', next: null },
    wont_do: { label: "Won't Do", color: 'var(--text-secondary)', icon: 'XCircle', next: null }
}

const TYPE_ICONS = {
    bug: 'Bug',
    idea: 'Lightbulb',
    question: 'HelpCircle'
}

export function PulseAdmin() {
    const { user, isAdmin, loading: authLoading } = useAuth()
    const { toast } = useToast()
    const [pulsesByStatus, setPulsesByStatus] = useState({})
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('new')
    const [updatingId, setUpdatingId] = useState(null)

    // Fetch all pulses grouped by status
    useEffect(() => {
        const fetchPulses = async () => {
            setLoading(true)
            try {
                const data = await getPulsesByStatus()
                setPulsesByStatus(data)
            } catch (err) {
                console.error('Failed to load pulses:', err)
                toast.error('Failed to load feedback')
            } finally {
                setLoading(false)
            }
        }

        if (isAdmin) {
            fetchPulses()
        }
    }, [isAdmin])

    // Handle status change
    const handleStatusChange = async (pulseId, newStatus) => {
        setUpdatingId(pulseId)
        try {
            await updatePulseStatus(pulseId, newStatus)
            // Refetch to update lists
            const data = await getPulsesByStatus()
            setPulsesByStatus(data)
            toast.success(`Status updated to ${STATUS_CONFIG[newStatus].label}`)
        } catch (err) {
            console.error('Failed to update status:', err)
            toast.error('Failed to update status')
        } finally {
            setUpdatingId(null)
        }
    }

    // Quick action: Move to next status
    const handleQuickAdvance = async (pulse) => {
        const nextStatus = STATUS_CONFIG[pulse.status].next
        if (nextStatus) {
            await handleStatusChange(pulse.id, nextStatus)
        }
    }

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    // Redirect if not admin
    if (authLoading) {
        return (
            <div className="pulse-admin">
                <div className="pulse-admin__loading">
                    <Icon name="Loader2" size="lg" className="spinner" />
                </div>
            </div>
        )
    }

    if (!isAdmin) {
        return <Navigate to="/pulse" replace />
    }

    const tabs = [
        { id: 'new', label: 'New', count: pulsesByStatus.new?.length || 0 },
        { id: 'planned', label: 'Planned', count: pulsesByStatus.planned?.length || 0 },
        { id: 'in_progress', label: 'In Progress', count: pulsesByStatus.in_progress?.length || 0 },
        { id: 'shipped', label: 'Shipped', count: pulsesByStatus.shipped?.length || 0 },
        { id: 'wont_do', label: "Won't Do", count: pulsesByStatus.wont_do?.length || 0 }
    ]

    const activePulses = pulsesByStatus[activeTab] || []

    return (
        <div className="pulse-admin">
            <header className="pulse-admin__header">
                <div className="pulse-admin__title">
                    <Link to="/pulse" className="pulse-admin__back">
                        <Icon name="ArrowLeft" size="sm" />
                    </Link>
                    <h1>
                        <Icon name="Settings" size="lg" />
                        Pulse Admin
                    </h1>
                </div>
                <div className="pulse-admin__stats">
                    <span className="pulse-admin__stat">
                        <strong>{pulsesByStatus.new?.length || 0}</strong> new
                    </span>
                    <span className="pulse-admin__stat">
                        <strong>{pulsesByStatus.in_progress?.length || 0}</strong> in progress
                    </span>
                </div>
            </header>

            {/* Status tabs */}
            <div className="pulse-admin__tabs">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        className={`pulse-admin__tab ${activeTab === tab.id ? 'pulse-admin__tab--active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                        style={{ '--tab-color': STATUS_CONFIG[tab.id].color }}
                    >
                        <Icon name={STATUS_CONFIG[tab.id].icon} size="sm" />
                        <span>{tab.label}</span>
                        {tab.count > 0 && (
                            <span className="pulse-admin__tab-count">{tab.count}</span>
                        )}
                    </button>
                ))}
            </div>

            {/* Pulse list */}
            <div className="pulse-admin__content">
                {loading ? (
                    <div className="pulse-admin__loading">
                        <Icon name="Loader2" size="lg" className="spinner" />
                    </div>
                ) : activePulses.length === 0 ? (
                    <div className="pulse-admin__empty">
                        <Icon name="Inbox" size="xl" />
                        <p>No {activeTab.replace('_', ' ')} feedback</p>
                    </div>
                ) : (
                    <div className="pulse-admin__list">
                        {activePulses.map(pulse => (
                            <div key={pulse.id} className="pulse-admin-card">
                                <div className="pulse-admin-card__header">
                                    <span className="pulse-admin-card__type">
                                        <Icon name={TYPE_ICONS[pulse.type]} size="sm" />
                                        {pulse.type}
                                    </span>
                                    <span className="pulse-admin-card__votes">
                                        <Icon name="ChevronUp" size="xs" />
                                        {pulse.vote_count} votes
                                    </span>
                                </div>

                                <p className="pulse-admin-card__message">{pulse.message}</p>

                                <div className="pulse-admin-card__meta">
                                    <span>
                                        <Icon name="User" size="xs" />
                                        {pulse.user_name}
                                    </span>
                                    <span>
                                        <Icon name="Clock" size="xs" />
                                        {formatDate(pulse.created_at)}
                                    </span>
                                    {pulse.page_context && (
                                        <span>
                                            <Icon name="MapPin" size="xs" />
                                            {pulse.page_context}
                                        </span>
                                    )}
                                </div>

                                <div className="pulse-admin-card__actions">
                                    {/* Status dropdown */}
                                    <select
                                        value={pulse.status}
                                        onChange={(e) => handleStatusChange(pulse.id, e.target.value)}
                                        disabled={updatingId === pulse.id}
                                        className="pulse-status-select"
                                    >
                                        {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                                            <option key={key} value={key}>
                                                {config.label}
                                            </option>
                                        ))}
                                    </select>

                                    {/* Quick advance button */}
                                    {STATUS_CONFIG[pulse.status].next && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={() => handleQuickAdvance(pulse)}
                                            loading={updatingId === pulse.id}
                                            leftIcon="ArrowRight"
                                        >
                                            Move to {STATUS_CONFIG[STATUS_CONFIG[pulse.status].next].label}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default PulseAdmin
