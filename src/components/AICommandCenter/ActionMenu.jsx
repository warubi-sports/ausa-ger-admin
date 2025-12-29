/**
 * ActionMenu - Collapsible AI actions menu
 *
 * Shows secondary AI actions in a clean, expandable format.
 * Primary action is handled separately in the parent component.
 */
import { useState } from 'react'
import { Icon, Button } from '../ui'
import { AI_PROMPTS } from '../../lib/promptTemplates'

// Action icons mapping
const ACTION_ICONS = {
    draftEmail: 'Mail',
    missingDataChecklist: 'ClipboardList',
    coachPitch: 'Mic',
    evaluateCoach: 'Star',
    evaluateInternal: 'Lock'
}

export function ActionMenu({ onAction, loading, disabled }) {
    const [expanded, setExpanded] = useState(false)

    // Filter to visible actions (exclude hidden and eval)
    const actions = Object.entries(AI_PROMPTS)
        .filter(([, action]) => !action.hidden && !action.isEval)
        .map(([key, action]) => ({
            key,
            label: action.label,
            icon: action.icon || ACTION_ICONS[key] || 'Zap'
        }))

    // Evaluation actions (shown separately)
    const evalActions = Object.entries(AI_PROMPTS)
        .filter(([, action]) => action.isEval)
        .map(([key, action]) => ({
            key,
            label: action.label.replace(/[^\w\s]/g, '').trim(), // Remove emojis
            icon: ACTION_ICONS[key] || 'FileText'
        }))

    return (
        <div className="ai-cc-actions">
            <button
                className="ai-cc-actions-toggle"
                onClick={() => setExpanded(!expanded)}
            >
                <span>More Actions</span>
                <Icon name={expanded ? 'ChevronUp' : 'ChevronDown'} size="sm" />
            </button>

            {expanded && (
                <div className="ai-cc-actions-menu">
                    {/* Quick Actions */}
                    <div className="ai-cc-actions-group">
                        <div className="ai-cc-actions-group-label">Quick Actions</div>
                        <div className="ai-cc-actions-buttons">
                            {actions.map(action => (
                                <Button
                                    key={action.key}
                                    variant="ghost"
                                    size="sm"
                                    leftIcon={loading === action.key ? 'Loader2' : action.icon}
                                    onClick={() => onAction(action.key)}
                                    disabled={disabled || loading}
                                    className={loading === action.key ? 'loading' : ''}
                                >
                                    {action.label}
                                </Button>
                            ))}
                        </div>
                    </div>

                    {/* Evaluation Actions */}
                    {evalActions.length > 0 && (
                        <div className="ai-cc-actions-group">
                            <div className="ai-cc-actions-group-label">Evaluations</div>
                            <div className="ai-cc-actions-buttons">
                                {evalActions.map(action => (
                                    <Button
                                        key={action.key}
                                        variant="ghost"
                                        size="sm"
                                        leftIcon={loading === action.key ? 'Loader2' : action.icon}
                                        onClick={() => onAction(action.key)}
                                        disabled={disabled || loading}
                                        className={loading === action.key ? 'loading' : ''}
                                    >
                                        {action.label}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
