/**
 * DataQualityDashboard
 *
 * Main dashboard showing data quality metrics, incomplete profiles,
 * and bulk actions to fix common data issues.
 */

import { useState, useMemo } from 'react'
import { useAthletes } from '../../lib/athleteQueries'
import { calculateQualityStats, getIncompleteAthletes } from '../../lib/qualityService'
import { calculateCompleteness } from '../../lib/columnConfig'
import { calculateRiskFlags } from '../../lib/riskAnalyzer'
import { QualityStats } from './QualityStats'
import { QualityTable } from './QualityTable'
import { BulkActions } from './BulkActions'
import { Icon } from '../ui'

export function DataQualityDashboard({ onSelectAthlete, onClose }) {
    const [filter, setFilter] = useState('all') // 'all', 'low', 'medium', 'stale', 'noVideo'
    const [selectedAthletes, setSelectedAthletes] = useState([])

    // Fetch all athletes for quality analysis
    const { data: athletes = [], isLoading } = useAthletes({ cycle: 'all' })

    // Calculate aggregate stats
    const stats = useMemo(() => calculateQualityStats(athletes), [athletes])

    // Get filtered incomplete athletes
    const incompleteAthletes = useMemo(() => {
        if (!athletes.length) return []

        let filtered = athletes.map(a => ({
            ...a,
            _completeness: calculateCompleteness(a),
            _risks: calculateRiskFlags(a)
        }))

        switch (filter) {
            case 'low':
                filtered = filtered.filter(a => a._completeness.overallPercent < 50)
                break
            case 'medium':
                filtered = filtered.filter(a => {
                    const pct = a._completeness.overallPercent
                    return pct >= 50 && pct < 80
                })
                break
            case 'stale':
                filtered = filtered.filter(a => a._risks.some(r => r.type === 'stale'))
                break
            case 'noVideo':
                filtered = filtered.filter(a => a._risks.some(r => r.type === 'video'))
                break
            default:
                filtered = filtered.filter(a => !a._completeness.isComplete)
        }

        return filtered.sort((a, b) => a._completeness.overallPercent - b._completeness.overallPercent)
    }, [athletes, filter])

    // Handle selection
    const handleToggleSelect = (athlete) => {
        setSelectedAthletes(prev => {
            const isSelected = prev.some(a => a.id === athlete.id)
            if (isSelected) {
                return prev.filter(a => a.id !== athlete.id)
            }
            return [...prev, athlete]
        })
    }

    const handleSelectAll = () => {
        if (selectedAthletes.length === incompleteAthletes.length) {
            setSelectedAthletes([])
        } else {
            setSelectedAthletes([...incompleteAthletes])
        }
    }

    if (isLoading) {
        return (
            <div className="quality-dashboard">
                <div className="quality-loading">
                    <Icon name="Loader2" size="xl" className="spinner" />
                    <p>Analyzing data quality...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="quality-dashboard">
            <div className="quality-header">
                <div className="quality-title">
                    <Icon name="BarChart3" size="lg" color="amber" />
                    <h2>Data Quality Dashboard</h2>
                </div>
                <button className="quality-close" onClick={onClose}>
                    <Icon name="X" size="md" />
                </button>
            </div>

            {/* Summary Stats */}
            <QualityStats stats={stats} onFilterChange={setFilter} activeFilter={filter} />

            {/* Bulk Actions Bar */}
            {selectedAthletes.length > 0 && (
                <BulkActions
                    selectedAthletes={selectedAthletes}
                    onClearSelection={() => setSelectedAthletes([])}
                />
            )}

            {/* Top Missing Fields */}
            {stats.topMissingFields.length > 0 && (
                <div className="quality-missing-fields">
                    <h3>
                        <Icon name="AlertCircle" size="sm" />
                        Top Missing Fields
                    </h3>
                    <div className="missing-fields-list">
                        {stats.topMissingFields.slice(0, 5).map(({ field, count, percent }) => (
                            <div key={field} className="missing-field-item">
                                <span className="field-name">{field}</span>
                                <div className="field-bar-container">
                                    <div
                                        className="field-bar"
                                        style={{ width: `${percent}%` }}
                                    />
                                </div>
                                <span className="field-count">{count} ({percent}%)</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Incomplete Athletes Table */}
            <QualityTable
                athletes={incompleteAthletes}
                selectedAthletes={selectedAthletes}
                onToggleSelect={handleToggleSelect}
                onSelectAll={handleSelectAll}
                onViewAthlete={onSelectAthlete}
                filter={filter}
            />
        </div>
    )
}

export default DataQualityDashboard
