/**
 * TaskItem - Single task checkbox item
 */

const PRIORITY_COLORS = {
    high: 'var(--accent-danger)',
    medium: 'var(--accent-warning)',
    low: 'var(--text-secondary)'
}

export function TaskItem({ task, onToggle, onDelete }) {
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
