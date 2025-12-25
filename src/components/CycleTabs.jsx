/**
 * CycleTabs - Recruiting cycle/semester filter tabs
 *
 * Prominent tabs for filtering athletes by placement season:
 * - Fall 2026, Spring 2026 (current cycles)
 * - 2025 (previous year)
 * - Historical (all past data)
 * - All (no filter)
 *
 * Supports keyboard shortcuts 1-5 for quick switching.
 */

import { Icon } from './ui'

const CYCLES = [
    { id: 'fall-2026', label: 'Fall 2026', icon: 'Leaf', shortcut: '1' },
    { id: 'spring-2026', label: 'Spring 2026', icon: 'Sprout', shortcut: '2' },
    { id: '2025', label: '2025', icon: 'Calendar', shortcut: '3' },
    { id: 'historical', label: 'Historical', icon: 'Archive', shortcut: '4' },
    { id: 'all', label: 'All', icon: 'Users', shortcut: '5' },
]

export function CycleTabs({ activeCycle, onCycleChange, cycleCounts }) {
    return (
        <div className="cycle-tabs">
            {CYCLES.map(cycle => (
                <button
                    key={cycle.id}
                    className={`cycle-tab ${activeCycle === cycle.id ? 'active' : ''}`}
                    onClick={() => onCycleChange(cycle.id)}
                    title={`Press ${cycle.shortcut} to switch`}
                >
                    <Icon name={cycle.icon} size="sm" />
                    <span>{cycle.label}</span>
                    {cycleCounts?.[cycle.id] != null && (
                        <span className="cycle-count">{cycleCounts[cycle.id]}</span>
                    )}
                </button>
            ))}
        </div>
    )
}

export default CycleTabs
