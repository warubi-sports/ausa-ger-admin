/**
 * StatusHeader - Profile status indicator for AICommandCenter
 *
 * Shows:
 * - Profile completeness percentage
 * - Status badge (Ready, Needs Attention, Incomplete)
 * - Stale summary warning
 */
import { Icon } from '../ui'

export function StatusHeader({ readiness, hasSummary, isSummaryStale }) {
    // Determine status
    const getStatus = () => {
        if (readiness.isReady && hasSummary && !isSummaryStale) {
            return { label: 'Ready to Promote', variant: 'success', icon: 'CheckCircle' }
        }
        if (readiness.percent >= 60) {
            return { label: 'Almost Ready', variant: 'warning', icon: 'Clock' }
        }
        if (readiness.percent >= 40) {
            return { label: 'Needs Attention', variant: 'warning', icon: 'AlertCircle' }
        }
        return { label: 'Incomplete', variant: 'muted', icon: 'AlertTriangle' }
    }

    const status = getStatus()

    return (
        <div className="ai-cc-header">
            <div className="ai-cc-header-left">
                <Icon name="Sparkles" size="md" color="amber" />
                <span className="ai-cc-title">AI Insights</span>
            </div>

            <div className="ai-cc-header-right">
                {/* Profile Progress */}
                <div className="ai-cc-progress">
                    <div className="ai-cc-progress-bar">
                        <div
                            className="ai-cc-progress-fill"
                            style={{ width: `${readiness.percent}%` }}
                        />
                    </div>
                    <span className="ai-cc-progress-text">{readiness.percent}%</span>
                </div>

                {/* Status Badge */}
                <div className={`ai-cc-status ${status.variant}`}>
                    <Icon name={status.icon} size="sm" />
                    <span>{status.label}</span>
                </div>

                {/* Stale Warning */}
                {isSummaryStale && (
                    <div className="ai-cc-stale-badge">
                        <Icon name="RefreshCw" size="sm" />
                        <span>Refresh needed</span>
                    </div>
                )}
            </div>
        </div>
    )
}
