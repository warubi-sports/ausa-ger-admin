/**
 * BulkActions
 *
 * Action bar for bulk operations on selected athletes.
 * Supports: Export CSV, Change Status, Create Follow-up Tasks
 */

import { useState } from 'react'
import { useUpdateAthlete } from '../../lib/athleteQueries'
import { createTask } from '../../lib/taskService'
import { Button, Icon, useToast } from '../ui'
import { COLUMNS } from '../../lib/columnConfig'

export function BulkActions({ selectedAthletes, onClearSelection }) {
    const { toast } = useToast()
    const updateMutation = useUpdateAthlete()
    const [showStatusModal, setShowStatusModal] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)

    // Export to CSV
    const handleExportCSV = () => {
        const headers = ['Name', 'Sport', 'Position', 'Status', 'Completeness %', 'Missing Critical', 'Missing Important']
        const rows = selectedAthletes.map(a => [
            `${a.first_name} ${a.last_name}`,
            a.sport || '',
            a.position_primary || '',
            a.process_status || '',
            a._completeness?.overallPercent || 0,
            a._completeness?.missingCritical?.join('; ') || '',
            a._completeness?.missingImportant?.join('; ') || ''
        ])

        const csv = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n')

        const blob = new Blob([csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        // toISOString() is the UTC date - already tomorrow from 5pm PDT onward
        const now = new Date()
        const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
        link.download = `incomplete-athletes-${localDate}.csv`
        link.click()
        URL.revokeObjectURL(url)

        toast.success(`Exported ${selectedAthletes.length} athletes to CSV`)
    }

    // Bulk status change
    const handleStatusChange = async (newStatus) => {
        setIsProcessing(true)
        try {
            let successCount = 0
            for (const athlete of selectedAthletes) {
                await updateMutation.mutateAsync({
                    id: athlete.id,
                    updates: { process_status: newStatus }
                })
                successCount++
            }
            toast.success(`Updated ${successCount} athletes to "${newStatus}"`)
            onClearSelection()
        } catch (error) {
            toast.error('Failed to update some athletes')
        } finally {
            setIsProcessing(false)
            setShowStatusModal(false)
        }
    }

    // Create follow-up tasks based on missing fields
    const handleCreateTasks = async () => {
        setIsProcessing(true)
        try {
            let successCount = 0
            for (const athlete of selectedAthletes) {
                const completeness = athlete._completeness || {}
                const missingCritical = completeness.missingCritical || []
                const missingImportant = completeness.missingImportant || []

                // Build human-readable missing fields description
                const missingFields = []
                if (missingCritical.length > 0) {
                    missingFields.push(`Critical: ${formatFieldNames(missingCritical).join(', ')}`)
                }
                if (missingImportant.length > 0) {
                    missingFields.push(`Important: ${formatFieldNames(missingImportant).join(', ')}`)
                }

                const description = missingFields.length > 0
                    ? `Missing fields:\n${missingFields.join('\n')}`
                    : 'Review profile for completeness'

                await createTask({
                    athleteId: athlete.id,
                    taskType: 'follow_up',  // DB constraint: missing_data|follow_up|action|review
                    title: `Complete profile: ${athlete.first_name} ${athlete.last_name}`,
                    description,
                    priority: missingCritical.length > 0 ? 'high' : 'medium',
                    source: 'manual'  // DB constraint: ai|manual
                })
                successCount++
            }
            toast.success(`Created ${successCount} follow-up task${successCount > 1 ? 's' : ''}`)
            onClearSelection()
        } catch (error) {
            console.error('Failed to create tasks:', error?.message || error?.code || JSON.stringify(error))
            toast.error(`Failed to create tasks: ${error?.message || 'Unknown error'}`)
        } finally {
            setIsProcessing(false)
        }
    }

    // Convert field keys to readable labels
    const formatFieldNames = (fieldKeys) => {
        return fieldKeys.map(key => {
            const column = COLUMNS.find(c => c.key === key)
            return column?.label || key.replace(/_/g, ' ')
        })
    }

    return (
        <>
            <div className="bulk-actions-bar">
                <div className="bulk-selection-info">
                    <Icon name="CheckSquare" size="sm" />
                    <span>{selectedAthletes.length} selected</span>
                    <button className="bulk-clear" onClick={onClearSelection}>
                        Clear
                    </button>
                </div>

                <div className="bulk-action-buttons">
                    <Button
                        variant="secondary"
                        size="sm"
                        leftIcon="Download"
                        onClick={handleExportCSV}
                    >
                        Export CSV
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        leftIcon="RefreshCw"
                        onClick={() => setShowStatusModal(true)}
                    >
                        Change Status
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={isProcessing ? "Loader2" : "ListTodo"}
                        onClick={handleCreateTasks}
                        disabled={isProcessing}
                        className={isProcessing ? "btn-loading" : ""}
                    >
                        {isProcessing ? 'Creating...' : 'Create Tasks'}
                    </Button>
                </div>
            </div>

            {/* Status Change Modal */}
            {showStatusModal && (
                <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
                    <div className="bulk-status-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Change Status</h3>
                            <button onClick={() => setShowStatusModal(false)}>
                                <Icon name="X" size="md" />
                            </button>
                        </div>
                        <p className="modal-subtitle">
                            Update {selectedAthletes.length} athlete{selectedAthletes.length > 1 ? 's' : ''} to:
                        </p>
                        <div className="status-options">
                            {STATUS_OPTIONS.map(status => (
                                <button
                                    key={status}
                                    className="status-option"
                                    onClick={() => handleStatusChange(status)}
                                    disabled={isProcessing}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                        {isProcessing && (
                            <div className="processing-indicator">
                                <Icon name="Loader2" size="sm" className="spinner" />
                                <span>Updating...</span>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    )
}

const STATUS_OPTIONS = [
    'Building Profile',
    'Ready to Promote',
    'In Conversation',
    'On Hold',
    'Unresponsive'
]
