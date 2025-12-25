/**
 * QualityTable
 *
 * Table showing incomplete athletes sorted by completeness %.
 * Supports selection for bulk actions.
 */

import { Icon, IconButton } from '../ui'

const FILTER_LABELS = {
    all: 'Incomplete Profiles',
    low: 'Low Quality Profiles',
    medium: 'Medium Quality Profiles',
    stale: 'Stale Profiles',
    noVideo: 'Missing Video'
}

export function QualityTable({
    athletes,
    selectedAthletes,
    onToggleSelect,
    onSelectAll,
    onViewAthlete,
    filter
}) {
    const allSelected = athletes.length > 0 && selectedAthletes.length === athletes.length

    if (athletes.length === 0) {
        return (
            <div className="quality-table-empty">
                <Icon name="CheckCircle" size="xl" color="success" />
                <p>No issues found in this category</p>
            </div>
        )
    }

    return (
        <div className="quality-table-container">
            <div className="quality-table-header">
                <h3>
                    <Icon name="List" size="sm" />
                    {FILTER_LABELS[filter]} ({athletes.length})
                </h3>
            </div>

            <table className="quality-table">
                <thead>
                    <tr>
                        <th className="col-select">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={onSelectAll}
                                title="Select all"
                            />
                        </th>
                        <th className="col-completeness">%</th>
                        <th className="col-name">Name</th>
                        <th className="col-status">Status</th>
                        <th className="col-missing">Missing Fields</th>
                        <th className="col-risks">Risks</th>
                        <th className="col-actions">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {athletes.map(athlete => {
                        const isSelected = selectedAthletes.some(a => a.id === athlete.id)
                        const completeness = athlete._completeness
                        const risks = athlete._risks

                        return (
                            <tr
                                key={athlete.id}
                                className={isSelected ? 'selected' : ''}
                            >
                                <td className="col-select">
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => onToggleSelect(athlete)}
                                    />
                                </td>
                                <td className="col-completeness">
                                    <div
                                        className={`completeness-pill ${getCompletenessClass(completeness.overallPercent)}`}
                                    >
                                        {completeness.overallPercent}%
                                    </div>
                                </td>
                                <td className="col-name">
                                    <div className="athlete-name">
                                        {athlete.first_name} {athlete.last_name}
                                    </div>
                                    <div className="athlete-meta">
                                        {athlete.sport} • {athlete.position_primary || 'No position'}
                                    </div>
                                </td>
                                <td className="col-status">
                                    <span className={`status-badge status-${getStatusClass(athlete.process_status)}`}>
                                        {athlete.process_status || 'New'}
                                    </span>
                                </td>
                                <td className="col-missing">
                                    <div className="missing-list">
                                        {completeness.missingCritical.slice(0, 3).map(field => (
                                            <span key={field} className="missing-tag critical">
                                                {field}
                                            </span>
                                        ))}
                                        {completeness.missingCritical.length > 3 && (
                                            <span className="missing-more">
                                                +{completeness.missingCritical.length - 3} more
                                            </span>
                                        )}
                                    </div>
                                </td>
                                <td className="col-risks">
                                    <div className="risk-list">
                                        {risks.map((risk, i) => (
                                            <span
                                                key={i}
                                                className={`risk-tag ${risk.severity}`}
                                                title={risk.message}
                                            >
                                                <Icon name={getRiskIcon(risk.type)} size="xs" />
                                            </span>
                                        ))}
                                    </div>
                                </td>
                                <td className="col-actions">
                                    <IconButton
                                        icon="Eye"
                                        label="View details"
                                        size="sm"
                                        onClick={() => onViewAthlete(athlete)}
                                    />
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}

function getCompletenessClass(percent) {
    if (percent >= 80) return 'high'
    if (percent >= 50) return 'medium'
    return 'low'
}

function getStatusClass(status) {
    const statusLower = status?.toLowerCase() || ''
    if (statusLower.includes('ready')) return 'ready'
    if (statusLower.includes('placed') || statusLower.includes('committed')) return 'success'
    if (statusLower.includes('building')) return 'progress'
    if (statusLower.includes('conversation')) return 'active'
    if (statusLower.includes('unresponsive') || statusLower.includes('lost')) return 'danger'
    return 'default'
}

function getRiskIcon(type) {
    switch (type) {
        case 'stale': return 'Clock'
        case 'video': return 'Video'
        case 'academic': return 'GraduationCap'
        case 'unresponsive': return 'MessageCircleOff'
        case 'incomplete': return 'AlertCircle'
        default: return 'AlertTriangle'
    }
}
