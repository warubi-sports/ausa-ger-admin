/**
 * TasksPanel - Profile Status & Smart Checklist
 *
 * Features:
 * - Profile completeness (not confusing "confidence")
 * - Risk flags with explanations
 * - Grouped tasks by category
 * - Progress tracking
 */
import { useMemo } from 'react'
import { useTasksPanel } from './useTasksPanel'
import { TaskItem } from './TaskItem'
import { getProfileReadiness } from '../../lib/scoringService'
import { Card, Icon, Button } from '../ui'

// Category display config
const CATEGORY_CONFIG = {
    academic: { label: 'Academic', icon: 'GraduationCap', color: 'blue' },
    athletic: { label: 'Athletic', icon: 'Trophy', color: 'amber' },
    eligibility: { label: 'Eligibility', icon: 'Shield', color: 'green' },
    contact: { label: 'Contact', icon: 'Mail', color: 'purple' },
    media: { label: 'Media', icon: 'Video', color: 'pink' },
    action: { label: 'Action Items', icon: 'CheckSquare', color: 'slate' }
}

// Priority display
const PRIORITY_LABELS = {
    high: { label: 'High Impact', color: 'danger' },
    medium: { label: 'Medium', color: 'warning' },
    low: { label: 'Low', color: 'muted' }
}

export function TasksPanel({ athlete, onUpdate }) {
    const {
        loading,
        qualifying,
        assessment,
        newTaskTitle,
        showAddTask,
        pendingTasks,
        completedTasks,
        togglingTaskId,
        deletingTaskId,
        setNewTaskTitle,
        setShowAddTask,
        handleRunQualification,
        handleToggleTask,
        handleDeleteTask,
        handleAddTask
    } = useTasksPanel(athlete, onUpdate)

    // Use profile readiness instead of confusing "confidence"
    const readiness = useMemo(() => getProfileReadiness(athlete), [athlete])

    // Group tasks by category (task_type)
    const groupedTasks = useMemo(() => {
        const groups = {}
        for (const task of pendingTasks) {
            const category = task.task_type || 'action'
            if (!groups[category]) groups[category] = []
            groups[category].push(task)
        }
        return groups
    }, [pendingTasks])

    // Calculate progress
    const totalTasks = pendingTasks.length + completedTasks.length
    const progressPercent = totalTasks > 0
        ? Math.round((completedTasks.length / totalTasks) * 100)
        : 0

    return (
        <div className="tasks-panel-v2">
            {/* Profile Status Card */}
            <Card className="tasks-status-card">
                <div className="tasks-status-header">
                    <div className="tasks-status-title">
                        <Icon name="Target" size="md" />
                        <h3>Profile Status</h3>
                    </div>
                    <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={qualifying ? 'Loader2' : 'Sparkles'}
                        onClick={handleRunQualification}
                        disabled={qualifying}
                        className={qualifying ? 'loading' : ''}
                    >
                        {qualifying ? 'Analyzing...' : assessment ? 'Re-evaluate' : 'Run AI Analysis'}
                    </Button>
                </div>

                {/* Profile Completeness - CLEAR metric */}
                <div className="tasks-completeness">
                    <div className="tasks-completeness-header">
                        <span>Profile Completeness</span>
                        <span className="tasks-completeness-percent">{readiness.percent}%</span>
                    </div>
                    <div className="tasks-progress-bar">
                        <div
                            className="tasks-progress-fill"
                            style={{ width: `${readiness.percent}%` }}
                        />
                    </div>
                    {readiness.missingCritical.length > 0 && (
                        <p className="tasks-missing-note">
                            Missing {readiness.missingCritical.length} critical field{readiness.missingCritical.length !== 1 ? 's' : ''}
                        </p>
                    )}
                </div>

                {/* Division Fit - with context */}
                {assessment && (
                    <div className="tasks-division-fit">
                        <div className="tasks-division-row">
                            <span className="tasks-division-label">Predicted Division:</span>
                            <span className={`tasks-division-badge ${assessment.division_fit?.toLowerCase() || 'unknown'}`}>
                                {assessment.division_fit || 'Unknown'}
                            </span>
                        </div>
                        {assessment.summary && (
                            <p className="tasks-division-summary">{assessment.summary}</p>
                        )}
                    </div>
                )}

                {/* Risk Flags - with clear explanations */}
                {assessment?.risk_flags?.length > 0 && (
                    <div className="tasks-risks">
                        <div className="tasks-risks-header">
                            <Icon name="AlertTriangle" size="sm" />
                            <span>Areas to Address</span>
                        </div>
                        <ul className="tasks-risk-list">
                            {assessment.risk_flags.map((flag, i) => (
                                <li key={i} className="tasks-risk-item">
                                    <span className="tasks-risk-dot" />
                                    <span>{formatRiskFlag(flag)}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {!assessment && (
                    <p className="tasks-no-assessment">
                        Run AI Analysis to get division predictions and identify gaps in this profile.
                    </p>
                )}
            </Card>

            {/* Tasks Checklist Card */}
            <Card className="tasks-checklist-card">
                <div className="tasks-checklist-header">
                    <div className="tasks-checklist-title">
                        <Icon name="ClipboardList" size="md" />
                        <h3>Tasks</h3>
                        {totalTasks > 0 && (
                            <span className="tasks-count-badge">{pendingTasks.length} pending</span>
                        )}
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        leftIcon="Plus"
                        onClick={() => setShowAddTask(!showAddTask)}
                    >
                        Add Task
                    </Button>
                </div>

                {/* Progress Bar */}
                {totalTasks > 0 && (
                    <div className="tasks-task-progress">
                        <div className="tasks-task-progress-bar">
                            <div
                                className="tasks-task-progress-fill"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                        <span className="tasks-task-progress-text">
                            {completedTasks.length} of {totalTasks} complete
                        </span>
                    </div>
                )}

                {showAddTask && (
                    <AddTaskForm
                        value={newTaskTitle}
                        onChange={setNewTaskTitle}
                        onSubmit={handleAddTask}
                        onCancel={() => setShowAddTask(false)}
                    />
                )}

                {loading ? (
                    <p className="tasks-loading">Loading tasks...</p>
                ) : (
                    <GroupedTasksList
                        groupedTasks={groupedTasks}
                        completedTasks={completedTasks}
                        onToggle={handleToggleTask}
                        onDelete={handleDeleteTask}
                        togglingTaskId={togglingTaskId}
                        deletingTaskId={deletingTaskId}
                    />
                )}
            </Card>
        </div>
    )
}

/**
 * Format risk flag to human-readable text
 */
function formatRiskFlag(flag) {
    const formattedFlag = flag.replace(/_/g, ' ')
    // Add context for common flags
    const contextMap = {
        'no video': 'No highlight video uploaded - essential for coach outreach',
        'low sat': 'SAT score below typical thresholds',
        'missing tests': 'No standardized test scores (SAT/TOEFL/Duolingo)',
        'stale profile': 'Profile has not been updated recently',
        'incomplete': 'Missing critical profile information'
    }
    return contextMap[formattedFlag.toLowerCase()] || formattedFlag
}

function AddTaskForm({ value, onChange, onSubmit, onCancel }) {
    return (
        <form className="tasks-add-form" onSubmit={onSubmit}>
            <input
                type="text"
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder="Enter task..."
                autoFocus
            />
            <Button type="submit" variant="primary" size="sm">Add</Button>
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        </form>
    )
}

function GroupedTasksList({ groupedTasks, completedTasks, onToggle, onDelete, togglingTaskId, deletingTaskId }) {
    const categoryOrder = ['academic', 'athletic', 'eligibility', 'media', 'contact', 'action']
    const sortedCategories = Object.keys(groupedTasks).sort((a, b) =>
        categoryOrder.indexOf(a) - categoryOrder.indexOf(b)
    )

    const hasNoTasks = sortedCategories.length === 0

    return (
        <div className="tasks-grouped-list">
            {/* Grouped Pending Tasks */}
            {hasNoTasks ? (
                <p className="tasks-empty">No pending tasks. Add one or run AI Analysis to generate tasks.</p>
            ) : (
                sortedCategories.map(category => {
                    const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.action
                    const tasks = groupedTasks[category]

                    return (
                        <div key={category} className="tasks-group">
                            <div className={`tasks-group-header ${config.color}`}>
                                <Icon name={config.icon} size="sm" />
                                <span>{config.label}</span>
                                <span className="tasks-group-count">{tasks.length}</span>
                            </div>
                            <ul className="tasks-group-list">
                                {tasks.map(task => (
                                    <TaskItem
                                        key={task.id}
                                        task={task}
                                        onToggle={() => onToggle(task)}
                                        onDelete={() => onDelete(task.id)}
                                        isToggling={togglingTaskId === task.id}
                                        isDeleting={deletingTaskId === task.id}
                                    />
                                ))}
                            </ul>
                        </div>
                    )
                })
            )}

            {/* Completed Tasks */}
            {completedTasks.length > 0 && (
                <details className="tasks-completed-section">
                    <summary>
                        <Icon name="CheckCircle" size="sm" />
                        <span>{completedTasks.length} completed</span>
                    </summary>
                    <ul className="tasks-group-list completed">
                        {completedTasks.map(task => (
                            <TaskItem
                                key={task.id}
                                task={task}
                                onToggle={() => onToggle(task)}
                                onDelete={() => onDelete(task.id)}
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

