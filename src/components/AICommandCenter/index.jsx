/**
 * AICommandCenter - Unified AI section for athlete profiles
 *
 * Consolidates: Quick Actions, Summary, Score Cards into one polished component.
 * Features:
 * - Status header with profile completeness
 * - Score cards row
 * - AI summary with strengths/gaps
 * - Smart primary action based on profile state
 * - Action menu for secondary AI actions
 */
import { useState, useMemo } from 'react'
import { Card, Icon, Button } from '../ui'
import { ScoreCardFull } from '../ScoreCard'
import { getProfileReadiness, generateDataHash } from '../../lib/scoringService'
import { generateQuickSummary, saveAthleteSummary } from '../../lib/summaryService'
import { callGemini } from '../../lib/geminiClient'
import { createAthleteContext } from '../../lib/athleteContext'
import { AI_PROMPTS } from '../../lib/promptTemplates'
import { StatusHeader } from './StatusHeader'
import { ActionMenu } from './ActionMenu'
import { OutputModal } from './OutputModal'

export function AICommandCenter({ athlete, academics, onUpdate }) {
    // Summary state
    const [summary, setSummary] = useState(() => {
        if (athlete.ai_quick_summary) {
            return {
                summary: athlete.ai_quick_summary,
                strengths: athlete.ai_summary_strengths || [],
                gaps: athlete.ai_summary_gaps || []
            }
        }
        return null
    })
    const [summaryLoading, setSummaryLoading] = useState(false)

    // Action output state
    const [actionOutput, setActionOutput] = useState(null)
    const [actionLoading, setActionLoading] = useState(null)

    // Compute profile readiness
    const readiness = useMemo(() => getProfileReadiness(athlete), [athlete])
    const currentHash = useMemo(() => generateDataHash(athlete), [athlete])
    const isSummaryStale = athlete.ai_summary_data_hash !== currentHash && athlete.ai_quick_summary

    // Determine smart primary action based on profile state
    const primaryAction = useMemo(() => {
        if (!summary) {
            return { key: 'generateSummary', label: 'Generate AI Overview', icon: 'Sparkles' }
        }
        if (isSummaryStale) {
            return { key: 'refreshSummary', label: 'Refresh Overview', icon: 'RefreshCw' }
        }
        if (readiness.missingCritical.length > 2) {
            return { key: 'checklist', label: `Review ${readiness.missingCritical.length} Missing Fields`, icon: 'ClipboardList' }
        }
        if (readiness.isReady) {
            return { key: 'draftEmail', label: 'Draft Coach Email', icon: 'Mail' }
        }
        return { key: 'checklist', label: 'Generate Checklist', icon: 'ClipboardList' }
    }, [summary, isSummaryStale, readiness])

    // Generate or refresh summary
    const handleGenerateSummary = async () => {
        setSummaryLoading(true)
        try {
            const result = await generateQuickSummary(athlete, academics)
            setSummary(result)

            // Save to Supabase
            const updates = await saveAthleteSummary(athlete.id, result, currentHash)
            if (onUpdate) {
                onUpdate({ ...athlete, ...updates })
            }
        } catch (err) {
            console.error('Failed to generate summary:', err)
        } finally {
            setSummaryLoading(false)
        }
    }

    // Handle primary action click
    const handlePrimaryAction = async () => {
        if (primaryAction.key === 'generateSummary' || primaryAction.key === 'refreshSummary') {
            await handleGenerateSummary()
        } else {
            // Route to action
            await handleAction(primaryAction.key === 'checklist' ? 'missingDataChecklist' : primaryAction.key)
        }
    }

    // Execute an AI action
    const handleAction = async (actionKey) => {
        const action = AI_PROMPTS[actionKey]
        if (!action) return

        setActionLoading(actionKey)
        try {
            const context = createAthleteContext(athlete, academics)
            const result = await callGemini(action.prompt, context, {
                temperature: action.temperature,
                maxTokens: action.maxTokens
            })
            setActionOutput({
                key: actionKey,
                title: action.label,
                content: result
            })
        } catch (err) {
            console.error('AI action error:', err)
        } finally {
            setActionLoading(null)
        }
    }

    // Regenerate current action
    const handleRegenerate = async () => {
        if (actionOutput?.key) {
            await handleAction(actionOutput.key)
        }
    }

    const hasApiKey = !!import.meta.env.VITE_GEMINI_API_KEY

    return (
        <Card className="ai-command-center">
            {/* Status Header */}
            <StatusHeader
                readiness={readiness}
                hasSummary={!!summary}
                isSummaryStale={isSummaryStale}
            />

            {/* Score Cards */}
            <div className="ai-cc-scores">
                <ScoreCardFull athlete={athlete} />
            </div>

            {/* AI Summary */}
            {summary && (
                <div className="ai-cc-summary">
                    <p className="ai-cc-summary-text">{summary.summary}</p>

                    <div className="ai-cc-tags">
                        {summary.strengths?.length > 0 && (
                            <div className="ai-cc-tag-group strengths">
                                <Icon name="ThumbsUp" size="sm" />
                                {summary.strengths.map((s, i) => (
                                    <span key={i} className="ai-cc-tag">{s}</span>
                                ))}
                            </div>
                        )}
                        {summary.gaps?.length > 0 && (
                            <div className="ai-cc-tag-group gaps">
                                <Icon name="AlertCircle" size="sm" />
                                {summary.gaps.map((g, i) => (
                                    <span key={i} className="ai-cc-tag">{g}</span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Smart Primary Action */}
            <div className="ai-cc-primary-action">
                <Button
                    variant="primary"
                    size="lg"
                    leftIcon={summaryLoading ? 'Loader2' : primaryAction.icon}
                    onClick={handlePrimaryAction}
                    disabled={!hasApiKey || summaryLoading || actionLoading}
                    className={summaryLoading ? 'loading' : ''}
                >
                    {summaryLoading ? 'Analyzing...' : primaryAction.label}
                </Button>
            </div>

            {/* Action Menu */}
            <ActionMenu
                onAction={handleAction}
                loading={actionLoading}
                disabled={!hasApiKey}
            />

            {/* API Key Warning */}
            {!hasApiKey && (
                <div className="ai-cc-warning">
                    <Icon name="AlertTriangle" size="sm" />
                    <span>Add VITE_GEMINI_API_KEY to enable AI features</span>
                </div>
            )}

            {/* Output Modal */}
            {actionOutput && (
                <OutputModal
                    title={actionOutput.title}
                    content={actionOutput.content}
                    onClose={() => setActionOutput(null)}
                    onRegenerate={handleRegenerate}
                    isRegenerating={!!actionLoading}
                />
            )}
        </Card>
    )
}
