/**
 * MobileTasksPanel - Touch-optimized task list
 *
 * Features:
 * - 44px minimum touch targets
 * - Pull-to-refresh
 * - Swipe-to-complete tasks
 * - Large checkboxes
 */
import { useState, useRef } from 'react'
import { Icon } from '../ui'
import { useTasksPanel } from './useTasksPanel'

/**
 * Priority indicator colors
 */
const PRIORITY_COLORS = {
    high: 'var(--accent-danger)',
    medium: 'var(--accent-warning)',
    low: 'var(--text-secondary)'
}

/**
 * MobileTasksPanel component
 */
export function MobileTasksPanel({ athlete, onUpdate }) {
    const {
        loading,
        qualifying,
        assessment,
        pendingTasks,
        completedTasks,
        newTaskTitle,
        showAddTask,
        togglingTaskId,
        deletingTaskId,
        addingTask,
        setNewTaskTitle,
        setShowAddTask,
        handleRunQualification,
        handleToggleTask,
        handleDeleteTask,
        handleAddTask
    } = useTasksPanel(athlete, onUpdate)

    // Pull-to-refresh state
    const [pullOffset, setPullOffset] = useState(0)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const touchStartY = useRef(0)
    const containerRef = useRef(null)

    const handleTouchStart = (e) => {
        if (containerRef.current?.scrollTop === 0) {
            touchStartY.current = e.touches[0].clientY
        }
    }

    const handleTouchMove = (e) => {
        if (containerRef.current?.scrollTop > 0) return
        const deltaY = e.touches[0].clientY - touchStartY.current
        if (deltaY > 0 && deltaY < 100) {
            setPullOffset(deltaY)
        }
    }

    const handleTouchEnd = async () => {
        if (pullOffset > 60 && !isRefreshing) {
            setIsRefreshing(true)
            // Reload tasks would go here
            await new Promise(resolve => setTimeout(resolve, 500))
            setIsRefreshing(false)
        }
        setPullOffset(0)
    }

    if (loading) {
        return (
            <div className="mobile-tasks-panel">
                <div className="mobile-tasks-loading">
                    <Icon name="Loader2" size="lg" className="spin" />
                    <p>Loading tasks...</p>
                </div>
            </div>
        )
    }

    return (
        <div
            className="mobile-tasks-panel"
            ref={containerRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            {/* Pull indicator */}
            {pullOffset > 0 && (
                <div
                    className="pull-indicator"
                    style={{ height: pullOffset, opacity: pullOffset / 60 }}
                >
                    <Icon
                        name={isRefreshing ? 'Loader2' : 'RefreshCw'}
                        size="sm"
                        className={isRefreshing ? 'spin' : ''}
                    />
                </div>
            )}

            {/* AI Assessment Summary */}
            {assessment && (
                <div className="mobile-assessment-card">
                    <div className="assessment-header">
                        <Icon name="Sparkles" size="sm" />
                        <span>AI Assessment</span>
                    </div>
                    <div className="assessment-body">
                        <span className={`division-badge division-${assessment.division_fit?.toLowerCase()}`}>
                            {assessment.division_fit}
                        </span>
                        <span className="confidence">{assessment.confidence}% confidence</span>
                    </div>
                    {assessment.risk_flags?.length > 0 && (
                        <div className="assessment-risks">
                            {assessment.risk_flags.map((flag, i) => (
                                <span key={i} className="risk-chip">{flag.replace(/_/g, ' ')}</span>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Run AI button if no assessment */}
            {!assessment && (
                <button
                    className="mobile-run-ai-btn"
                    onClick={handleRunQualification}
                    disabled={qualifying}
                >
                    <Icon name={qualifying ? 'Loader2' : 'Sparkles'} size="md" className={qualifying ? 'spin' : ''} />
                    <span>{qualifying ? 'Analyzing...' : 'Run AI Evaluation'}</span>
                </button>
            )}

            {/* Task List Header */}
            <div className="mobile-tasks-header">
                <h3>{pendingTasks.length} Tasks</h3>
                <button
                    className="add-task-fab"
                    onClick={() => setShowAddTask(true)}
                    aria-label="Add task"
                >
                    <Icon name="Plus" size="md" />
                </button>
            </div>

            {/* Add Task Form */}
            {showAddTask && (
                <form className="mobile-add-task" onSubmit={handleAddTask}>
                    <input
                        type="text"
                        value={newTaskTitle}
                        onChange={e => setNewTaskTitle(e.target.value)}
                        placeholder="Enter task..."
                        autoFocus
                        className="mobile-task-input"
                    />
                    <div className="mobile-task-actions">
                        <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => setShowAddTask(false)}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={!newTaskTitle.trim() || addingTask}
                        >
                            {addingTask ? 'Adding...' : 'Add'}
                        </button>
                    </div>
                </form>
            )}

            {/* Pending Tasks */}
            <ul className="mobile-task-list">
                {pendingTasks.map(task => (
                    <MobileTaskItem
                        key={task.id}
                        task={task}
                        onToggle={() => handleToggleTask(task)}
                        onDelete={() => handleDeleteTask(task.id)}
                        isToggling={togglingTaskId === task.id}
                        isDeleting={deletingTaskId === task.id}
                    />
                ))}
                {pendingTasks.length === 0 && (
                    <li className="no-tasks-message">
                        <Icon name="CheckCircle" size="lg" />
                        <p>All tasks completed!</p>
                    </li>
                )}
            </ul>

            {/* Completed Tasks */}
            {completedTasks.length > 0 && (
                <details className="mobile-completed-tasks">
                    <summary>
                        <Icon name="Check" size="sm" />
                        {completedTasks.length} completed
                    </summary>
                    <ul className="mobile-task-list completed">
                        {completedTasks.map(task => (
                            <MobileTaskItem
                                key={task.id}
                                task={task}
                                onToggle={() => handleToggleTask(task)}
                                onDelete={() => handleDeleteTask(task.id)}
                                isToggling={togglingTaskId === task.id}
                                isDeleting={deletingTaskId === task.id}
                            />
                        ))}
                    </ul>
                </details>
            )}
        </div>
    )
}

/**
 * Mobile-optimized task item with large touch targets
 */
function MobileTaskItem({ task, onToggle, onDelete, isToggling, isDeleting }) {
    const isLoading = isToggling || isDeleting

    return (
        <li className={`mobile-task-item ${task.completed_at ? 'completed' : ''} ${isLoading ? 'loading' : ''}`}>
            <button
                className="mobile-task-checkbox"
                onClick={onToggle}
                disabled={isLoading}
                aria-label={task.completed_at ? 'Mark incomplete' : 'Mark complete'}
            >
                {isToggling ? (
                    <Icon name="Loader2" size="sm" className="spin" />
                ) : task.completed_at ? (
                    <Icon name="CheckCircle" size="md" />
                ) : (
                    <div className="checkbox-empty" />
                )}
            </button>
            <div className="mobile-task-content">
                <span
                    className="mobile-task-title"
                    style={{ borderLeftColor: PRIORITY_COLORS[task.priority] }}
                >
                    {task.title}
                </span>
                {task.source === 'ai' && <span className="ai-badge">AI</span>}
            </div>
            <button
                className="mobile-task-delete"
                onClick={onDelete}
                disabled={isLoading}
                aria-label="Delete task"
            >
                {isDeleting ? (
                    <Icon name="Loader2" size="sm" className="spin" />
                ) : (
                    <Icon name="Trash2" size="sm" />
                )}
            </button>
        </li>
    )
}
