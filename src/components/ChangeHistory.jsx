import { useState, useEffect } from 'react'
import { getChangeHistory, getVersionSnapshots, restoreToVersion } from '../lib/versionService'
import { getAthleteById } from '../lib/athleteService'
import { useAuth } from '../lib/auth'
import { useToast, useConfirmDialog } from './ui'

// Field display names for better readability
const FIELD_LABELS = {
    first_name: 'First Name',
    last_name: 'Last Name',
    email: 'Email',
    phone: 'Phone',
    sport: 'Sport',
    position_primary: 'Primary Position',
    position_secondary: 'Secondary Position',
    position_tertiary: 'Tertiary Position',
    height_cm: 'Height (cm)',
    weight_kg: 'Weight (kg)',
    date_of_birth: 'Date of Birth',
    citizenship: 'Citizenship',
    country_residence: 'Country',
    process_status: 'Status',
    launch_stage: 'Launch Stage',
    transfer_status: 'Transfer Status',
    academic_year: 'Academic Year',
    placement_season: 'Placement Season',
    strong_foot: 'Strong Foot',
    gender: 'Gender',
    address_street: 'Street',
    address_city: 'City',
    address_state: 'State',
}

function formatDate(dateString) {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    })
}

function formatTimeAgo(dateString) {
    if (!dateString) return ''
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return formatDate(dateString)
}

// Version item in the sidebar
function VersionItem({ version, isSelected, isCurrent, onClick }) {
    return (
        <button
            onClick={onClick}
            className={`version-item ${isSelected ? 'selected' : ''} ${isCurrent ? 'current' : ''}`}
        >
            <div className="version-header">
                <span className="version-number">v{version.version_number}</span>
                {isCurrent && <span className="current-badge">Current</span>}
            </div>
            <div className="version-time">{formatTimeAgo(version.created_at)}</div>
            <div className="version-summary">{version.change_summary || 'Initial version'}</div>
        </button>
    )
}

// Format value for display - handles objects safely
function formatDisplayValue(value) {
    if (value === null || value === undefined) return null
    if (typeof value === 'object') {
        try {
            // For JSONB fields like ai_assessment, show a summary
            return JSON.stringify(value).substring(0, 50) + (JSON.stringify(value).length > 50 ? '…' : '')
        } catch {
            return '[Complex data]'
        }
    }
    return String(value)
}

// Diff row showing old vs new value
function DiffRow({ field, oldValue, newValue, hasChanged }) {
    const label = FIELD_LABELS[field] || field.replace(/_/g, ' ')
    const displayOld = formatDisplayValue(oldValue)
    const displayNew = formatDisplayValue(newValue)

    return (
        <div className={`diff-row ${hasChanged ? 'changed' : ''}`}>
            <div className="diff-field">{label}</div>
            <div className="diff-values">
                <div className={`diff-old ${hasChanged ? 'highlight' : ''}`}>
                    {displayOld ?? <span className="empty">—</span>}
                </div>
                <div className="diff-arrow">{hasChanged ? '→' : ''}</div>
                <div className={`diff-new ${hasChanged ? 'highlight' : ''}`}>
                    {displayNew ?? <span className="empty">—</span>}
                </div>
            </div>
        </div>
    )
}

export function ChangeHistory({ athleteId, onRestore }) {
    const { isAdmin } = useAuth()
    const { toast } = useToast()
    const { confirm, ConfirmDialogComponent } = useConfirmDialog()
    const [versions, setVersions] = useState([])
    const [recentChanges, setRecentChanges] = useState([])
    const [currentData, setCurrentData] = useState(null)
    const [selectedVersion, setSelectedVersion] = useState(null)
    const [loading, setLoading] = useState(true)
    const [restoring, setRestoring] = useState(false)
    const [activeTab, setActiveTab] = useState('versions') // 'versions' or 'changes'

    useEffect(() => {
        loadData()
    }, [athleteId])

    async function loadData() {
        setLoading(true)
        try {
            const [versionsData, changesData, athleteData] = await Promise.all([
                getVersionSnapshots(athleteId),
                getChangeHistory(athleteId),
                getAthleteById(athleteId)
            ])
            setVersions(versionsData)
            setRecentChanges(changesData)
            setCurrentData(athleteData)
        } catch (error) {
            console.error('Failed to load version history:', error)
        }
        setLoading(false)
    }

    async function handleRestore() {
        if (!selectedVersion || restoring) return

        const confirmed = await confirm({
            title: `Restore to Version ${selectedVersion.version_number}?`,
            message: 'This will overwrite the current athlete data with this version. This action cannot be undone.',
            confirmText: 'Restore',
            cancelText: 'Cancel',
            variant: 'warning'
        })
        if (!confirmed) return

        setRestoring(true)
        try {
            await restoreToVersion(athleteId, selectedVersion.id)
            await loadData()
            setSelectedVersion(null)
            toast.success(`Restored to version ${selectedVersion.version_number}`)
            if (onRestore) onRestore()
        } catch (error) {
            console.error('Failed to restore version:', error)
            toast.error('Failed to restore version. Please try again.')
        }
        setRestoring(false)
    }

    // Get fields to compare - with defensive error handling
    function getComparisonFields() {
        try {
            if (!selectedVersion || !currentData) return []

            const snapshot = selectedVersion.snapshot || {}
            const allFields = new Set([
                ...Object.keys(snapshot),
                ...Object.keys(currentData || {})
            ])

            // Filter out system fields
            const excludeFields = ['id', 'created_at', 'updated_at', 'full_name']

            return Array.from(allFields)
                .filter(f => !excludeFields.includes(f))
                .sort()
                .map(field => {
                    const oldVal = snapshot[field]
                    const newVal = currentData?.[field]
                    // Convert to strings for comparison, handling objects
                    const oldStr = typeof oldVal === 'object' ? JSON.stringify(oldVal) : String(oldVal ?? '')
                    const newStr = typeof newVal === 'object' ? JSON.stringify(newVal) : String(newVal ?? '')
                    return {
                        field,
                        oldValue: oldVal,
                        newValue: newVal,
                        hasChanged: oldStr !== newStr
                    }
                })
        } catch (error) {
            console.error('Error comparing versions:', error, { selectedVersion, currentData })
            return [] // Return empty instead of crashing
        }
    }

    if (loading) {
        return (
            <div className="change-history loading">
                <div className="loading-spinner">Loading history...</div>
            </div>
        )
    }

    const comparison = getComparisonFields()
    const changedFields = comparison.filter(f => f.hasChanged)

    return (
        <div className="change-history">
            {/* Tab Navigation */}
            <div className="history-tabs">
                <button
                    className={`tab ${activeTab === 'versions' ? 'active' : ''}`}
                    onClick={() => setActiveTab('versions')}
                >
                    📸 Versions ({versions.length})
                </button>
                <button
                    className={`tab ${activeTab === 'changes' ? 'active' : ''}`}
                    onClick={() => setActiveTab('changes')}
                >
                    📝 Recent Changes ({recentChanges.length})
                </button>
            </div>

            {activeTab === 'versions' ? (
                <div className="versions-view">
                    {versions.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-icon">📸</div>
                            <p>No version history yet</p>
                            <p className="empty-hint">Versions are saved automatically when you edit this profile</p>
                        </div>
                    ) : (
                        <div className="versions-layout">
                            {/* Version List */}
                            <div className="version-list">
                                <div className="list-header">Select a version to compare</div>
                                {versions.map((version, index) => (
                                    <VersionItem
                                        key={version.id}
                                        version={version}
                                        isSelected={selectedVersion?.id === version.id}
                                        isCurrent={index === 0}
                                        onClick={() => setSelectedVersion(index === 0 ? null : version)}
                                    />
                                ))}
                            </div>

                            {/* Comparison View */}
                            <div className="comparison-view">
                                {selectedVersion ? (
                                    <>
                                        <div className="comparison-header">
                                            <div className="comparison-title">
                                                <span className="version-badge old">v{selectedVersion.version_number}</span>
                                                <span className="arrow">→</span>
                                                <span className="version-badge current">Current</span>
                                            </div>
                                            <div className="comparison-meta">
                                                {changedFields.length} field{changedFields.length !== 1 ? 's' : ''} changed
                                            </div>
                                        </div>

                                        <div className="diff-list">
                                            {/* Show changed fields first */}
                                            {changedFields.length > 0 && (
                                                <div className="diff-section">
                                                    <div className="section-label">Changed Fields</div>
                                                    {changedFields.map(item => (
                                                        <DiffRow key={item.field} {...item} />
                                                    ))}
                                                </div>
                                            )}

                                            {/* Show unchanged fields collapsed */}
                                            {comparison.filter(f => !f.hasChanged).length > 0 && (
                                                <details className="unchanged-section">
                                                    <summary>
                                                        Unchanged Fields ({comparison.filter(f => !f.hasChanged).length})
                                                    </summary>
                                                    {comparison.filter(f => !f.hasChanged).map(item => (
                                                        <DiffRow key={item.field} {...item} />
                                                    ))}
                                                </details>
                                            )}
                                        </div>

                                        {isAdmin && (
                                            <div className="restore-section">
                                                <button
                                                    className="restore-btn"
                                                    onClick={handleRestore}
                                                    disabled={restoring}
                                                >
                                                    {restoring ? 'Restoring...' : `⏪ Restore to v${selectedVersion.version_number}`}
                                                </button>
                                                <p className="restore-warning">
                                                    This will overwrite the current data with this version
                                                </p>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="no-selection">
                                        <div className="empty-icon">👈</div>
                                        <p>Select a previous version to compare</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="changes-view">
                    {recentChanges.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-icon">📝</div>
                            <p>No changes recorded yet</p>
                            <p className="empty-hint">Changes are logged automatically when you edit fields</p>
                        </div>
                    ) : (
                        <div className="changes-list">
                            {recentChanges.map(change => (
                                <div key={change.id} className="change-item">
                                    <div className="change-time">{formatTimeAgo(change.changed_at)}</div>
                                    <div className="change-content">
                                        <span className="change-field">
                                            {FIELD_LABELS[change.field_name] || change.field_name}
                                        </span>
                                        <div className="change-values">
                                            <span className="old-value">{change.old_value || '—'}</span>
                                            <span className="arrow">→</span>
                                            <span className="new-value">{change.new_value || '—'}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Confirm dialog for restore action */}
            {ConfirmDialogComponent}
        </div>
    )
}

export default ChangeHistory
