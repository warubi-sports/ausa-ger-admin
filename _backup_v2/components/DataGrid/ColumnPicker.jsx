/**
 * ColumnPicker - Column visibility dropdown
 *
 * Allows users to show/hide columns grouped by category.
 */
import { COLUMNS, COLUMN_GROUPS } from '../../lib/columnConfig'
import { IconButton, Icon } from '../ui'

// Map column group keys to icons
const GROUP_ICONS = {
    identity: 'User',
    pipeline: 'TrendingUp',
    athletic: 'Target',
    academic: 'GraduationCap',
    contact: 'Mail',
    placement: 'Building',
    media: 'Video',
    stats: 'BarChart3',
    meta: 'Clock'
}

/**
 * Column picker dropdown panel
 */
export function ColumnPicker({ visibleColumns, onToggleColumn, onClose }) {
    return (
        <div className="column-picker">
            <div className="column-picker-header">
                <div className="column-picker-title">
                    <Icon name="Columns" size="md" color="amber" />
                    <strong>Show/Hide Columns</strong>
                </div>
                <IconButton
                    icon="X"
                    label="Close"
                    size="sm"
                    onClick={onClose}
                />
            </div>
            <div className="column-groups">
                {Object.entries(COLUMN_GROUPS).map(([groupKey, group]) => (
                    <div key={groupKey} className="column-group">
                        <div className="group-header" style={{ borderLeftColor: group.color }}>
                            <Icon name={GROUP_ICONS[groupKey] || 'Folder'} size="sm" />
                            <span>{group.label}</span>
                        </div>
                        <div className="group-columns">
                            {COLUMNS.filter(c => c.group === groupKey).map(col => (
                                <label key={col.key} className="column-toggle">
                                    <input
                                        type="checkbox"
                                        checked={visibleColumns.includes(col.key)}
                                        onChange={() => onToggleColumn(col.key)}
                                    />
                                    <span className={
                                        col.required === 'critical' ? 'text-critical' :
                                        col.required === 'important' ? 'text-important' : ''
                                    }>
                                        {col.label}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
