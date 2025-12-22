import { useState, useEffect } from 'react'
import { getAthletes, updateAthlete } from '../lib/supabase'
import { EditableCell } from './EditableCell'
import { StatusBadge } from './StatusBadge'

// Visual badges showing what data exists
function DataBadges({ athlete }) {
    const badges = []

    if (athlete.email) badges.push({ icon: '📧', title: 'Has email' })
    if (athlete.phone) badges.push({ icon: '📱', title: 'Has phone' })
    if (athlete.height_cm) badges.push({ icon: '📏', title: 'Has height' })

    // Calculate quick completeness
    const fields = ['first_name', 'last_name', 'email', 'phone', 'sport', 'position_primary', 'height_cm', 'citizenship']
    const filled = fields.filter(f => athlete[f] && athlete[f] !== '').length
    const percent = Math.round((filled / fields.length) * 100)

    return (
        <div className="data-badges">
            {badges.map((b, i) => (
                <span key={i} className="data-badge" title={b.title}>{b.icon}</span>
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

export function AthleteTable({ filters, onUpdate, onSelectAthlete }) {
    const [athletes, setAthletes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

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
                        <tr key={athlete.id} onClick={() => onSelectAthlete && onSelectAthlete(athlete)}>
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
