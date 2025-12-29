/**
 * Smart Filter Bar
 *
 * Quick filters for division, budget, and profile readiness.
 * Designed for fast coach matching workflows.
 */
import { memo, useState, useCallback } from 'react'

const DIVISIONS = ['D1', 'D2', 'D3', 'NAIA', 'NJCAA']

export const SmartFilterBar = memo(function SmartFilterBar({
    filters,
    onFilterChange,
    onClear,
    athleteCount = 0
}) {
    const [budgetMin, setBudgetMin] = useState(filters.budgetMin || '')
    const [budgetMax, setBudgetMax] = useState(filters.budgetMax || '')

    /**
     * Toggle a division filter
     */
    const toggleDivision = useCallback((div) => {
        const current = filters.divisions || []
        const updated = current.includes(div)
            ? current.filter(d => d !== div)
            : [...current, div]
        onFilterChange({ ...filters, divisions: updated })
    }, [filters, onFilterChange])

    /**
     * Set readiness filter
     */
    const setReadiness = useCallback((value) => {
        const newValue = filters.readiness === value ? null : value
        onFilterChange({ ...filters, readiness: newValue })
    }, [filters, onFilterChange])

    /**
     * Handle budget change with debounce
     */
    const handleBudgetChange = useCallback((type, value) => {
        const numValue = value ? parseInt(value, 10) * 1000 : null

        if (type === 'min') {
            setBudgetMin(value)
            onFilterChange({ ...filters, budgetMin: numValue })
        } else {
            setBudgetMax(value)
            onFilterChange({ ...filters, budgetMax: numValue })
        }
    }, [filters, onFilterChange])

    /**
     * Check if any filters are active
     */
    const hasActiveFilters = (filters.divisions?.length > 0) ||
        filters.readiness ||
        filters.budgetMin ||
        filters.budgetMax

    return (
        <div className="smart-filter-bar">
            {/* Division Filter */}
            <div className="filter-group">
                <span className="filter-label">Division</span>
                <div className="filter-buttons">
                    {DIVISIONS.map(div => (
                        <button
                            key={div}
                            className={`filter-btn ${filters.divisions?.includes(div) ? 'active' : ''}`}
                            onClick={() => toggleDivision(div)}
                        >
                            {div}
                        </button>
                    ))}
                </div>
            </div>

            {/* Budget Range */}
            <div className="filter-group">
                <span className="filter-label">Budget</span>
                <div className="budget-range-inputs">
                    <input
                        type="number"
                        placeholder="Min"
                        value={budgetMin}
                        onChange={(e) => handleBudgetChange('min', e.target.value)}
                        min="0"
                        step="5"
                    />
                    <span>-</span>
                    <input
                        type="number"
                        placeholder="Max"
                        value={budgetMax}
                        onChange={(e) => handleBudgetChange('max', e.target.value)}
                        min="0"
                        step="5"
                    />
                    <span className="filter-label">k</span>
                </div>
            </div>

            {/* Readiness Filter */}
            <div className="filter-group">
                <span className="filter-label">Profile</span>
                <div className="readiness-filter">
                    <button
                        className={`readiness-btn ready ${filters.readiness === 'ready' ? 'active' : ''}`}
                        onClick={() => setReadiness('ready')}
                        title="Profile 80%+ complete with all critical fields"
                    >
                        Ready
                    </button>
                    <button
                        className={`readiness-btn partial ${filters.readiness === 'partial' ? 'active' : ''}`}
                        onClick={() => setReadiness('partial')}
                        title="Profile 40-79% complete"
                    >
                        Partial
                    </button>
                    <button
                        className={`readiness-btn incomplete ${filters.readiness === 'incomplete' ? 'active' : ''}`}
                        onClick={() => setReadiness('incomplete')}
                        title="Profile under 40% complete"
                    >
                        Needs Work
                    </button>
                </div>
            </div>

            {/* Results count and clear */}
            {hasActiveFilters && (
                <>
                    <span className="filter-label" style={{ marginLeft: 'auto' }}>
                        {athleteCount} match{athleteCount !== 1 ? 'es' : ''}
                    </span>
                    <button
                        className="clear-filters-btn"
                        onClick={() => {
                            setBudgetMin('')
                            setBudgetMax('')
                            onClear()
                        }}
                    >
                        Clear filters
                    </button>
                </>
            )}
        </div>
    )
})

export default SmartFilterBar
