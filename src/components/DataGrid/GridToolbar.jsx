/**
 * GridToolbar - View tabs and column controls
 *
 * Displays saved views as tabs, placement cycle filter, and column picker toggle.
 */
import { SAVED_VIEWS, PLACEMENT_CYCLES } from '../../lib/columnConfig'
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
 * Toolbar with view tabs, placement filter, and column toggle
 */
export function GridToolbar({
    currentView,
    onViewChange,
    columnCount,
    showColumnPicker,
    onToggleColumnPicker,
    showIncompleteOnly,
    onToggleIncomplete,
    incompleteCount,
    placementCycle,
    onPlacementCycleChange,
    isBackgroundRefresh = false,
    onSaveView,
    isSavingView = false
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
                {/* Subtle background refresh indicator - non-blocking */}
                {isBackgroundRefresh && (
                    <span className="refresh-indicator">
                        <Icon name="RefreshCw" size="xs" className="spin" />
                        <span>Syncing...</span>
                    </span>
                )}
            </div>
            <div className="toolbar-actions">
                {/* Placement Cycle Filter */}
                <div className="placement-filter">
                    <Icon name="Calendar" size="sm" />
                    <select
                        value={placementCycle}
                        onChange={(e) => onPlacementCycleChange(e.target.value)}
                        className="placement-select"
                    >
                        <option value="">All Cycles</option>
                        {PLACEMENT_CYCLES.map(cycle => (
                            <option key={cycle.value} value={cycle.value}>
                                {cycle.label}
                            </option>
                        ))}
                    </select>
                </div>
                <Button
                    variant={showIncompleteOnly ? 'primary' : 'ghost'}
                    size="sm"
                    leftIcon="AlertCircle"
                    onClick={() => onToggleIncomplete(!showIncompleteOnly)}
                >
                    Incomplete {incompleteCount > 0 && `(${incompleteCount})`}
                </Button>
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
                {onSaveView && (
                    <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={isSavingView ? 'Loader2' : 'Save'}
                        onClick={onSaveView}
                        disabled={isSavingView}
                        title="Save current columns as your default view"
                        className={isSavingView ? 'saving' : ''}
                    >
                        {isSavingView ? 'Saving...' : 'Save View'}
                    </Button>
                )}
            </div>
        </div>
    )
}
