/**
 * MobileAthleteDetail - Full-screen mobile athlete view
 *
 * Touch-optimized detail view with:
 * - Sticky header with back button
 * - Swipeable tabs (Profile/Tasks/AI)
 * - Bottom action bar (Call, Email, AI)
 * - 44px minimum touch targets
 */
import { useState, useRef } from 'react'
import { Icon } from '../ui'
import { useAthleteProfile } from './useAthleteProfile'
import { MobileTasksPanel } from './MobileTasksPanel'
import { TasksPanel } from './TasksPanel'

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
    const contentRef = useRef(null)

    const profile = useAthleteProfile(athlete, onClose, onUpdate)
    const { data, setData, academics, loading, handleUpdate, handleAcademicUpdate, refreshData } = profile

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
        <div className="mobile-detail">
            {/* Sticky Header */}
            <header className="mobile-detail-header">
                <button className="mobile-back-btn" onClick={onClose} aria-label="Go back">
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
                <button className="mobile-more-btn" aria-label="More options">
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
                    />
                )}
                {activeTab === 'tasks' && (
                    <TasksPanel athlete={athlete} onUpdate={onUpdate} />
                )}
                {activeTab === 'ai' && (
                    <MobileAITab athlete={athlete} data={data} />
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
        </div>
    )
}

/**
 * Mobile Profile Tab - Touch-optimized form sections
 */
function MobileProfileTab({ data, academics, onUpdate, onAcademicUpdate }) {
    return (
        <div className="mobile-profile">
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
function MobileAITab({ athlete, data }) {
    return (
        <div className="mobile-ai">
            <div className="mobile-ai-card">
                <Icon name="Sparkles" size="lg" />
                <h3>AI Assistant</h3>
                <p>Generate personalized content for {data.first_name}</p>
                <div className="ai-actions-grid">
                    <button className="ai-action-btn">
                        <Icon name="Mail" size="sm" />
                        Coach Email
                    </button>
                    <button className="ai-action-btn">
                        <Icon name="FileText" size="sm" />
                        Bio
                    </button>
                    <button className="ai-action-btn">
                        <Icon name="Target" size="sm" />
                        Evaluate
                    </button>
                    <button className="ai-action-btn">
                        <Icon name="Trophy" size="sm" />
                        Strengths
                    </button>
                </div>
            </div>
        </div>
    )
}
