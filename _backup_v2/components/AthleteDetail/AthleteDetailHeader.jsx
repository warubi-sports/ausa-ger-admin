/**
 * AthleteDetailHeader - Header and tab navigation
 *
 * Displays athlete name, ID, action buttons, and tab navigation.
 */
import { Button, IconButton, Icon } from '../ui'

/**
 * Header with athlete info and actions
 */
export function AthleteDetailHeader({ data, onClose, onExport }) {
    return (
        <div className="detail-header">
            <div className="detail-header-info">
                <h2 id="athlete-detail-title">
                    {data.first_name} {data.last_name}
                </h2>
                <span className="detail-id">
                    <Icon name="User" size="sm" />
                    {data.athlete_id}
                </span>
            </div>
            <div className="header-actions">
                <Button
                    variant="secondary"
                    size="sm"
                    leftIcon="FileDown"
                    onClick={onExport}
                >
                    Export
                </Button>
                <IconButton
                    icon="X"
                    label="Close"
                    size="md"
                    onClick={onClose}
                />
            </div>
        </div>
    )
}

/**
 * Tab navigation for Profile/Tasks/History
 */
export function TabNavigation({ activeTab, onTabChange, taskCount = 0 }) {
    return (
        <div className="detail-tabs">
            <button
                className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
                onClick={() => onTabChange('profile')}
            >
                <Icon name="User" size="sm" />
                <span>Profile</span>
            </button>
            <button
                className={`tab-btn ${activeTab === 'tasks' ? 'active' : ''}`}
                onClick={() => onTabChange('tasks')}
            >
                <Icon name="CheckSquare" size="sm" />
                <span>Tasks</span>
                {taskCount > 0 && <span className="tab-badge">{taskCount}</span>}
            </button>
            <button
                className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => onTabChange('history')}
            >
                <Icon name="History" size="sm" />
                <span>History</span>
            </button>
        </div>
    )
}
