import { useState, useEffect } from 'react'
import { getAthletes, updateAthlete } from '../lib/supabase'
import { EditableCell } from './EditableCell'
import { StatusBadge } from './StatusBadge'

// Visual badges showing what data exists
function DataBadges({ athlete }) {
    const badges = []

    // Core data badges
    if (athlete.email) badges.push({ icon: '📧', title: 'Has email', type: 'contact' })
    if (athlete.phone) badges.push({ icon: '📱', title: 'Has phone', type: 'contact' })
    if (athlete.height_cm) badges.push({ icon: '📏', title: 'Has height', type: 'physical' })

    // Video/media badge - check for highlight_video or any video URL field
    if (athlete.highlight_video || athlete.video_url || athlete.media_url) {
        badges.push({ icon: '🎥', title: 'Has highlight video', type: 'media' })
    }

    // SAT score badge - check athlete or related academic data
    if (athlete.sat_score || athlete.sat_total) {
        badges.push({ icon: '📊', title: 'Has SAT score', type: 'academic' })
    }

    // Calculate quick completeness
    const coreFields = [
        'first_name', 'last_name', 'email', 'phone',
        'sport', 'position_primary', 'height_cm', 'citizenship',
        'date_of_birth', 'process_status'
    ]
    const filled = coreFields.filter(f => athlete[f] && athlete[f] !== '').length
    const percent = Math.round((filled / coreFields.length) * 100)
    const isComplete = percent >= 90

    return (
        <div className="data-badges">
            {/* Show checkmark if profile is mostly complete */}
            {isComplete && (
                <span className="data-badge complete-badge" title="Profile complete">✅</span>
            )}
            {badges.map((b, i) => (
                <span key={i} className={`data-badge badge-${b.type}`} title={b.title}>{b.icon}</span>
            ))}
            <span
                className={`completeness-chip ${percent >= 80 ? 'complete' : percent >= 50 ? 'partial' : 'incomplete'}`}
                title={`Profile ${percent}% complete`}
            >
                {percent}%
            </span>
        </div>
    )
}

export function AthleteTable({ filters, onUpdate, onSelectAthlete, selectedForExport = [], onSelectionChange }) {
    const [athletes, setAthletes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    // Helper to check if athlete is selected
    const isSelected = (athlete) => selectedForExport.some(a => a.id === athlete.id)

    // Toggle selection for an athlete
    const toggleSelection = (athlete, e) => {
        e.stopPropagation() // Prevent row click
        if (isSelected(athlete)) {
            onSelectionChange?.(selectedForExport.filter(a => a.id !== athlete.id))
        } else {
            onSelectionChange?.([...selectedForExport, athlete])
        }
    }

    // Select/deselect all
    const toggleAll = () => {
        if (selectedForExport.length === athletes.length) {
            onSelectionChange?.([])
        } else {
            onSelectionChange?.([...athletes])
        }
    }

    useEffect(() => {
        loadAthletes()
    }, [filters])

    const loadAthletes = async () => {
        try {
            setLoading(true)
            const data = await getAthletes(filters)
            setAthletes(data)
            setError(null)
        } catch (err) {
            console.error('Failed to load athletes:', err)
            setError('Failed to load athletes')
        } finally {
            setLoading(false)
        }
    }

    const handleUpdate = async (athlete, field, value) => {
        try {
            const updated = await updateAthlete(athlete.id, { [field]: value })
            setAthletes(prev =>
                prev.map(a => a.id === athlete.id ? { ...a, [field]: value } : a)
            )
            if (onUpdate) {
                onUpdate({ athlete, field, value, success: true })
            }
        } catch (err) {
            console.error('Failed to update:', err)
            if (onUpdate) {
                onUpdate({ athlete, field, value, success: false, error: err })
            }
            throw err
        }
    }

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="empty-state">
                <p>⚠️ {error}</p>
                <button onClick={loadAthletes} style={{ marginTop: '1rem' }}>
                    Retry
                </button>
            </div>
        )
    }

    if (athletes.length === 0) {
        return (
            <div className="empty-state">
                <p>No athletes found</p>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Try adjusting your filters
                </p>
            </div>
        )
    }

    return (
        <div className="table-container">
            <table className="athlete-table">
                <thead>
                    <tr>
                        <th className="select-col">
                            <input
                                type="checkbox"
                                checked={selectedForExport.length === athletes.length && athletes.length > 0}
                                onChange={toggleAll}
                                title="Select all"
                            />
                        </th>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Sport</th>
                        <th>Position</th>
                        <th>Status</th>
                        <th>Gender</th>
                        <th>Budget</th>
                        <th>Country</th>
                    </tr>
                </thead>
                <tbody>
                    {athletes.map(athlete => (
                        <tr
                            key={athlete.id}
                            onClick={() => onSelectAthlete && onSelectAthlete(athlete)}
                            className={isSelected(athlete) ? 'row-selected' : ''}
                        >
                            <td className="select-col" onClick={e => e.stopPropagation()}>
                                <input
                                    type="checkbox"
                                    checked={isSelected(athlete)}
                                    onChange={(e) => toggleSelection(athlete, e)}
                                />
                            </td>
                            <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                                        {athlete.athlete_id}
                                    </span>
                                    <DataBadges athlete={athlete} />
                                </div>
                            </td>
                            <td>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                    <EditableCell
                                        value={athlete.first_name}
                                        onSave={(value) => handleUpdate(athlete, 'first_name', value)}
                                    />
                                    <EditableCell
                                        value={athlete.last_name}
                                        onSave={(value) => handleUpdate(athlete, 'last_name', value)}
                                    />
                                </div>
                            </td>
                            <td>
                                <EditableCell
                                    value={athlete.sport}
                                    onSave={(value) => handleUpdate(athlete, 'sport', value)}
                                />
                            </td>
                            <td>
                                <EditableCell
                                    value={athlete.position_primary}
                                    onSave={(value) => handleUpdate(athlete, 'position_primary', value)}
                                />
                            </td>
                            <td>
                                <StatusBadge
                                    status={athlete.process_status}
                                    onChange={(value) => handleUpdate(athlete, 'process_status', value)}
                                />
                            </td>
                            <td>
                                <span style={{
                                    color: athlete.gender === 'Female' ? 'var(--accent-purple)' : 'var(--accent-primary)',
                                    fontSize: '0.75rem'
                                }}>
                                    {athlete.gender === 'Female' ? '♀' : '♂'} {athlete.gender}
                                </span>
                            </td>
                            <td>
                                <EditableCell
                                    value={athlete.budget}
                                    onSave={(value) => handleUpdate(athlete, 'budget', value)}
                                />
                            </td>
                            <td>
                                <EditableCell
                                    value={athlete.citizenship}
                                    onSave={(value) => handleUpdate(athlete, 'citizenship', value)}
                                />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
