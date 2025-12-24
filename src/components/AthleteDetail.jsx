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
import { Button, IconButton, Card, CardSection, Icon } from './ui'

// Score input component with modern styling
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

// URL field with link and icon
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
                className="url-input-editing"
            />
        )
    }

    const getHostname = (url) => {
        try {
            return new URL(url).hostname
        } catch {
            return url
        }
    }

    return (
        <div className="url-field" onClick={() => setEditing(true)}>
            {value ? (
                <a href={value} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                    <Icon name="Link" size="sm" color="amber" />
                    <span>{getHostname(value)}</span>
                </a>
            ) : (
                <span className="url-placeholder">
                    <Icon name="Plus" size="sm" />
                    <span>Add link</span>
                </span>
            )}
        </div>
    )
}

// Quick Action Button with icon
function QuickActionButton({ action, onClick, loading, disabled }) {
    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={onClick}
            disabled={disabled || loading}
            leftIcon={loading ? 'Loader2' : 'Sparkles'}
            className={loading ? 'loading' : ''}
        >
            {action.label}
        </Button>
    )
}

// AI Result Modal with modern styling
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
                    <div className="ai-modal-title">
                        <Icon name="Sparkles" size="md" color="amber" />
                        <h3>{title}</h3>
                    </div>
                    <IconButton icon="X" label="Close" onClick={onClose} />
                </div>
                <div className="ai-modal-content">
                    <pre>{content}</pre>
                </div>
                <div className="ai-modal-actions">
                    <Button
                        variant={copied ? 'primary' : 'secondary'}
                        leftIcon={copied ? 'Check' : 'Copy'}
                        onClick={handleCopy}
                    >
                        {copied ? 'Copied!' : 'Copy to Clipboard'}
                    </Button>
                    <Button variant="ghost" onClick={onClose}>Close</Button>
                </div>
            </div>
        </div>
    )
}

// Section header component
function SectionHeader({ icon, children }) {
    return (
        <h3 className="section-header">
            <Icon name={icon} size="md" color="amber" />
            <span>{children}</span>
        </h3>
    )
}

export function AthleteDetail({ athlete, onClose, onUpdate }) {
    const [data, setData] = useState(athlete)
    const [academics, setAcademics] = useState(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('profile')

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
                await supabase
                    .from('athlete_academics')
                    .update({ [field]: value })
                    .eq('id', academics.id)
                setAcademics(prev => ({ ...prev, [field]: value }))
            } else {
                const { data: newAcademic } = await supabase
                    .from('athlete_academics')
                    .insert({ athlete_id: athlete.id, [field]: value })
                    .select()
                    .single()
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
                {/* Header */}
                <div className="detail-header">
                    <div className="detail-header-info">
                        <h2>{data.first_name} {data.last_name}</h2>
                        <span className="detail-id">
                            <Icon name="User" size="sm" />
                            {data.athlete_id}
                        </span>
                    </div>
                    <div className="header-actions">
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon="FileDown"
                            onClick={() => setShowExport(true)}
                        >
                            Export
                        </Button>
                        <IconButton
                            icon="X"
                            label="Close"
                            size="md"
                            onClick={onClose}
                        />
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="detail-tabs">
                    <button
                        className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
                        onClick={() => setActiveTab('profile')}
                    >
                        <Icon name="User" size="sm" />
                        <span>Profile</span>
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                        onClick={() => setActiveTab('history')}
                    >
                        <Icon name="History" size="sm" />
                        <span>History</span>
                    </button>
                </div>

                {/* Tab Content */}
                {activeTab === 'history' ? (
                    <ChangeHistory
                        athleteId={athlete.id}
                        onRestore={async () => {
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
                        <Card className="ai-quick-actions-card">
                            <div className="ai-quick-header">
                                <Icon name="Sparkles" size="md" color="amber" />
                                <span>AI Quick Actions</span>
                                {!hasApiKey() && (
                                    <span className="no-api-hint">
                                        <Icon name="AlertCircle" size="sm" />
                                        Add VITE_GEMINI_API_KEY
                                    </span>
                                )}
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
                        </Card>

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
                            {/* Pipeline Status */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="TrendingUp">Pipeline Status</SectionHeader>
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
                            </Card>

                            {/* Personal Info */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="User">Personal Information</SectionHeader>
                                <Field label="First Name" value={data.first_name} onSave={(v) => handleUpdate('first_name', v)} />
                                <Field label="Last Name" value={data.last_name} onSave={(v) => handleUpdate('last_name', v)} />
                                <Select label="Gender" field="gender" value={data.gender} />
                                <Field label="Date of Birth" value={data.date_of_birth} onSave={(v) => handleUpdate('date_of_birth', v)} />
                            </Card>

                            {/* Contact */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="Mail">Contact</SectionHeader>
                                <Field label="Email" value={data.email} onSave={(v) => handleUpdate('email', v)} />
                                <Field label="Phone" value={data.phone} onSave={(v) => handleUpdate('phone', v)} />
                            </Card>

                            {/* Location */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="MapPin">Location</SectionHeader>
                                <Field label="Citizenship" value={data.citizenship} onSave={(v) => handleUpdate('citizenship', v)} />
                                <Field label="Country" value={data.country_residence} onSave={(v) => handleUpdate('country_residence', v)} />
                                <Field label="City" value={data.address_city} onSave={(v) => handleUpdate('address_city', v)} />
                                <Field label="State" value={data.address_state} onSave={(v) => handleUpdate('address_state', v)} />
                                <Field label="Street" value={data.address_street} onSave={(v) => handleUpdate('address_street', v)} />
                            </Card>

                            {/* Sport & Position */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="Target">Sport & Position</SectionHeader>
                                <Select label="Sport" field="sport" value={data.sport} />
                                <Field label="Primary Position" value={data.position_primary} onSave={(v) => handleUpdate('position_primary', v)} />
                                <Field label="Secondary" value={data.position_secondary} onSave={(v) => handleUpdate('position_secondary', v)} />
                                <Field label="Tertiary" value={data.position_tertiary} onSave={(v) => handleUpdate('position_tertiary', v)} />
                                <Select label="Strong Foot" field="strong_foot" value={data.strong_foot} />
                            </Card>

                            {/* Physical */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="Activity">Physical</SectionHeader>
                                <Field label="Height (cm)" value={data.height_cm} onSave={(v) => handleUpdate('height_cm', v)} />
                                <Field label="Weight (kg)" value={data.weight_kg} onSave={(v) => handleUpdate('weight_kg', v)} />
                            </Card>

                            {/* Evaluation Scores */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="Star">Evaluation Scores</SectionHeader>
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
                            </Card>

                            {/* Division Predictions */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="Trophy">Division Predictions</SectionHeader>
                                <Select label="NCAA D1" field="pred_ncaa_d1" value={data.pred_ncaa_d1} />
                                <Select label="NCAA D2" field="pred_ncaa_d2" value={data.pred_ncaa_d2} />
                                <Select label="NCAA D3" field="pred_ncaa_d3" value={data.pred_ncaa_d3} />
                                <Select label="NAIA" field="pred_naia" value={data.pred_naia} />
                                <Select label="NJCAA" field="pred_njcaa" value={data.pred_njcaa} />
                            </Card>

                            {/* Academics */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="GraduationCap">Academics</SectionHeader>
                                {loading ? (
                                    <div className="loading">
                                        <Icon name="Loader2" size="lg" className="spinner" />
                                    </div>
                                ) : (
                                    <>
                                        <CardSection title="Test Scores">
                                            <Field label="SAT" value={academics?.sat_score} onSave={(v) => handleAcademicUpdate('sat_score', v)} />
                                            <Field label="TOEFL" value={academics?.toefl_score} onSave={(v) => handleAcademicUpdate('toefl_score', v)} />
                                            <Field label="Duolingo" value={academics?.duolingo_score} onSave={(v) => handleAcademicUpdate('duolingo_score', v)} />
                                            <Field label="IELTS" value={academics?.ielts_score} onSave={(v) => handleAcademicUpdate('ielts_score', v)} />
                                        </CardSection>
                                        <CardSection title="GPA">
                                            <Field label="GPA Overall" value={academics?.gpa_overall} onSave={(v) => handleAcademicUpdate('gpa_overall', v)} />
                                            <Field label="GPA (Home)" value={academics?.gpa_home_country} onSave={(v) => handleAcademicUpdate('gpa_home_country', v)} />
                                            <Field label="GPA (US)" value={academics?.gpa_us_equivalent} onSave={(v) => handleAcademicUpdate('gpa_us_equivalent', v)} />
                                        </CardSection>
                                        <CardSection title="Status">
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
                                        </CardSection>
                                    </>
                                )}
                            </Card>

                            {/* Media & Links */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="Video">Media & Links</SectionHeader>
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
                            </Card>

                            {/* Career Timeline */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="TrendingUp">Career Timeline</SectionHeader>
                                <CareerTimeline
                                    athlete={data}
                                    onEdit={(field) => {
                                        console.log('Edit field:', field)
                                    }}
                                />
                            </Card>

                            {/* Stats Import */}
                            <Card className="detail-card" hover>
                                <StatsImport
                                    athlete={data}
                                    onUpdate={(updated) => {
                                        setData(updated)
                                        if (onUpdate) onUpdate(updated)
                                    }}
                                />
                            </Card>

                            {/* Placement */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="Building">Placement</SectionHeader>
                                <Field label="University" value={data.university_committed} onSave={(v) => handleUpdate('university_committed', v)} />
                                <Select label="Division" field="university_division" value={data.university_division} />
                                <Select label="Year" field="commitment_year" value={data.commitment_year} />
                            </Card>

                            {/* Budget */}
                            <Card className="detail-card" hover>
                                <SectionHeader icon="DollarSign">Budget</SectionHeader>
                                <Field label="Min ($)" value={data.budget_min} onSave={(v) => handleUpdate('budget_min', v)} />
                                <Field label="Max ($)" value={data.budget_max} onSave={(v) => handleUpdate('budget_max', v)} />
                                <Field label="Notes" value={data.budget_notes} onSave={(v) => handleUpdate('budget_notes', v)} />
                            </Card>

                            {/* Record Timestamps */}
                            <Card className="detail-card">
                                <SectionHeader icon="Clock">Record</SectionHeader>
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
                            </Card>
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
