/**
 * MobileBottomNav - iOS-style bottom navigation for mobile
 *
 * Fixed bottom nav bar with:
 * - Athletes (list view)
 * - Filter (open filter sheet)
 * - Add (FAB-style center button)
 * - AI Chat (RosterAI)
 * - More (additional options)
 */
import { hapticMedium } from '../lib/haptic'
import { Icon } from './ui'

const NAV_ITEMS = [
    { id: 'athletes', icon: 'Users', label: 'Athletes' },
    { id: 'filter', icon: 'Filter', label: 'Filter' },
    { id: 'add', icon: 'Plus', label: 'Add', isFab: true },
    { id: 'ai', icon: 'Sparkles', label: 'AI Chat' },
    { id: 'more', icon: 'MoreHorizontal', label: 'More' }
]

/**
 * @param {Object} props
 * @param {string} props.activeTab - Current active tab
 * @param {Function} props.onNavigate - Handler for navigation
 * @param {number} props.filterCount - Number of active filters
 */
export function MobileBottomNav({ activeTab, onNavigate, filterCount = 0 }) {
    return (
        <nav className="mobile-bottom-nav" aria-label="Main navigation">
            {NAV_ITEMS.map(item => (
                <button
                    key={item.id}
                    className={`nav-item ${item.isFab ? 'nav-fab' : ''} ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => {
                        hapticMedium()
                        onNavigate(item.id)
                    }}
                    aria-label={item.label}
                    aria-current={activeTab === item.id ? 'page' : undefined}
                >
                    <span className="nav-icon">
                        <Icon name={item.icon} size={item.isFab ? 'lg' : 'md'} />
                        {item.id === 'filter' && filterCount > 0 && (
                            <span className="nav-badge">{filterCount}</span>
                        )}
                    </span>
                    {!item.isFab && <span className="nav-label">{item.label}</span>}
                </button>
            ))}
        </nav>
    )
}
