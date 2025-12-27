/**
 * TaskItem - Single task checkbox item
 *
 * @param {Object} task - Task data
 * @param {Function} onToggle - Toggle completion handler
 * @param {Function} onDelete - Delete handler
 * @param {boolean} isToggling - Loading state for toggle
 * @param {boolean} isDeleting - Loading state for delete
 */

const PRIORITY_COLORS = {
    high: 'var(--accent-danger)',
    medium: 'var(--accent-warning)',
    low: 'var(--text-secondary)'
}

export function TaskItem({ task, onToggle, onDelete, isToggling = false, isDeleting = false }) {
    const isLoading = isToggling || isDeleting

    return (
        <li className={`task-item ${task.completed_at ? 'completed' : ''} ${isLoading ? 'loading' : ''}`}>
            <label className="task-checkbox">
                <input
                    type="checkbox"
                    checked={!!task.completed_at}
                    onChange={onToggle}
                    disabled={isLoading}
                />
                {isToggling && <span className="task-spinner" />}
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
                    disabled={isLoading}
                    title="Delete task"
                >
                    {isDeleting ? '...' : '×'}
                </button>
            </div>
        </li>
    )
}
