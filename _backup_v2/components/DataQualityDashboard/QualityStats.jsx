/**
 * QualityStats
 *
 * Summary cards showing data quality metrics.
 * Clickable to filter the table below.
 */

import { Icon } from '../ui'

export function QualityStats({ stats, onFilterChange, activeFilter }) {
    const cards = [
        {
            key: 'all',
            label: 'Incomplete',
            value: stats.incomplete,
            icon: 'AlertTriangle',
            color: 'var(--accent-warning)',
            description: 'Missing critical fields'
        },
        {
            key: 'low',
            label: 'Low Quality',
            value: stats.byCompleteness.low,
            icon: 'AlertCircle',
            color: 'var(--accent-danger)',
            description: 'Under 50% complete'
        },
        {
            key: 'medium',
            label: 'Medium Quality',
            value: stats.byCompleteness.medium,
            icon: 'Clock',
            color: 'var(--accent-primary)',
            description: '50-80% complete'
        },
        {
            key: 'stale',
            label: 'Stale Profiles',
            value: stats.riskFlags.stale,
            icon: 'Timer',
            color: 'var(--accent-warning)',
            description: 'No updates in 14+ days'
        },
        {
            key: 'noVideo',
            label: 'Missing Video',
            value: stats.riskFlags.noVideo,
            icon: 'Video',
            color: 'var(--accent-danger)',
            description: 'No highlight video'
        }
    ]

    const readyCard = {
        label: 'Ready',
        value: stats.ready,
        icon: 'CheckCircle',
        color: 'var(--accent-success)',
        description: 'Ready to promote'
    }

    return (
        <div className="quality-stats">
            {/* Ready count - not clickable */}
            <div className="quality-stat-card ready">
                <div className="stat-icon" style={{ color: readyCard.color }}>
                    <Icon name={readyCard.icon} size="lg" />
                </div>
                <div className="stat-content">
                    <span className="stat-value" style={{ color: readyCard.color }}>
                        {readyCard.value}
                    </span>
                    <span className="stat-label">{readyCard.label}</span>
                    <span className="stat-description">{readyCard.description}</span>
                </div>
            </div>

            {/* Clickable filter cards */}
            {cards.map(card => (
                <button
                    key={card.key}
                    className={`quality-stat-card ${activeFilter === card.key ? 'active' : ''}`}
                    onClick={() => onFilterChange(card.key)}
                >
                    <div className="stat-icon" style={{ color: card.color }}>
                        <Icon name={card.icon} size="lg" />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value" style={{ color: card.color }}>
                            {card.value}
                        </span>
                        <span className="stat-label">{card.label}</span>
                        <span className="stat-description">{card.description}</span>
                    </div>
                </button>
            ))}
        </div>
    )
}
