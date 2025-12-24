import { useState, useEffect } from 'react'
import { supabase, updateAthlete } from '../lib/supabase'
import { EditableCell } from './EditableCell'
import { StatusBadge } from './StatusBadge'
import { SelectField, FIELD_OPTIONS } from './SelectField'
import { CareerTimeline } from './CareerTimeline'
import { CoachExport } from './CoachExport'
import { AIEvaluation } from './AIEvaluation'
import { ChangeHistory } from './ChangeHistory'
import { StatsImport } from './StatsImport'
import { callGemini, createAthleteContext, AI_PROMPTS, hasApiKey } from '../lib/ai'


// Score input component
function ScoreInput({ value, onSave, label }) {
    const [localValue, setLocalValue] = useState(value || '')
    const [saving, setSaving] = useState(false)

    const handleBlur = async () => {
        if (localValue !== (value || '')) {
            setSaving(true)
            try {
                await onSave(localValue === '' ? null : parseFloat(localValue))
            } finally {
                setSaving(false)
            }
        }
    }

    return (
        <div className="score-input">
            <input
                type="number"
                min="0"
                max="10"
                step="0.5"
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                onBlur={handleBlur}
                disabled={saving}
                placeholder="—"
            />
            <span className="score-label">/10</span>
        </div>
    )
}

// URL field with link
function UrlField({ value, onSave, placeholder }) {
    const [editing, setEditing] = useState(false)
    const [localValue, setLocalValue] = useState(value || '')

    const handleSave = async () => {
        if (localValue !== (value || '')) {
            await onSave(localValue || null)
        }
        setEditing(false)
    }

    if (editing) {
        return (
            <input
                type="url"
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                onBlur={handleSave}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                placeholder={placeholder}
                autoFocus
                style={{ flex: 1 }}
            />
        )
    }

    // Helper to safely extract hostname from URL
    const getHostname = (url) => {
        try {
            return new URL(url).hostname
        } catch {
            return url // Return raw value if URL is invalid
        }
    }

    return (
        <div className="url-field" onClick={() => setEditing(true)}>
            {value ? (
                <a href={value} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                    🔗 {getHostname(value)}
                </a>
            ) : (
                <span style={{ color: 'var(--text-muted)', cursor: 'pointer' }}>—</span>
            )}
        </div>
    )
}

// Quick Action Button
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
function AIResultModal({ title, content, onClose }) {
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
    const [activeTab, setActiveTab] = useState('profile') // 'profile' or 'history'

    // AI state
    const [aiLoading, setAiLoading] = useState(null)
    const [aiResult, setAiResult] = useState(null)
    const [showExport, setShowExport] = useState(false)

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
            // Use the enhanced updateAthlete that logs changes
            const updated = await updateAthlete(athlete.id, { [field]: value })
            setData(updated)
            if (onUpdate) onUpdate(updated)
        } catch (err) {
            console.error('Update failed:', err)
        }
    }

    const handleAcademicUpdate = async (field, value) => {
        try {
            if (academics) {
                // Update existing record
                await supabase
                    .from('athlete_academics')
                    .update({ [field]: value })
                    .eq('id', academics.id)
                // Update local state for existing record
                setAcademics(prev => ({ ...prev, [field]: value }))
            } else {
                // Insert new record
                const { data: newAcademic } = await supabase
                    .from('athlete_academics')
                    .insert({ athlete_id: athlete.id, [field]: value })
                    .select()
                    .single()
                // Set state to the newly created record (includes all fields)
                setAcademics(newAcademic)
            }
        } catch (err) {
            console.error('Academic update failed:', err)
        }
    }

    const handleQuickAction = async (actionKey) => {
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
        } finally {
            setAiLoading(null)
        }
    }

    // Field row helper
    const Field = ({ label, value, onSave }) => (
        <div className="detail-row">
            <label>{label}</label>
            <EditableCell value={value} onSave={onSave} />
        </div>
    )

    // Select row helper
    const Select = ({ label, field, value }) => (
        <div className="detail-row">
            <label>{label}</label>
            <SelectField
                value={value}
                options={FIELD_OPTIONS[field] || []}
                onSave={(v) => handleUpdate(field, v)}
            />
        </div>
    )

    return (
        <div className="detail-overlay" onClick={onClose}>
            <div className="detail-panel" onClick={e => e.stopPropagation()}>
                <div className="detail-header">
                    <div>
                        <h2>{data.first_name} {data.last_name}</h2>
                        <span className="detail-id">{data.athlete_id}</span>
                    </div>
                    <div className="header-actions">
                        <button
                            className="export-btn"
                            onClick={() => setShowExport(true)}
                            title="Export for Coach"
                        >
                            📤 Export
                        </button>
                        <button className="close-btn" onClick={onClose}>×</button>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="detail-tabs">
                    <button
                        className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
                        onClick={() => setActiveTab('profile')}
                    >
                        📋 Profile
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                        onClick={() => setActiveTab('history')}
                    >
                        🕐 History
                    </button>
                </div>

                {/* Tab Content */}
                {activeTab === 'history' ? (
                    <ChangeHistory
                        athleteId={athlete.id}
                        onRestore={async () => {
                            // Refresh data after restore
                            const { data: refreshed } = await supabase
                                .from('athletes')
                                .select('*')
                                .eq('id', athlete.id)
                                .single()
                            setData(refreshed)
                            if (onUpdate) onUpdate(refreshed)
                        }}
                    />
                ) : (
                    <>
                        {/* AI Quick Actions */}
                        <div className="ai-quick-actions">
                            <div className="ai-quick-header">
                                <span>🤖 AI Quick Actions</span>
                                {!hasApiKey() && <span className="no-api-hint">Add VITE_GEMINI_API_KEY</span>}
                            </div>
                            <div className="ai-quick-buttons">
                                {Object.entries(AI_PROMPTS)
                                    .filter(([key, action]) => !action.isEval)
                                    .map(([key, action]) => (
                                        <QuickActionButton
                                            key={key}
                                            action={action}
                                            onClick={() => handleQuickAction(key)}
                                            loading={aiLoading === key}
                                            disabled={!hasApiKey() || aiLoading}
                                        />
                                    ))}
                            </div>
                        </div>

                        {/* AI Evaluation Section */}
                        <AIEvaluation
                            athlete={data}
                            academics={academics}
                            onUpdate={(updated) => {
                                setData(updated)
                                if (onUpdate) onUpdate(updated)
                            }}
                        />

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
                                <Select label="Launch Stage" field="launch_stage" value={data.launch_stage} />
                                <Select label="Transfer Status" field="transfer_status" value={data.transfer_status} />
                                <Field label="Season" value={data.placement_season} onSave={(v) => handleUpdate('placement_season', v)} />
                                <Field label="Academic Year" value={data.academic_year} onSave={(v) => handleUpdate('academic_year', v)} />
                            </div>

                            {/* ==================== PERSONAL INFO ==================== */}
                            <div className="detail-section">
                                <h3>👤 Personal Information</h3>
                                <Field label="First Name" value={data.first_name} onSave={(v) => handleUpdate('first_name', v)} />
                                <Field label="Last Name" value={data.last_name} onSave={(v) => handleUpdate('last_name', v)} />
                                <Select label="Gender" field="gender" value={data.gender} />
                                <Field label="Date of Birth" value={data.date_of_birth} onSave={(v) => handleUpdate('date_of_birth', v)} />
                            </div>

                            {/* ==================== CONTACT ==================== */}
                            <div className="detail-section">
                                <h3>📧 Contact</h3>
                                <Field label="Email" value={data.email} onSave={(v) => handleUpdate('email', v)} />
                                <Field label="Phone" value={data.phone} onSave={(v) => handleUpdate('phone', v)} />
                            </div>

                            {/* ==================== LOCATION ==================== */}
                            <div className="detail-section">
                                <h3>📍 Location</h3>
                                <Field label="Citizenship" value={data.citizenship} onSave={(v) => handleUpdate('citizenship', v)} />
                                <Field label="Country" value={data.country_residence} onSave={(v) => handleUpdate('country_residence', v)} />
                                <Field label="City" value={data.address_city} onSave={(v) => handleUpdate('address_city', v)} />
                                <Field label="State" value={data.address_state} onSave={(v) => handleUpdate('address_state', v)} />
                                <Field label="Street" value={data.address_street} onSave={(v) => handleUpdate('address_street', v)} />
                            </div>

                            {/* ==================== SPORT & POSITION ==================== */}
                            <div className="detail-section">
                                <h3>⚽ Sport & Position</h3>
                                <Select label="Sport" field="sport" value={data.sport} />
                                <Field label="Primary Position" value={data.position_primary} onSave={(v) => handleUpdate('position_primary', v)} />
                                <Field label="Secondary" value={data.position_secondary} onSave={(v) => handleUpdate('position_secondary', v)} />
                                <Field label="Tertiary" value={data.position_tertiary} onSave={(v) => handleUpdate('position_tertiary', v)} />
                                <Select label="Strong Foot" field="strong_foot" value={data.strong_foot} />
                            </div>

                            {/* ==================== PHYSICAL ==================== */}
                            <div className="detail-section">
                                <h3>📏 Physical</h3>
                                <Field label="Height (cm)" value={data.height_cm} onSave={(v) => handleUpdate('height_cm', v)} />
                                <Field label="Weight (kg)" value={data.weight_kg} onSave={(v) => handleUpdate('weight_kg', v)} />
                            </div>

                            {/* ==================== EVALUATION SCORES ==================== */}
                            <div className="detail-section">
                                <h3>⭐ Evaluation Scores</h3>
                                <div className="detail-row">
                                    <label>Athletic</label>
                                    <ScoreInput value={data.athletic_score} onSave={(v) => handleUpdate('athletic_score', v)} />
                                </div>
                                <div className="detail-row">
                                    <label>Academic</label>
                                    <ScoreInput value={data.academic_score} onSave={(v) => handleUpdate('academic_score', v)} />
                                </div>
                                <div className="detail-row">
                                    <label>Physical</label>
                                    <ScoreInput value={data.physical_score} onSave={(v) => handleUpdate('physical_score', v)} />
                                </div>
                                <div className="detail-row">
                                    <label>Responsive</label>
                                    <ScoreInput value={data.responsive_score} onSave={(v) => handleUpdate('responsive_score', v)} />
                                </div>
                                <Field label="Eval Notes" value={data.eval_notes} onSave={(v) => handleUpdate('eval_notes', v)} />
                            </div>

                            {/* ==================== DIVISION PREDICTIONS ==================== */}
                            <div className="detail-section">
                                <h3>🎯 Division Predictions</h3>
                                <Select label="NCAA D1" field="pred_ncaa_d1" value={data.pred_ncaa_d1} />
                                <Select label="NCAA D2" field="pred_ncaa_d2" value={data.pred_ncaa_d2} />
                                <Select label="NCAA D3" field="pred_ncaa_d3" value={data.pred_ncaa_d3} />
                                <Select label="NAIA" field="pred_naia" value={data.pred_naia} />
                                <Select label="NJCAA" field="pred_njcaa" value={data.pred_njcaa} />
                            </div>

                            {/* ==================== ACADEMICS ==================== */}
                            <div className="detail-section">
                                <h3>🎓 Academics</h3>
                                {loading ? (
                                    <div className="loading"><div className="spinner"></div></div>
                                ) : (
                                    <>
                                        <div className="detail-subsection">
                                            <h4>Test Scores</h4>
                                            <Field label="SAT" value={academics?.sat_score} onSave={(v) => handleAcademicUpdate('sat_score', v)} />
                                            <Field label="TOEFL" value={academics?.toefl_score} onSave={(v) => handleAcademicUpdate('toefl_score', v)} />
                                            <Field label="Duolingo" value={academics?.duolingo_score} onSave={(v) => handleAcademicUpdate('duolingo_score', v)} />
                                            <Field label="IELTS" value={academics?.ielts_score} onSave={(v) => handleAcademicUpdate('ielts_score', v)} />
                                        </div>
                                        <div className="detail-subsection">
                                            <h4>GPA</h4>
                                            <Field label="GPA Overall" value={academics?.gpa_overall} onSave={(v) => handleAcademicUpdate('gpa_overall', v)} />
                                            <Field label="GPA (Home)" value={academics?.gpa_home_country} onSave={(v) => handleAcademicUpdate('gpa_home_country', v)} />
                                            <Field label="GPA (US)" value={academics?.gpa_us_equivalent} onSave={(v) => handleAcademicUpdate('gpa_us_equivalent', v)} />
                                        </div>
                                        <div className="detail-subsection">
                                            <h4>Status</h4>
                                            <Field label="Major" value={academics?.intended_major} onSave={(v) => handleAcademicUpdate('intended_major', v)} />
                                            <Field label="HS Grad" value={academics?.high_school_grad_date} onSave={(v) => handleAcademicUpdate('high_school_grad_date', v)} />
                                            <div className="detail-row">
                                                <label>Transcripts</label>
                                                <SelectField
                                                    value={academics?.transcripts_status}
                                                    options={FIELD_OPTIONS.transcripts_status}
                                                    onSave={(v) => handleAcademicUpdate('transcripts_status', v)}
                                                />
                                            </div>
                                            <div className="detail-row">
                                                <label>Eligibility</label>
                                                <SelectField
                                                    value={academics?.eligibility_status}
                                                    options={FIELD_OPTIONS.eligibility_status}
                                                    onSave={(v) => handleAcademicUpdate('eligibility_status', v)}
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* ==================== MEDIA & LINKS ==================== */}
                            <div className="detail-section">
                                <h3>🎥 Media & Links</h3>
                                <div className="detail-row">
                                    <label>Highlight Video</label>
                                    <UrlField value={data.highlight_video_url} onSave={(v) => handleUpdate('highlight_video_url', v)} placeholder="YouTube/Vimeo URL" />
                                </div>
                                <div className="detail-row">
                                    <label>Profile URL</label>
                                    <UrlField value={data.profile_url} onSave={(v) => handleUpdate('profile_url', v)} placeholder="AUSA profile URL" />
                                </div>
                                <div className="detail-row">
                                    <label>Transfermarkt</label>
                                    <UrlField value={data.transfermarkt_url} onSave={(v) => handleUpdate('transfermarkt_url', v)} placeholder="Transfermarkt URL" />
                                </div>
                                <div className="detail-row">
                                    <label>Stats URL</label>
                                    <UrlField value={data.stats_url} onSave={(v) => handleUpdate('stats_url', v)} placeholder="Stats page URL" />
                                </div>
                                <div className="detail-row">
                                    <label>Instagram</label>
                                    <UrlField value={data.instagram_url} onSave={(v) => handleUpdate('instagram_url', v)} placeholder="Instagram URL" />
                                </div>
                            </div>

                            {/* ==================== CAREER TIMELINE ==================== */}
                            <div className="detail-section">
                                <h3>📈 Career Timeline</h3>
                                <CareerTimeline
                                    athlete={data}
                                    onEdit={(field) => {
                                        // Focus on the field in the grid - for now just log
                                        console.log('Edit field:', field)
                                    }}
                                />
                            </div>

                            {/* ==================== STATS IMPORT ==================== */}
                            <div className="detail-section">
                                <StatsImport
                                    athlete={data}
                                    onUpdate={(updated) => {
                                        setData(updated)
                                        if (onUpdate) onUpdate(updated)
                                    }}
                                />
                            </div>

                            {/* ==================== PLACEMENT ==================== */}
                            <div className="detail-section">
                                <h3>🏫 Placement</h3>
                                <Field label="University" value={data.university_committed} onSave={(v) => handleUpdate('university_committed', v)} />
                                <Select label="Division" field="university_division" value={data.university_division} />
                                <Select label="Year" field="commitment_year" value={data.commitment_year} />
                            </div>

                            {/* ==================== BUDGET ==================== */}
                            <div className="detail-section">
                                <h3>💰 Budget</h3>
                                <Field label="Min ($)" value={data.budget_min} onSave={(v) => handleUpdate('budget_min', v)} />
                                <Field label="Max ($)" value={data.budget_max} onSave={(v) => handleUpdate('budget_max', v)} />
                                <Field label="Notes" value={data.budget_notes} onSave={(v) => handleUpdate('budget_notes', v)} />
                            </div>

                            {/* ==================== TIMESTAMPS ==================== */}
                            <div className="detail-section">
                                <h3>🕐 Record</h3>
                                <div className="detail-row readonly">
                                    <label>Created</label>
                                    <span className="readonly-value">
                                        {data.created_at ? new Date(data.created_at).toLocaleDateString() : '—'}
                                    </span>
                                </div>
                                <div className="detail-row readonly">
                                    <label>Updated</label>
                                    <span className="readonly-value">
                                        {data.updated_at ? new Date(data.updated_at).toLocaleDateString() : '—'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* AI Result Modal */}
                {aiResult && (
                    <AIResultModal
                        title={aiResult.title}
                        content={aiResult.content}
                        onClose={() => setAiResult(null)}
                    />
                )}

                {/* Coach Export Modal */}
                {showExport && (
                    <CoachExport
                        athlete={data}
                        onClose={() => setShowExport(false)}
                    />
                )}
            </div>
        </div>
    )
}
