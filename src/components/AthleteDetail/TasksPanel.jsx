/**
 * TasksPanel - AI Assessment & Smart Checklist
 *
 * Shows:
 * - AI division fit assessment
 * - Risk flags
 * - Auto-generated task checklist
 * - Manual task creation
 */
import { useState, useEffect } from 'react'
import { useAuth } from '../../lib/auth'
import {
    getAthleteTasks,
    completeTask,
    reopenTask,
    deleteTask,
    createTask,
    runAIQualification
} from '../../lib/taskService'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }
const PRIORITY_COLORS = {
    high: 'var(--accent-danger)',
    medium: 'var(--accent-warning)',
    low: 'var(--text-secondary)'
}

export function TasksPanel({ athlete, onUpdate }) {
    const { user } = useAuth()
    const [tasks, setTasks] = useState([])
    const [loading, setLoading] = useState(true)
    const [qualifying, setQualifying] = useState(false)
    const [newTaskTitle, setNewTaskTitle] = useState('')
    const [showAddTask, setShowAddTask] = useState(false)

    const assessment = athlete.ai_assessment

    useEffect(() => {
        loadTasks()
    }, [athlete.id])

    async function loadTasks() {
        try {
            const data = await getAthleteTasks(athlete.id)
            // Sort by completion, then priority
            data.sort((a, b) => {
                if (a.completed_at && !b.completed_at) return 1
                if (!a.completed_at && b.completed_at) return -1
                return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
            })
            setTasks(data)
        } catch (err) {
            console.error('Failed to load tasks:', err)
        } finally {
            setLoading(false)
        }
    }

    async function handleRunQualification() {
        setQualifying(true)
        try {
            const result = await runAIQualification(athlete)
            // Update parent with new assessment
            if (onUpdate) {
                onUpdate({ ...athlete, ai_assessment: result.assessment })
            }
            await loadTasks()
        } catch (err) {
            console.error('Qualification failed:', err)
            alert('AI qualification failed: ' + err.message)
        } finally {
            setQualifying(false)
        }
    }

    async function handleToggleTask(task) {
        try {
            if (task.completed_at) {
                await reopenTask(task.id)
            } else {
                await completeTask(task.id, user?.id)
            }
            await loadTasks()
        } catch (err) {
            console.error('Failed to toggle task:', err)
        }
    }

    async function handleDeleteTask(taskId) {
        try {
            await deleteTask(taskId)
            await loadTasks()
        } catch (err) {
            console.error('Failed to delete task:', err)
        }
    }

    async function handleAddTask(e) {
        e.preventDefault()
        if (!newTaskTitle.trim()) return

        try {
            await createTask({
                athleteId: athlete.id,
                title: newTaskTitle.trim(),
                taskType: 'action',
                priority: 'medium',
                source: 'manual'
            })
            setNewTaskTitle('')
            setShowAddTask(false)
            await loadTasks()
        } catch (err) {
            console.error('Failed to add task:', err)
        }
    }

    const pendingTasks = tasks.filter(t => !t.completed_at)
    const completedTasks = tasks.filter(t => t.completed_at)

    return (
        <div className="tasks-panel">
            {/* AI Assessment Section */}
            <div className="tasks-assessment">
                <div className="tasks-assessment-header">
                    <h3>AI Assessment</h3>
                    <button
                        className="btn-secondary btn-sm"
                        onClick={handleRunQualification}
                        disabled={qualifying}
                    >
                        {qualifying ? 'Analyzing...' : assessment ? 'Re-evaluate' : 'Run AI Evaluation'}
                    </button>
                </div>

                {assessment ? (
                    <div className="assessment-content">
                        <div className="assessment-division">
                            <span className="division-label">Division Fit:</span>
                            <span className={`division-badge division-${assessment.division_fit?.toLowerCase()}`}>
                                {assessment.division_fit}
                            </span>
                            <span className="confidence">
                                {assessment.confidence}% confidence
                            </span>
                        </div>

                        {assessment.risk_flags?.length > 0 && (
                            <div className="assessment-risks">
                                <span className="risks-label">Risks:</span>
                                <div className="risk-flags">
                                    {assessment.risk_flags.map((flag, i) => (
                                        <span key={i} className="risk-flag">
                                            {flag.replace(/_/g, ' ')}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {assessment.summary && (
                            <p className="assessment-summary">{assessment.summary}</p>
                        )}

                        <p className="assessment-date">
                            Evaluated: {new Date(assessment.evaluated_at).toLocaleDateString()}
                        </p>
                    </div>
                ) : (
                    <p className="no-assessment">
                        No AI assessment yet. Click "Run AI Evaluation" to analyze this athlete.
                    </p>
                )}
            </div>

            {/* Tasks Checklist */}
            <div className="tasks-checklist">
                <div className="tasks-checklist-header">
                    <h3>Tasks ({pendingTasks.length} pending)</h3>
                    <button
                        className="btn-ghost btn-sm"
                        onClick={() => setShowAddTask(!showAddTask)}
                    >
                        + Add Task
                    </button>
                </div>

                {showAddTask && (
                    <form className="add-task-form" onSubmit={handleAddTask}>
                        <input
                            type="text"
                            value={newTaskTitle}
                            onChange={e => setNewTaskTitle(e.target.value)}
                            placeholder="Enter task..."
                            autoFocus
                        />
                        <button type="submit" className="btn-primary btn-sm">Add</button>
                        <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => setShowAddTask(false)}
                        >
                            Cancel
                        </button>
                    </form>
                )}

                {loading ? (
                    <p className="tasks-loading">Loading tasks...</p>
                ) : (
                    <>
                        {/* Pending Tasks */}
                        <ul className="task-list">
                            {pendingTasks.map(task => (
                                <TaskItem
                                    key={task.id}
                                    task={task}
                                    onToggle={() => handleToggleTask(task)}
                                    onDelete={() => handleDeleteTask(task.id)}
                                />
                            ))}
                            {pendingTasks.length === 0 && (
                                <li className="no-tasks">No pending tasks</li>
                            )}
                        </ul>

                        {/* Completed Tasks */}
                        {completedTasks.length > 0 && (
                            <details className="completed-tasks">
                                <summary>{completedTasks.length} completed</summary>
                                <ul className="task-list completed">
                                    {completedTasks.map(task => (
                                        <TaskItem
                                            key={task.id}
                                            task={task}
                                            onToggle={() => handleToggleTask(task)}
                                            onDelete={() => handleDeleteTask(task.id)}
                                        />
                                    ))}
                                </ul>
                            </details>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}

function TaskItem({ task, onToggle, onDelete }) {
    return (
        <li className={`task-item ${task.completed_at ? 'completed' : ''}`}>
            <label className="task-checkbox">
                <input
                    type="checkbox"
                    checked={!!task.completed_at}
                    onChange={onToggle}
                />
                <span
                    className="task-title"
                    style={{ borderLeftColor: PRIORITY_COLORS[task.priority] }}
                >
                    {task.title}
                </span>
            </label>
            <div className="task-meta">
                {task.source === 'ai' && <span className="task-source">AI</span>}
                <button
                    className="task-delete"
                    onClick={onDelete}
                    title="Delete task"
                >
                    ×
                </button>
            </div>
        </li>
    )
}
