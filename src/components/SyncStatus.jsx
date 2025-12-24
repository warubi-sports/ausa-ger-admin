import { useState, useEffect } from 'react'
import { getSyncStatus, triggerSync } from '../lib/supabase'
import { Button, Icon } from './ui'

/**
 * Displays Google Sheets sync status with manual trigger button.
 * Shows last sync time, status indicator, and sync statistics.
 */
export function SyncStatus({ onSyncComplete }) {
    const [status, setStatus] = useState(null)
    const [loading, setLoading] = useState(true)
    const [syncing, setSyncing] = useState(false)
    const [error, setError] = useState(null)
    const [showDetails, setShowDetails] = useState(false)

    // Fetch sync status on mount and every 30 seconds
    useEffect(() => {
        loadStatus()
        const interval = setInterval(loadStatus, 30000)
        return () => clearInterval(interval)
    }, [])

    const loadStatus = async () => {
        try {
            const data = await getSyncStatus()
            setStatus(data)
            setError(null)
        } catch (err) {
            console.error('Failed to load sync status:', err)
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const handleSync = async () => {
        setSyncing(true)
        setError(null)
        try {
            const result = await triggerSync()
            // Reload status after sync
            await loadStatus()
            // Notify parent to refresh data
            if (onSyncComplete) {
                onSyncComplete(result)
            }
        } catch (err) {
            console.error('Sync failed:', err)
            setError(err.message)
        } finally {
            setSyncing(false)
        }
    }

    // Format relative time (e.g., "2 min ago")
    const formatRelativeTime = (dateString) => {
        if (!dateString) return 'Never'
        const date = new Date(dateString)
        const now = new Date()
        const diffMs = now - date
        const diffMin = Math.floor(diffMs / 60000)
        const diffHour = Math.floor(diffMs / 3600000)
        const diffDay = Math.floor(diffMs / 86400000)

        if (diffMin < 1) return 'Just now'
        if (diffMin < 60) return `${diffMin} min ago`
        if (diffHour < 24) return `${diffHour}h ago`
        return `${diffDay}d ago`
    }

    // Get status indicator color
    const getStatusColor = () => {
        if (syncing || status?.status === 'running') return 'var(--accent-warning)'
        if (status?.status === 'success') return 'var(--accent-success)'
        if (status?.status === 'error' || status?.status === 'partial') return 'var(--accent-danger)'
        return 'var(--text-secondary)'
    }

    // Get status icon
    const getStatusIcon = () => {
        if (syncing || status?.status === 'running') return 'Loader2'
        if (status?.status === 'success') return 'CheckCircle'
        if (status?.status === 'error') return 'XCircle'
        if (status?.status === 'partial') return 'AlertTriangle'
        return 'Cloud'
    }

    if (loading) {
        return (
            <div className="sync-status">
                <Icon name="Loader2" size="sm" className="spinner" />
            </div>
        )
    }

    return (
        <div className="sync-status-container">
            <div
                className="sync-status"
                onMouseEnter={() => setShowDetails(true)}
                onMouseLeave={() => setShowDetails(false)}
            >
                <Icon
                    name={getStatusIcon()}
                    size="sm"
                    style={{ color: getStatusColor() }}
                    className={syncing || status?.status === 'running' ? 'spinner' : ''}
                />
                <span className="sync-time">
                    {syncing ? 'Syncing...' : formatRelativeTime(status?.completed_at || status?.started_at)}
                </span>

                {/* Sync details dropdown */}
                {showDetails && status && !syncing && (
                    <div className="sync-details-dropdown">
                        <div className="sync-details-header">
                            <Icon name="FileSpreadsheet" size="sm" />
                            <span>Google Sheets Sync</span>
                        </div>
                        <div className="sync-details-stats">
                            <div className="sync-stat">
                                <span className="sync-stat-value">{status.rows_processed || 0}</span>
                                <span className="sync-stat-label">Processed</span>
                            </div>
                            <div className="sync-stat">
                                <span className="sync-stat-value" style={{ color: 'var(--accent-success)' }}>
                                    {status.rows_updated || 0}
                                </span>
                                <span className="sync-stat-label">Updated</span>
                            </div>
                            <div className="sync-stat">
                                <span className="sync-stat-value">{status.rows_skipped || 0}</span>
                                <span className="sync-stat-label">Skipped</span>
                            </div>
                        </div>
                        {status.errors && status.errors.length > 0 && (
                            <div className="sync-errors">
                                <Icon name="AlertTriangle" size="sm" color="danger" />
                                <span>{status.errors.length} error(s)</span>
                            </div>
                        )}
                        <div className="sync-details-footer">
                            Last sync: {new Date(status.completed_at || status.started_at).toLocaleString()}
                        </div>
                    </div>
                )}
            </div>

            <Button
                variant="ghost"
                size="sm"
                leftIcon={syncing ? 'Loader2' : 'RefreshCw'}
                onClick={handleSync}
                disabled={syncing}
                title="Sync from Google Sheets"
                className={syncing ? 'syncing' : ''}
            >
                {syncing ? 'Syncing' : 'Sync'}
            </Button>

            {error && (
                <div className="sync-error-toast">
                    <Icon name="AlertTriangle" size="sm" />
                    <span>{error}</span>
                </div>
            )}
        </div>
    )
}
