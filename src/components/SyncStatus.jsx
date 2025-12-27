import { useState, useEffect } from 'react'
import { getSyncStatus, triggerSync, SYNC_TABS } from '../lib/syncService'
import { Button, Icon, useToast, useConfirmDialog } from './ui'

/**
 * Displays Google Sheets sync status with manual trigger button.
 * Shows last sync time, status indicator, sync statistics, and error details.
 * Supports syncing from multiple tabs (Players 2026, 2025, Historical).
 * Auto-sync runs every 15 minutes via pg_cron for Players 2026.
 */
export function SyncStatus({ onSyncComplete }) {
    const { toast } = useToast()
    const { confirm, ConfirmDialogComponent } = useConfirmDialog()
    const [status, setStatus] = useState(null)
    const [loading, setLoading] = useState(true)
    const [syncing, setSyncing] = useState(false)
    const [error, setError] = useState(null)
    const [showDetails, setShowDetails] = useState(false)
    const [showErrors, setShowErrors] = useState(false)
    const [selectedTab, setSelectedTab] = useState('Players 2026')
    const [showTabSelector, setShowTabSelector] = useState(false)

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

    const handleSync = async (tabToSync = selectedTab, skipConfirm = false) => {
        // Confirm sync for large datasets (Historical tab has 1800+ athletes)
        if (!skipConfirm) {
            const isLargeSync = tabToSync === 'Historical'
            const confirmed = await confirm({
                title: `Sync from "${tabToSync}"?`,
                message: isLargeSync
                    ? 'This will sync 1800+ athletes from the Historical tab. This may take a few minutes.'
                    : `This will update all matching athlete records from the "${tabToSync}" sheet.`,
                confirmText: 'Start Sync',
                cancelText: 'Cancel',
                variant: 'default'
            })
            if (!confirmed) return
        }

        setSyncing(true)
        setError(null)
        setShowTabSelector(false)
        try {
            const result = await triggerSync(tabToSync)
            // Reload status after sync
            await loadStatus()
            // Show toast with results
            if (result.errors?.length > 0) {
                toast.warning(`Sync "${tabToSync}" completed with ${result.errors.length} error(s)`)
            } else {
                toast.success(`Synced ${result.inserted || 0} new, ${result.updated || 0} updated from "${tabToSync}"`)
            }
            // Notify parent to refresh data
            if (onSyncComplete) {
                onSyncComplete(result)
            }
        } catch (err) {
            console.error('Sync failed:', err)
            setError(err.message)
            toast.error('Sync failed: ' + err.message)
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

    // Calculate next scheduled sync time (every 15 minutes)
    const getNextSyncTime = () => {
        const now = new Date()
        const minutes = now.getMinutes()
        const nextInterval = Math.ceil((minutes + 1) / 15) * 15
        const nextSync = new Date(now)
        nextSync.setMinutes(nextInterval % 60)
        nextSync.setSeconds(0)
        if (nextInterval >= 60) {
            nextSync.setHours(nextSync.getHours() + 1)
        }
        const diffMin = Math.round((nextSync - now) / 60000)
        return diffMin <= 1 ? 'in ~1 min' : `in ~${diffMin} min`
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
                            {status.sync_type === 'scheduled' && (
                                <span className="sync-type-badge">auto</span>
                            )}
                        </div>
                        <div className="sync-details-stats">
                            <div className="sync-stat">
                                <span className="sync-stat-value">{status.rows_processed || 0}</span>
                                <span className="sync-stat-label">Processed</span>
                            </div>
                            <div className="sync-stat">
                                <span className="sync-stat-value text-success">
                                    {status.rows_updated || 0}
                                </span>
                                <span className="sync-stat-label">Updated</span>
                            </div>
                            <div className="sync-stat">
                                <span className="sync-stat-value">{status.rows_skipped || 0}</span>
                                <span className="sync-stat-label">Skipped</span>
                            </div>
                        </div>

                        {/* Error details section */}
                        {status.errors && status.errors.length > 0 && (
                            <div className="sync-errors-section">
                                <div
                                    className="sync-errors-header"
                                    onClick={() => setShowErrors(!showErrors)}
                                >
                                    <Icon name="AlertTriangle" size="sm" color="danger" />
                                    <span>{status.errors.length} error(s)</span>
                                    <Icon
                                        name={showErrors ? 'ChevronUp' : 'ChevronDown'}
                                        size="sm"
                                        className="sync-errors-toggle"
                                    />
                                </div>
                                {showErrors && (
                                    <ul className="sync-errors-list">
                                        {status.errors.slice(0, 10).map((err, i) => (
                                            <li key={i} className="sync-error-item">
                                                <span className="sync-error-row">Row {err.row}</span>
                                                <span className="sync-error-id">{err.athleteId}</span>
                                                <span className="sync-error-msg">{err.error}</span>
                                            </li>
                                        ))}
                                        {status.errors.length > 10 && (
                                            <li className="sync-error-more">
                                                +{status.errors.length - 10} more errors
                                            </li>
                                        )}
                                    </ul>
                                )}
                            </div>
                        )}

                        <div className="sync-details-footer">
                            <div>Last sync: {(status.completed_at || status.started_at)
                                ? new Date(status.completed_at || status.started_at).toLocaleString()
                                : 'Never'}</div>
                            <div className="sync-auto-status">
                                <Icon name="Clock" size="xs" />
                                <span>Auto-sync {getNextSyncTime()}</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Sync button with dropdown for tab selection */}
            <div className="sync-button-group">
                <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={syncing ? 'Loader2' : 'RefreshCw'}
                    onClick={() => handleSync(selectedTab)}
                    disabled={syncing}
                    title={`Sync from "${selectedTab}"`}
                    className={syncing ? 'syncing' : ''}
                >
                    {syncing ? 'Syncing...' : 'Sync'}
                </Button>

                <button
                    className="sync-tab-dropdown-trigger"
                    onClick={() => setShowTabSelector(!showTabSelector)}
                    disabled={syncing}
                    title="Select sheet to sync"
                >
                    <Icon name="ChevronDown" size="xs" />
                </button>

                {showTabSelector && (
                    <div className="sync-tab-dropdown">
                        {SYNC_TABS.map(tab => (
                            <button
                                key={tab.id}
                                className={`sync-tab-option ${selectedTab === tab.id ? 'selected' : ''}`}
                                onClick={() => {
                                    setSelectedTab(tab.id)
                                    handleSync(tab.id)
                                }}
                            >
                                <Icon
                                    name={tab.format === 'legacy' ? 'Archive' : 'Users'}
                                    size="sm"
                                />
                                <span>{tab.label}</span>
                                {tab.format === 'legacy' && (
                                    <span className="sync-tab-badge">1800+ athletes</span>
                                )}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {error && (
                <div className="sync-error-toast">
                    <Icon name="AlertTriangle" size="sm" />
                    <span>{error}</span>
                </div>
            )}

            {/* Confirm dialog for sync action */}
            {ConfirmDialogComponent}
        </div>
    )
}
