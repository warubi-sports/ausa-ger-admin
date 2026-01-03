/**
 * TrashBin Component
 *
 * Shows soft-deleted athletes with restore functionality.
 * Admin-only access.
 */
import { useState, useEffect } from 'react'
import { getDeletedAthletes, restoreAthlete, permanentlyDeleteAthlete } from '../lib/athleteService'
import { useAuth } from '../lib/auth'
import { Button, Icon } from './ui'

export function TrashBin({ isOpen, onClose, onRestore }) {
    const { isAdmin } = useAuth()
    const [deletedAthletes, setDeletedAthletes] = useState([])
    const [loading, setLoading] = useState(true)
    const [restoring, setRestoring] = useState(null)

    useEffect(() => {
        if (isOpen) {
            loadDeletedAthletes()
        }
    }, [isOpen])

    const loadDeletedAthletes = async () => {
        setLoading(true)
        try {
            const data = await getDeletedAthletes()
            setDeletedAthletes(data)
        } catch (err) {
            console.error('Failed to load deleted athletes:', err)
        } finally {
            setLoading(false)
        }
    }

    const handleRestore = async (id, name) => {
        if (!confirm(`Restore ${name}?`)) return

        setRestoring(id)
        try {
            await restoreAthlete(id)
            setDeletedAthletes(prev => prev.filter(a => a.id !== id))
            onRestore?.()
        } catch (err) {
            console.error('Failed to restore athlete:', err)
            alert('Failed to restore athlete')
        } finally {
            setRestoring(null)
        }
    }

    const handlePermanentDelete = async (id, name) => {
        if (!confirm(`PERMANENTLY delete ${name}? This cannot be undone!`)) return
        if (!confirm(`Are you ABSOLUTELY sure? ${name} will be gone forever.`)) return

        try {
            await permanentlyDeleteAthlete(id)
            setDeletedAthletes(prev => prev.filter(a => a.id !== id))
        } catch (err) {
            console.error('Failed to permanently delete:', err)
            alert('Failed to delete: ' + err.message)
        }
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return 'Unknown'
        return new Date(dateStr).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    if (!isOpen) return null
    if (!isAdmin) return null

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal trash-bin-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>
                        <Icon name="Trash2" size="md" />
                        Deleted Athletes
                    </h2>
                    <button className="close-btn" onClick={onClose}>
                        <Icon name="X" size="md" />
                    </button>
                </div>

                <div className="modal-body">
                    {loading ? (
                        <div className="loading-state">
                            <Icon name="Loader2" size="lg" className="spinner" />
                            <p>Loading...</p>
                        </div>
                    ) : deletedAthletes.length === 0 ? (
                        <div className="empty-state">
                            <Icon name="CheckCircle" size="xl" color="success" />
                            <h3>Trash is empty</h3>
                            <p>No deleted athletes to restore.</p>
                        </div>
                    ) : (
                        <div className="trash-list">
                            <p className="trash-info">
                                <Icon name="Info" size="sm" />
                                {deletedAthletes.length} deleted athlete{deletedAthletes.length !== 1 ? 's' : ''}.
                                Restore to recover, or permanently delete to remove forever.
                            </p>

                            <table className="trash-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Sport</th>
                                        <th>Deleted</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deletedAthletes.map(athlete => (
                                        <tr key={athlete.id}>
                                            <td className="name-cell">
                                                {athlete.first_name} {athlete.last_name}
                                            </td>
                                            <td>{athlete.sport || '-'}</td>
                                            <td className="date-cell">
                                                {formatDate(athlete.deleted_at)}
                                            </td>
                                            <td className="actions-cell">
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    leftIcon="RotateCcw"
                                                    onClick={() => handleRestore(
                                                        athlete.id,
                                                        `${athlete.first_name} ${athlete.last_name}`
                                                    )}
                                                    disabled={restoring === athlete.id}
                                                >
                                                    {restoring === athlete.id ? 'Restoring...' : 'Restore'}
                                                </Button>
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    leftIcon="Trash2"
                                                    onClick={() => handlePermanentDelete(
                                                        athlete.id,
                                                        `${athlete.first_name} ${athlete.last_name}`
                                                    )}
                                                >
                                                    Delete Forever
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <Button variant="ghost" onClick={onClose}>
                        Close
                    </Button>
                </div>
            </div>
        </div>
    )
}
