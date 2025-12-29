/**
 * AIQuickActions - AI quick action buttons section
 *
 * Displays the AI quick actions card with action buttons.
 */
import { Card, Icon } from '../ui'
import { AI_PROMPTS } from '../../lib/promptTemplates'
import { QuickActionButton } from './DetailHelpers'

/**
 * AI Quick Actions Card
 */
export function AIQuickActions({ onAction, aiLoading, hasApiKey }) {
    return (
        <Card className="ai-quick-actions-card">
            <div className="ai-quick-header">
                <Icon name="Sparkles" size="md" color="amber" />
                <span>AI Quick Actions</span>
                {!hasApiKey && (
                    <span className="no-api-hint">
                        <Icon name="AlertCircle" size="sm" />
                        Add VITE_GEMINI_API_KEY
                    </span>
                )}
            </div>
            <div className="ai-quick-buttons">
                {Object.entries(AI_PROMPTS)
                    .filter(([, action]) => !action.isEval && !action.hidden)
                    .map(([key, action]) => (
                        <QuickActionButton
                            key={key}
                            action={action}
                            onClick={() => onAction(key)}
                            loading={aiLoading === key}
                            disabled={!hasApiKey || aiLoading}
                        />
                    ))}
            </div>
        </Card>
    )
}
