import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { EditableCell } from './EditableCell'
import { StatusBadge } from './StatusBadge'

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

export function AthleteDetail({ athlete, onClose, onUpdate }) {
    const [data, setData] = useState(athlete)
    const [academics, setAcademics] = useState(null)
    const [loading, setLoading] = useState(true)

    const completeness = calculateCompleteness(data, academics)
    const completenessColor = getCompletenessColor(completeness)

    useEffect(() => {
        loadFullData()
    }, [athlete.id])

    const loadFullData = async () => {
        setLoading(true)
        try {
            // Load academics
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
                            Fill in the "—" fields below to complete the profile
                        </span>
                    )}
                </div>

                <div className="detail-content">
                    {/* Status Section */}
                    <div className="detail-section">
                        <h3>Pipeline Status</h3>
                        <div className="detail-row">
                            <label>Status</label>
                            <StatusBadge
                                status={data.process_status}
                                onChange={(v) => handleUpdate('process_status', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Launch Stage</label>
                            <EditableCell
                                value={data.launch_stage}
                                onSave={(v) => handleUpdate('launch_stage', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Season</label>
                            <EditableCell
                                value={data.placement_season}
                                onSave={(v) => handleUpdate('placement_season', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Academic Year</label>
                            <EditableCell
                                value={data.academic_year}
                                onSave={(v) => handleUpdate('academic_year', v)}
                            />
                        </div>
                    </div>

                    {/* Sport Info */}
                    <div className="detail-section">
                        <h3>Sport & Position</h3>
                        <div className="detail-row">
                            <label>Sport</label>
                            <EditableCell
                                value={data.sport}
                                onSave={(v) => handleUpdate('sport', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Primary Position</label>
                            <EditableCell
                                value={data.position_primary}
                                onSave={(v) => handleUpdate('position_primary', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Secondary Position</label>
                            <EditableCell
                                value={data.position_secondary}
                                onSave={(v) => handleUpdate('position_secondary', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Strong Foot</label>
                            <EditableCell
                                value={data.strong_foot}
                                onSave={(v) => handleUpdate('strong_foot', v)}
                            />
                        </div>
                    </div>

                    {/* Physical */}
                    <div className="detail-section">
                        <h3>Physical</h3>
                        <div className="detail-grid">
                            <div className="detail-row">
                                <label>Height (cm)</label>
                                <EditableCell
                                    value={data.height_cm}
                                    onSave={(v) => handleUpdate('height_cm', v)}
                                />
                            </div>
                            <div className="detail-row">
                                <label>Weight (kg)</label>
                                <EditableCell
                                    value={data.weight_kg}
                                    onSave={(v) => handleUpdate('weight_kg', v)}
                                />
                            </div>
                            <div className="detail-row">
                                <label>Gender</label>
                                <span style={{ color: data.gender === 'Female' ? 'var(--accent-purple)' : 'var(--accent-primary)' }}>
                                    {data.gender === 'Female' ? '♀' : '♂'} {data.gender}
                                </span>
                            </div>
                            <div className="detail-row">
                                <label>DOB</label>
                                <EditableCell
                                    value={data.date_of_birth}
                                    onSave={(v) => handleUpdate('date_of_birth', v)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Contact */}
                    <div className="detail-section">
                        <h3>Contact</h3>
                        <div className="detail-row">
                            <label>Email</label>
                            <EditableCell
                                value={data.email}
                                onSave={(v) => handleUpdate('email', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Phone</label>
                            <EditableCell
                                value={data.phone}
                                onSave={(v) => handleUpdate('phone', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Country</label>
                            <EditableCell
                                value={data.citizenship}
                                onSave={(v) => handleUpdate('citizenship', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>City</label>
                            <EditableCell
                                value={data.address_city}
                                onSave={(v) => handleUpdate('address_city', v)}
                            />
                        </div>
                    </div>

                    {/* Academics */}
                    <div className="detail-section">
                        <h3>Academics</h3>
                        {loading ? (
                            <div className="loading"><div className="spinner"></div></div>
                        ) : (
                            <div className="detail-grid">
                                <div className="detail-row">
                                    <label>SAT Score</label>
                                    <EditableCell
                                        value={academics?.sat_score}
                                        onSave={(v) => handleAcademicUpdate('sat_score', v)}
                                    />
                                </div>
                                <div className="detail-row">
                                    <label>TOEFL</label>
                                    <EditableCell
                                        value={academics?.toefl_score}
                                        onSave={(v) => handleAcademicUpdate('toefl_score', v)}
                                    />
                                </div>
                                <div className="detail-row">
                                    <label>Duolingo</label>
                                    <EditableCell
                                        value={academics?.duolingo_score}
                                        onSave={(v) => handleAcademicUpdate('duolingo_score', v)}
                                    />
                                </div>
                                <div className="detail-row">
                                    <label>GPA</label>
                                    <EditableCell
                                        value={academics?.gpa_overall}
                                        onSave={(v) => handleAcademicUpdate('gpa_overall', v)}
                                    />
                                </div>
                                <div className="detail-row">
                                    <label>Major</label>
                                    <EditableCell
                                        value={academics?.intended_major}
                                        onSave={(v) => handleAcademicUpdate('intended_major', v)}
                                    />
                                </div>
                                <div className="detail-row">
                                    <label>Eligibility</label>
                                    <EditableCell
                                        value={academics?.eligibility_status}
                                        onSave={(v) => handleAcademicUpdate('eligibility_status', v)}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
