/**
 * MobileAthleteDetail - Full-screen mobile athlete view
 *
 * Touch-optimized detail view with:
 * - Sticky header with back button
 * - Coach Card for quick sharing (front and center!)
 * - Swipeable tabs (Profile/Tasks/AI)
 * - Bottom action bar (Call, Email, AI)
 * - 44px minimum touch targets
 */
import { useState, useRef, useCallback, useMemo } from 'react'
import { Icon } from '../ui'
import { useAthleteProfile } from './useAthleteProfile'
import { MobileTasksPanel } from './MobileTasksPanel'
import { TasksPanel } from './TasksPanel'
import { MobileActionMenu } from '../MobileActionMenu'
import { CoachCard } from '../CoachCard'
import { CoachExport } from '../CoachExport'
import { callGemini, hasApiKey } from '../../lib/geminiClient'
import { createAthleteContext } from '../../lib/athleteContext'
import { AI_PROMPTS } from '../../lib/promptTemplates'
import { hapticLight, hapticSuccess } from '../../lib/haptic'

// Status options for dropdown
const STATUS_OPTIONS = [
    'New',
    'Building Profile',
    'Ready to Promote',
    'In Conversation',
    'Placed',
    'Committed',
    'On Hold',
    'Unresponsive',
    'Indecisive',
    'Lost'
]

// Tabs for mobile detail view
const TABS = [
    { id: 'profile', label: 'Profile', icon: 'User' },
    { id: 'tasks', label: 'Tasks', icon: 'CheckCircle' },
    { id: 'ai', label: 'AI', icon: 'Sparkles' }
]

/**
 * Get status color for header
 */
function getStatusColor(status) {
    const colors = {
        'Ready to Promote': 'var(--accent-success)',
        'Building Profile': 'var(--accent-primary)',
        'Placed': 'var(--accent-tertiary)',
        'Committed': 'var(--accent-tertiary)',
        'In Conversation': 'var(--accent-warning)',
        'New': 'var(--text-secondary)'
    }
    return colors[status] || 'var(--text-secondary)'
}

/**
 * MobileAthleteDetail component
 * @param {Object} props
 * @param {Object} props.athlete - Athlete data
 * @param {Function} props.onClose - Close handler
 * @param {Function} props.onUpdate - Update handler
 * @param {Function} props.onCall - Call action handler
 * @param {Function} props.onEmail - Email action handler
 */
export function MobileAthleteDetail({ athlete, onClose, onUpdate, onCall, onEmail }) {
    const [activeTab, setActiveTab] = useState('profile')
    const [aiLoading, setAiLoading] = useState(null)
    const [aiResult, setAiResult] = useState(null)
    const [showMoreMenu, setShowMoreMenu] = useState(false)
    const [showExport, setShowExport] = useState(false)
    const [isClosing, setIsClosing] = useState(false)
    const contentRef = useRef(null)

    // Handle animated close
    const handleClose = useCallback(() => {
        hapticLight()
        setIsClosing(true)
        // Wait for animation to complete before unmounting
        setTimeout(() => {
            onClose()
        }, 200) // Match slideOutRight duration
    }, [onClose])

    const profile = useAthleteProfile(athlete, onClose, onUpdate)
    const { data, setData, academics, loading, handleUpdate, handleAcademicUpdate, refreshData } = profile

    // Share athlete profile using Web Share API
    const handleShare = useCallback(async () => {
        hapticLight()
        const athleteName = `${data.first_name} ${data.last_name}`
        const shareUrl = `${window.location.origin}?athlete=${athlete.id}`
        const shareText = [
            `${athleteName}`,
            data.sport && `Sport: ${data.sport}`,
            data.position_primary && `Position: ${data.position_primary}`,
            data.recruiting_class && `Class: ${data.recruiting_class}`,
            data.process_status && `Status: ${data.process_status}`
        ].filter(Boolean).join('\n')

        // Try native share first
        if (navigator.share) {
            try {
                await navigator.share({
                    title: `${athleteName} - Athletes USA`,
                    text: shareText,
                    url: shareUrl
                })
                hapticSuccess()
            } catch (err) {
                // User cancelled or error - fall back to clipboard
                if (err.name !== 'AbortError') {
                    await copyToClipboard(shareUrl, athleteName)
                }
            }
        } else {
            // Fallback to clipboard
            await copyToClipboard(shareUrl, athleteName)
        }
        setShowMoreMenu(false)
    }, [data, athlete.id])

    // Copy to clipboard with feedback
    const copyToClipboard = async (url, name) => {
        try {
            await navigator.clipboard.writeText(url)
            hapticSuccess()
            setAiResult({ title: 'Link Copied!', content: `Profile link for ${name} copied to clipboard.` })
        } catch (err) {
            console.error('Failed to copy:', err)
        }
    }

    // Copy email/phone helpers
    const copyEmail = useCallback(async () => {
        if (!data.email) return
        try {
            await navigator.clipboard.writeText(data.email)
            hapticSuccess()
            setAiResult({ title: 'Email Copied!', content: data.email })
        } catch (err) {
            console.error('Failed to copy email:', err)
        }
    }, [data.email])

    const copyPhone = useCallback(async () => {
        if (!data.phone) return
        try {
            await navigator.clipboard.writeText(data.phone)
            hapticSuccess()
            setAiResult({ title: 'Phone Copied!', content: data.phone })
        } catch (err) {
            console.error('Failed to copy phone:', err)
        }
    }, [data.phone])

    // More menu actions
    const menuActions = useMemo(() => [
        { icon: 'Share2', label: 'Share Profile', onClick: handleShare },
        { icon: 'FileText', label: 'Export PDF', onClick: () => setShowExport(true) },
        { icon: 'Mail', label: 'Copy Email', onClick: copyEmail, disabled: !data.email },
        { icon: 'Phone', label: 'Copy Phone', onClick: copyPhone, disabled: !data.phone },
        { icon: 'RefreshCw', label: 'Refresh Data', onClick: refreshData }
    ], [handleShare, copyEmail, copyPhone, data.email, data.phone, refreshData])

    // Handle status change
    const handleStatusChange = async (newStatus) => {
        await handleUpdate('process_status', newStatus)
    }

    // Handle AI quick action
    const handleAiAction = async (actionKey) => {
        if (!hasApiKey()) {
            setAiResult({ title: 'Error', content: 'Gemini API key not configured.' })
            return
        }

        const action = AI_PROMPTS[actionKey]
        if (!action) return

        setAiLoading(actionKey)
        try {
            const context = createAthleteContext(data, academics)
            const result = await callGemini(action.prompt, context, {
                temperature: action.temperature
            })
            setAiResult({ title: action.label, content: result })
        } catch (err) {
            console.error('AI error:', err)
            setAiResult({ title: 'Error', content: 'Failed to generate content. Please try again.' })
        } finally {
            setAiLoading(null)
        }
    }

    // Scroll to top when switching tabs
    const handleTabChange = (tabId) => {
        setActiveTab(tabId)
        contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }

    if (loading) {
        return (
            <div className="mobile-detail">
                <div className="mobile-detail-loading">
                    <Icon name="Loader2" size="lg" className="spin" />
                    <p>Loading athlete...</p>
                </div>
            </div>
        )
    }

    return (
        <div className={`mobile-detail ${isClosing ? 'closing' : ''}`}>
            {/* Sticky Header */}
            <header className="mobile-detail-header">
                <button className="mobile-back-btn" onClick={handleClose} aria-label="Go back">
                    <Icon name="ChevronLeft" size="md" />
                </button>
                <div className="mobile-detail-title">
                    <h1>{data.first_name} {data.last_name}</h1>
                    <div className="mobile-detail-subtitle">
                        <span
                            className="status-indicator"
                            style={{ background: getStatusColor(data.process_status) }}
                        />
                        {data.process_status || 'New'}
                        {data.sport && ` · ${data.sport}`}
                    </div>
                </div>
                <button className="mobile-share-btn" onClick={handleShare} aria-label="Share profile">
                    <Icon name="Share2" size="md" />
                </button>
                <button
                    className="mobile-more-btn"
                    onClick={() => {
                        hapticLight()
                        setShowMoreMenu(true)
                    }}
                    aria-label="More options"
                >
                    <Icon name="MoreVertical" size="md" />
                </button>
            </header>

            {/* Tab Navigation */}
            <nav className="mobile-detail-tabs">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        className={`mobile-tab ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => handleTabChange(tab.id)}
                    >
                        <Icon name={tab.icon} size="sm" />
                        <span>{tab.label}</span>
                    </button>
                ))}
            </nav>

            {/* Scrollable Content */}
            <div className="mobile-detail-content" ref={contentRef}>
                {activeTab === 'profile' && (
                    <MobileProfileTab
                        data={data}
                        academics={academics}
                        onUpdate={handleUpdate}
                        onAcademicUpdate={handleAcademicUpdate}
                        onStatusChange={handleStatusChange}
                        onExport={() => setShowExport(true)}
                    />
                )}
                {activeTab === 'tasks' && (
                    <TasksPanel athlete={athlete} onUpdate={onUpdate} />
                )}
                {activeTab === 'ai' && (
                    <MobileAITab
                        athlete={athlete}
                        data={data}
                        onAiAction={handleAiAction}
                        aiLoading={aiLoading}
                    />
                )}
            </div>

            {/* Bottom Action Bar */}
            <footer className="mobile-detail-actions">
                <button
                    className="mobile-action-btn"
                    onClick={() => onCall?.(athlete)}
                    aria-label="Call athlete"
                >
                    <Icon name="Phone" size="md" />
                    <span>Call</span>
                </button>
                <button
                    className="mobile-action-btn"
                    onClick={() => onEmail?.(athlete)}
                    aria-label="Email athlete"
                >
                    <Icon name="Mail" size="md" />
                    <span>Email</span>
                </button>
                <button
                    className="mobile-action-btn primary"
                    onClick={() => handleTabChange('ai')}
                    aria-label="AI actions"
                >
                    <Icon name="Sparkles" size="md" />
                    <span>AI Draft</span>
                </button>
            </footer>

            {/* AI Result Modal */}
            {aiResult && (
                <div className="mobile-ai-modal" onClick={() => setAiResult(null)}>
                    <div className="mobile-ai-modal-content" onClick={e => e.stopPropagation()}>
                        <div className="mobile-ai-modal-header">
                            <h3>{aiResult.title}</h3>
                            <button
                                className="mobile-ai-modal-close"
                                onClick={() => setAiResult(null)}
                            >
                                <Icon name="X" size="sm" />
                            </button>
                        </div>
                        <div className="mobile-ai-modal-body">
                            {aiResult.content}
                        </div>
                        <div className="mobile-ai-modal-footer">
                            <button
                                className="mobile-ai-copy-btn"
                                onClick={() => {
                                    navigator.clipboard.writeText(aiResult.content)
                                }}
                            >
                                <Icon name="Copy" size="sm" />
                                Copy
                            </button>
                            <button
                                className="mobile-ai-close-btn"
                                onClick={() => setAiResult(null)}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* More Actions Menu */}
            <MobileActionMenu
                isOpen={showMoreMenu}
                onClose={() => setShowMoreMenu(false)}
                actions={menuActions}
                title="Actions"
            />

            {/* Coach Export Modal */}
            {showExport && (
                <CoachExport
                    athlete={data}
                    onClose={() => setShowExport(false)}
                />
            )}
        </div>
    )
}

/**
 * Mobile Profile Tab - Touch-optimized form sections
 */
function MobileProfileTab({ data, academics, onUpdate, onAcademicUpdate, onStatusChange, onExport }) {
    return (
        <div className="mobile-profile">
            {/* Coach Card - Front and Center for Quick Sharing */}
            <CoachCard
                athlete={data}
                academics={academics}
                onExport={onExport}
                compact={true}
            />

            {/* Status Card - Editable */}
            <div className="mobile-status-card">
                <label className="mobile-status-label">Status</label>
                <select
                    className="mobile-status-select"
                    value={data.process_status || 'New'}
                    onChange={(e) => onStatusChange(e.target.value)}
                >
                    {STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                    ))}
                </select>
            </div>

            {/* Quick Info Card */}
            <div className="mobile-info-card">
                <div className="info-row">
                    <span className="info-label">Sport</span>
                    <span className="info-value">{data.sport || '—'}</span>
                </div>
                <div className="info-row">
                    <span className="info-label">Position</span>
                    <span className="info-value">{data.position_primary || data.position || '—'}</span>
                </div>
                <div className="info-row">
                    <span className="info-label">Class</span>
                    <span className="info-value">{data.recruiting_class || '—'}</span>
                </div>
                <div className="info-row">
                    <span className="info-label">Location</span>
                    <span className="info-value">
                        {[data.city, data.country].filter(Boolean).join(', ') || '—'}
                    </span>
                </div>
            </div>

            {/* Scores */}
            {(data.athletic_score || data.academic_score) && (
                <div className="mobile-scores-card">
                    <h3>Scores</h3>
                    <div className="scores-grid">
                        {data.athletic_score && (
                            <div className="score-item">
                                <span className="score-value athletic">{data.athletic_score}</span>
                                <span className="score-label">Athletic</span>
                            </div>
                        )}
                        {data.academic_score && (
                            <div className="score-item">
                                <span className="score-value academic">{data.academic_score}</span>
                                <span className="score-label">Academic</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* NCAA Eligibility */}
            {(data.pred_ncaa_d1 || data.pred_ncaa_d2 || data.pred_ncaa_d3) && (
                <div className="mobile-ncaa-card">
                    <h3>NCAA Eligibility</h3>
                    <div className="ncaa-badges">
                        {data.pred_ncaa_d1 && <span className="ncaa-badge d1">Division I</span>}
                        {data.pred_ncaa_d2 && <span className="ncaa-badge d2">Division II</span>}
                        {data.pred_ncaa_d3 && <span className="ncaa-badge d3">Division III</span>}
                    </div>
                </div>
            )}

            {/* Contact Info */}
            <div className="mobile-contact-card">
                <h3>Contact</h3>
                {data.email && (
                    <a href={`mailto:${data.email}`} className="contact-row">
                        <Icon name="Mail" size="sm" />
                        <span>{data.email}</span>
                    </a>
                )}
                {data.phone && (
                    <a href={`tel:${data.phone}`} className="contact-row">
                        <Icon name="Phone" size="sm" />
                        <span>{data.phone}</span>
                    </a>
                )}
                {!data.email && !data.phone && (
                    <p className="no-contact">No contact info available</p>
                )}
            </div>

            {/* Academic Info */}
            {academics && (
                <div className="mobile-academic-card">
                    <h3>Academics</h3>
                    <div className="info-row">
                        <span className="info-label">GPA</span>
                        <span className="info-value">{academics.gpa || '—'}</span>
                    </div>
                    <div className="info-row">
                        <span className="info-label">SAT</span>
                        <span className="info-value">{academics.sat_total || '—'}</span>
                    </div>
                    <div className="info-row">
                        <span className="info-label">TOEFL</span>
                        <span className="info-value">{academics.toefl_score || '—'}</span>
                    </div>
                    <div className="info-row">
                        <span className="info-label">Major</span>
                        <span className="info-value">{academics.intended_major || '—'}</span>
                    </div>
                </div>
            )}

            {/* Notes */}
            {data.notes && (
                <div className="mobile-notes-card">
                    <h3>Notes</h3>
                    <p>{data.notes}</p>
                </div>
            )}
        </div>
    )
}

/**
 * Mobile AI Tab - AI actions and insights
 */
function MobileAITab({ athlete, data, onAiAction, aiLoading }) {
    const actions = [
        { key: 'draftEmail', icon: 'Mail', label: 'Coach Email' },
        { key: 'evaluateCoach', icon: 'Star', label: 'Evaluation' },
        { key: 'coachPitch', icon: 'Target', label: 'Pitch Script' },
        { key: 'missingDataChecklist', icon: 'CheckSquare', label: 'Checklist' }
    ]

    return (
        <div className="mobile-ai">
            <div className="mobile-ai-card">
                <Icon name="Sparkles" size="lg" />
                <h3>AI Assistant</h3>
                <p>Generate personalized content for {data.first_name}</p>
                <div className="ai-actions-grid">
                    {actions.map(action => (
                        <button
                            key={action.key}
                            className={`ai-action-btn ${aiLoading === action.key ? 'loading' : ''}`}
                            onClick={() => onAiAction(action.key)}
                            disabled={aiLoading}
                        >
                            {aiLoading === action.key ? (
                                <Icon name="Loader2" size="sm" className="spin" />
                            ) : (
                                <Icon name={action.icon} size="sm" />
                            )}
                            {action.label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}
