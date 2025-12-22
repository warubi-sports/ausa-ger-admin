import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { EditableCell } from './EditableCell'
import { StatusBadge } from './StatusBadge'
import { callGemini, createAthleteContext, AI_PROMPTS, hasApiKey } from '../lib/ai'

// Define which fields count toward profile completeness
const COMPLETENESS_FIELDS = {
    athlete: [
        'first_name', 'last_name', 'email', 'phone', 'date_of_birth',
        'sport', 'position_primary', 'height_cm', 'citizenship',
        'process_status', 'academic_year', 'placement_season'
    ],
    academic: [
        'sat_score', 'toefl_score', 'gpa_overall', 'intended_major'
    ]
}

function calculateCompleteness(data, academics) {
    const athleteFields = COMPLETENESS_FIELDS.athlete
    const academicFields = COMPLETENESS_FIELDS.academic
    const totalFields = athleteFields.length + academicFields.length

    let filledCount = 0

    athleteFields.forEach(field => {
        if (data[field] && data[field] !== '') filledCount++
    })

    academicFields.forEach(field => {
        if (academics && academics[field] && academics[field] !== '') filledCount++
    })

    return Math.round((filledCount / totalFields) * 100)
}

function getCompletenessColor(percent) {
    if (percent >= 80) return 'var(--accent-success)'
    if (percent >= 50) return 'var(--accent-warning)'
    return 'var(--accent-danger)'
}

// Reusable field row component
function FieldRow({ label, value, onSave }) {
    return (
        <div className="detail-row">
            <label>{label}</label>
            <EditableCell value={value} onSave={onSave} />
        </div>
    )
}

// AI Quick Action Button
function QuickActionButton({ action, onClick, loading, disabled }) {
    return (
        <button
            className={`quick-action-btn ${loading ? 'loading' : ''}`}
            onClick={onClick}
            disabled={disabled || loading}
        >
            {loading ? '⏳' : action.label}
        </button>
    )
}

// AI Result Modal
function AIResultModal({ title, content, onClose, onCopy }) {
    const [copied, setCopied] = useState(false)

    const handleCopy = async () => {
        await navigator.clipboard.writeText(content)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div className="ai-modal-overlay" onClick={onClose}>
            <div className="ai-modal" onClick={e => e.stopPropagation()}>
                <div className="ai-modal-header">
                    <h3>{title}</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                <div className="ai-modal-content">
                    <pre>{content}</pre>
                </div>
                <div className="ai-modal-actions">
                    <button className="btn-copy" onClick={handleCopy}>
                        {copied ? '✅ Copied!' : '📋 Copy to Clipboard'}
                    </button>
                    <button className="btn-close" onClick={onClose}>Close</button>
                </div>
            </div>
        </div>
    )
}

export function AthleteDetail({ athlete, onClose, onUpdate }) {
    const [data, setData] = useState(athlete)
    const [academics, setAcademics] = useState(null)
    const [loading, setLoading] = useState(true)

    // AI state
    const [aiLoading, setAiLoading] = useState(null) // which action is loading
    const [aiResult, setAiResult] = useState(null) // { title, content }
    const [aiError, setAiError] = useState(null)

    const completeness = calculateCompleteness(data, academics)
    const completenessColor = getCompletenessColor(completeness)

    useEffect(() => {
        loadFullData()
    }, [athlete.id])

    const loadFullData = async () => {
        setLoading(true)
        try {
            const { data: academicData } = await supabase
                .from('athlete_academics')
                .select('*')
                .eq('athlete_id', athlete.id)
                .single()
            setAcademics(academicData)
        } catch (err) {
            console.log('No academic data found')
        }
        setLoading(false)
    }

    const handleUpdate = async (field, value) => {
        try {
            const { error } = await supabase
                .from('athletes')
                .update({ [field]: value, updated_at: new Date().toISOString() })
                .eq('id', athlete.id)

            if (error) throw error

            setData(prev => ({ ...prev, [field]: value }))
            if (onUpdate) onUpdate({ ...data, [field]: value })
        } catch (err) {
            console.error('Update failed:', err)
            throw err
        }
    }

    const handleAcademicUpdate = async (field, value) => {
        try {
            if (academics) {
                await supabase
                    .from('athlete_academics')
                    .update({ [field]: value })
                    .eq('id', academics.id)
            } else {
                const { data: newAcademic } = await supabase
                    .from('athlete_academics')
                    .insert({ athlete_id: athlete.id, [field]: value })
                    .select()
                    .single()
                setAcademics(newAcademic)
            }
            setAcademics(prev => ({ ...prev, [field]: value }))
        } catch (err) {
            console.error('Academic update failed:', err)
        }
    }

    // AI Quick Action handler
    const handleQuickAction = async (actionKey) => {
        const action = AI_PROMPTS[actionKey]
        if (!action) return

        setAiLoading(actionKey)
        setAiError(null)

        try {
            const context = createAthleteContext(data, academics)
            const result = await callGemini(action.prompt, context, {
                temperature: action.temperature
            })
            setAiResult({
                title: action.label,
                content: result
            })
        } catch (err) {
            console.error('AI error:', err)
            setAiError('Failed to generate content. Check your API key.')
        } finally {
            setAiLoading(null)
        }
    }

    return (
        <div className="detail-overlay" onClick={onClose}>
            <div className="detail-panel" onClick={e => e.stopPropagation()}>
                <div className="detail-header">
                    <div>
                        <h2>{data.first_name} {data.last_name}</h2>
                        <span className="detail-id">{data.athlete_id}</span>
                    </div>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                {/* Profile Completeness Bar */}
                <div className="completeness-bar">
                    <div className="completeness-info">
                        <span>Profile Completeness</span>
                        <span style={{ color: completenessColor, fontWeight: 600 }}>
                            {completeness}%
                        </span>
                    </div>
                    <div className="completeness-track">
                        <div
                            className="completeness-fill"
                            style={{
                                width: `${completeness}%`,
                                background: completenessColor
                            }}
                        />
                    </div>
                    {completeness < 100 && (
                        <span className="completeness-hint">
                            Click "—" fields to add missing data
                        </span>
                    )}
                </div>

                {/* AI Quick Actions */}
                <div className="ai-quick-actions">
                    <div className="ai-quick-header">
                        <span>🤖 AI Quick Actions</span>
                        {!hasApiKey() && (
                            <span className="no-api-hint">Add VITE_GEMINI_API_KEY to .env</span>
                        )}
                    </div>
                    <div className="ai-quick-buttons">
                        {Object.entries(AI_PROMPTS).map(([key, action]) => (
                            <QuickActionButton
                                key={key}
                                action={action}
                                onClick={() => handleQuickAction(key)}
                                loading={aiLoading === key}
                                disabled={!hasApiKey() || aiLoading}
                            />
                        ))}
                    </div>
                    {aiError && <div className="ai-error">{aiError}</div>}
                </div>

                <div className="detail-content">
                    {/* ==================== PIPELINE STATUS ==================== */}
                    <div className="detail-section">
                        <h3>📊 Pipeline Status</h3>
                        <div className="detail-row">
                            <label>Status</label>
                            <StatusBadge
                                status={data.process_status}
                                onChange={(v) => handleUpdate('process_status', v)}
                            />
                        </div>
                        <FieldRow label="Launch Stage" value={data.launch_stage} onSave={(v) => handleUpdate('launch_stage', v)} />
                        <FieldRow label="Transfer Status" value={data.transfer_status} onSave={(v) => handleUpdate('transfer_status', v)} />
                        <FieldRow label="Season" value={data.placement_season} onSave={(v) => handleUpdate('placement_season', v)} />
                        <FieldRow label="Academic Year" value={data.academic_year} onSave={(v) => handleUpdate('academic_year', v)} />
                    </div>

                    {/* ==================== PERSONAL INFO ==================== */}
                    <div className="detail-section">
                        <h3>👤 Personal Information</h3>
                        <div className="detail-grid">
                            <FieldRow label="First Name" value={data.first_name} onSave={(v) => handleUpdate('first_name', v)} />
                            <FieldRow label="Last Name" value={data.last_name} onSave={(v) => handleUpdate('last_name', v)} />
                            <div className="detail-row">
                                <label>Gender</label>
                                <span style={{ color: data.gender === 'Female' ? 'var(--accent-purple)' : 'var(--accent-primary)' }}>
                                    {data.gender === 'Female' ? '♀' : '♂'} {data.gender || '—'}
                                </span>
                            </div>
                            <FieldRow label="Date of Birth" value={data.date_of_birth} onSave={(v) => handleUpdate('date_of_birth', v)} />
                        </div>
                    </div>

                    {/* ==================== CONTACT ==================== */}
                    <div className="detail-section">
                        <h3>📧 Contact Information</h3>
                        <FieldRow label="Email" value={data.email} onSave={(v) => handleUpdate('email', v)} />
                        <FieldRow label="Phone" value={data.phone} onSave={(v) => handleUpdate('phone', v)} />
                    </div>

                    {/* ==================== LOCATION ==================== */}
                    <div className="detail-section">
                        <h3>📍 Location</h3>
                        <FieldRow label="Citizenship" value={data.citizenship} onSave={(v) => handleUpdate('citizenship', v)} />
                        <FieldRow label="Country of Residence" value={data.country_residence} onSave={(v) => handleUpdate('country_residence', v)} />
                        <FieldRow label="Street Address" value={data.address_street} onSave={(v) => handleUpdate('address_street', v)} />
                        <FieldRow label="City" value={data.address_city} onSave={(v) => handleUpdate('address_city', v)} />
                        <FieldRow label="State/Province" value={data.address_state} onSave={(v) => handleUpdate('address_state', v)} />
                    </div>

                    {/* ==================== SPORT & POSITION ==================== */}
                    <div className="detail-section">
                        <h3>⚽ Sport & Position</h3>
                        <FieldRow label="Sport" value={data.sport} onSave={(v) => handleUpdate('sport', v)} />
                        <FieldRow label="Primary Position" value={data.position_primary} onSave={(v) => handleUpdate('position_primary', v)} />
                        <FieldRow label="Secondary Position" value={data.position_secondary} onSave={(v) => handleUpdate('position_secondary', v)} />
                        <FieldRow label="Tertiary Position" value={data.position_tertiary} onSave={(v) => handleUpdate('position_tertiary', v)} />
                        <FieldRow label="Strong Foot" value={data.strong_foot} onSave={(v) => handleUpdate('strong_foot', v)} />
                    </div>

                    {/* ==================== PHYSICAL ==================== */}
                    <div className="detail-section">
                        <h3>📏 Physical Attributes</h3>
                        <div className="detail-grid">
                            <FieldRow label="Height (cm)" value={data.height_cm} onSave={(v) => handleUpdate('height_cm', v)} />
                            <FieldRow label="Weight (kg)" value={data.weight_kg} onSave={(v) => handleUpdate('weight_kg', v)} />
                        </div>
                    </div>

                    {/* ==================== ACADEMICS ==================== */}
                    <div className="detail-section">
                        <h3>🎓 Academics & Test Scores</h3>
                        {loading ? (
                            <div className="loading"><div className="spinner"></div></div>
                        ) : (
                            <>
                                <div className="detail-subsection">
                                    <h4>Test Scores</h4>
                                    <div className="detail-grid">
                                        <FieldRow label="SAT Score" value={academics?.sat_score} onSave={(v) => handleAcademicUpdate('sat_score', v)} />
                                        <FieldRow label="TOEFL Score" value={academics?.toefl_score} onSave={(v) => handleAcademicUpdate('toefl_score', v)} />
                                        <FieldRow label="Duolingo Score" value={academics?.duolingo_score} onSave={(v) => handleAcademicUpdate('duolingo_score', v)} />
                                        <FieldRow label="IELTS Score" value={academics?.ielts_score} onSave={(v) => handleAcademicUpdate('ielts_score', v)} />
                                    </div>
                                </div>
                                <div className="detail-subsection">
                                    <h4>GPA & Grades</h4>
                                    <div className="detail-grid">
                                        <FieldRow label="GPA Overall" value={academics?.gpa_overall} onSave={(v) => handleAcademicUpdate('gpa_overall', v)} />
                                        <FieldRow label="GPA (Home Country)" value={academics?.gpa_home_country} onSave={(v) => handleAcademicUpdate('gpa_home_country', v)} />
                                        <FieldRow label="GPA (US Equivalent)" value={academics?.gpa_us_equivalent} onSave={(v) => handleAcademicUpdate('gpa_us_equivalent', v)} />
                                    </div>
                                </div>
                                <div className="detail-subsection">
                                    <h4>Academic Info</h4>
                                    <FieldRow label="Intended Major" value={academics?.intended_major} onSave={(v) => handleAcademicUpdate('intended_major', v)} />
                                    <FieldRow label="HS Graduation Date" value={academics?.high_school_grad_date} onSave={(v) => handleAcademicUpdate('high_school_grad_date', v)} />
                                    <FieldRow label="Transcripts Status" value={academics?.transcripts_status} onSave={(v) => handleAcademicUpdate('transcripts_status', v)} />
                                    <FieldRow label="Eligibility Status" value={academics?.eligibility_status} onSave={(v) => handleAcademicUpdate('eligibility_status', v)} />
                                </div>
                            </>
                        )}
                    </div>

                    {/* ==================== BUDGET ==================== */}
                    <div className="detail-section">
                        <h3>💰 Budget & Financial</h3>
                        <FieldRow label="Budget" value={data.budget} onSave={(v) => handleUpdate('budget', v)} />
                        <FieldRow label="Budget Notes" value={data.budget_notes} onSave={(v) => handleUpdate('budget_notes', v)} />
                    </div>

                    {/* ==================== TIMESTAMPS ==================== */}
                    <div className="detail-section">
                        <h3>🕐 Record Info</h3>
                        <div className="detail-row readonly">
                            <label>Created</label>
                            <span className="readonly-value">
                                {data.created_at ? new Date(data.created_at).toLocaleDateString() : '—'}
                            </span>
                        </div>
                        <div className="detail-row readonly">
                            <label>Last Updated</label>
                            <span className="readonly-value">
                                {data.updated_at ? new Date(data.updated_at).toLocaleDateString() : '—'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* AI Result Modal */}
            {aiResult && (
                <AIResultModal
                    title={aiResult.title}
                    content={aiResult.content}
                    onClose={() => setAiResult(null)}
                />
            )}
        </div>
    )
}
