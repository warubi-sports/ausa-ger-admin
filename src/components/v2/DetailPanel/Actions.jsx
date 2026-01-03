/**
 * Action Components for DetailPanel
 * SmartPrimaryAction, AIActionMenu
 */

import { useState, memo } from 'react'
import { Icon } from '../../ui'
import { AI_PROMPTS } from '../../../lib/promptTemplates'

/**
 * Smart Primary Action - Context-aware next step button
 */
export const SmartPrimaryAction = memo(function SmartPrimaryAction({
  athlete,
  scores,
  hasSummary,
  isSummaryStale,
  onGenerateSummary,
  onAction,
  summaryLoading,
  actionLoading
}) {
  const readiness = scores.profile

  const primaryAction = (() => {
    if (!hasSummary) {
      return { key: 'generateSummary', label: 'Generate AI Overview', icon: 'Sparkles' }
    }
    if (isSummaryStale) {
      return { key: 'refreshSummary', label: 'Refresh Overview', icon: 'RefreshCw' }
    }
    if (readiness.missingCritical?.length > 2) {
      return { key: 'missingDataChecklist', label: `Review ${readiness.missingCritical.length} Missing Fields`, icon: 'ClipboardList' }
    }
    if (readiness.level === 'ready') {
      return { key: 'draftEmail', label: 'Draft Coach Email', icon: 'Mail' }
    }
    return { key: 'missingDataChecklist', label: 'Generate Checklist', icon: 'ClipboardList' }
  })()

  const isLoading = summaryLoading || actionLoading
  const hasApiKey = !!import.meta.env.VITE_GEMINI_API_KEY

  const handleClick = () => {
    if (primaryAction.key === 'generateSummary' || primaryAction.key === 'refreshSummary') {
      onGenerateSummary()
    } else {
      onAction(primaryAction.key)
    }
  }

  if (!hasApiKey) return null

  return (
    <div className="smart-primary-action">
      <button
        className={`primary-action-btn ${isLoading ? 'loading' : ''}`}
        onClick={handleClick}
        disabled={isLoading}
      >
        <Icon name={isLoading ? 'Loader2' : primaryAction.icon} size="sm" />
        <span>{isLoading ? 'Processing...' : primaryAction.label}</span>
      </button>
    </div>
  )
})

/**
 * AI Action Menu - Secondary AI actions
 */
export const AIActionMenu = memo(function AIActionMenu({ onAction, loading, disabled }) {
  const [expanded, setExpanded] = useState(false)

  const actions = Object.entries(AI_PROMPTS)
    .filter(([key, action]) => !action.hidden && !action.isEval && key !== 'smartSearch')
    .slice(0, 4)
    .map(([key, action]) => ({
      key,
      label: action.label,
      icon: action.icon || (key === 'draftEmail' ? 'Mail' : key === 'missingDataChecklist' ? 'ClipboardList' : 'Zap')
    }))

  if (actions.length === 0) return null

  return (
    <div className="ai-action-menu">
      <button
        className="ai-action-menu-toggle"
        onClick={() => setExpanded(!expanded)}
      >
        <Icon name="Wand2" size="xs" />
        <span>AI Actions</span>
        <Icon name={expanded ? 'ChevronUp' : 'ChevronDown'} size="xs" />
      </button>

      {expanded && (
        <div className="ai-action-menu-items">
          {actions.map(action => (
            <button
              key={action.key}
              className={`ai-action-item ${loading === action.key ? 'loading' : ''}`}
              onClick={() => onAction(action.key)}
              disabled={disabled || loading}
            >
              <Icon name={loading === action.key ? 'Loader2' : action.icon} size="xs" />
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
})
