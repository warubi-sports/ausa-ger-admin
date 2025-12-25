/**
 * GridToolbar - View tabs and column controls
 *
 * Displays saved views as tabs and column picker toggle.
 */
import { SAVED_VIEWS } from '../../lib/columnConfig'
import { Button, Icon } from '../ui'

// Map view keys to icons
const VIEW_ICONS = {
    recruiting: 'Target',
    academic: 'GraduationCap',
    placement: 'Building',
    contact: 'Mail',
    physical: 'Activity',
    stats: 'TrendingUp',
    all: 'LayoutGrid'
}

/**
 * Toolbar with view tabs and column toggle
 */
export function GridToolbar({
    currentView,
    onViewChange,
    columnCount,
    showColumnPicker,
    onToggleColumnPicker
}) {
    return (
        <div className="grid-toolbar">
            <div className="view-tabs">
                {Object.entries(SAVED_VIEWS).map(([key, view]) => (
                    <button
                        key={key}
                        className={`view-tab ${currentView === key ? 'active' : ''}`}
                        onClick={() => onViewChange(key)}
                    >
                        <Icon name={VIEW_ICONS[key] || 'LayoutGrid'} size="sm" />
                        <span>{view.label.replace(' View', '')}</span>
                    </button>
                ))}
            </div>
            <div className="toolbar-actions">
                <span className="column-count">
                    <Icon name="Columns" size="sm" />
                    {columnCount}
                </span>
                <Button
                    variant="ghost"
                    size="sm"
                    leftIcon="Settings"
                    onClick={() => onToggleColumnPicker(!showColumnPicker)}
                >
                    Columns
                </Button>
            </div>
        </div>
    )
}
