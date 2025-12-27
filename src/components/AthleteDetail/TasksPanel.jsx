/**
 * TasksPanel - AI Assessment & Smart Checklist
 *
 * Shows:
 * - AI division fit assessment
 * - Risk flags
 * - Auto-generated task checklist
 * - Manual task creation
 */
import { useTasksPanel } from './useTasksPanel'
import { TaskItem } from './TaskItem'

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
        addingTask,
        setNewTaskTitle,
        setShowAddTask,
        handleRunQualification,
        handleToggleTask,
        handleDeleteTask,
        handleAddTask
    } = useTasksPanel(athlete, onUpdate)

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
                    <AssessmentContent assessment={assessment} />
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
                    <TasksList
                        pendingTasks={pendingTasks}
                        completedTasks={completedTasks}
                        onToggle={handleToggleTask}
                        onDelete={handleDeleteTask}
                        togglingTaskId={togglingTaskId}
                        deletingTaskId={deletingTaskId}
                    />
                )}
            </div>
        </div>
    )
}

function AssessmentContent({ assessment }) {
    return (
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

            {assessment.evaluated_at && (
                <p className="assessment-date">
                    Evaluated: {new Date(assessment.evaluated_at).toLocaleDateString()}
                </p>
            )}
        </div>
    )
}

function AddTaskForm({ value, onChange, onSubmit, onCancel }) {
    return (
        <form className="add-task-form" onSubmit={onSubmit}>
            <input
                type="text"
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder="Enter task..."
                autoFocus
            />
            <button type="submit" className="btn-primary btn-sm">Add</button>
            <button type="button" className="btn-ghost btn-sm" onClick={onCancel}>
                Cancel
            </button>
        </form>
    )
}

function TasksList({ pendingTasks, completedTasks, onToggle, onDelete, togglingTaskId, deletingTaskId }) {
    return (
        <>
            {/* Pending Tasks */}
            <ul className="task-list">
                {pendingTasks.map(task => (
                    <TaskItem
                        key={task.id}
                        task={task}
                        onToggle={() => onToggle(task)}
                        onDelete={() => onDelete(task.id)}
                        isToggling={togglingTaskId === task.id}
                        isDeleting={deletingTaskId === task.id}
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
                                onToggle={() => onToggle(task)}
                                onDelete={() => onDelete(task.id)}
                                isToggling={togglingTaskId === task.id}
                                isDeleting={deletingTaskId === task.id}
                            />
                        ))}
                    </ul>
                </details>
            )}
        </>
    )
}

