/**
 * Expandable Athlete Summary
 *
 * Shows AI-generated summary with strengths, gaps, and quick actions.
 * Uses hybrid caching: generates on first view, caches in Supabase.
 */
import { useState, useCallback, useMemo } from 'react'
import { ScoreCardFull } from './ScoreCard'
import { generateDataHash } from '../lib/scoringService'
import { generateQuickSummary, saveAthleteSummary } from '../lib/summaryService'
import { Button, Icon, Spinner } from './ui'

/**
 * Expandable summary panel for athlete row
 */
export function ExpandableAthleteSummary({
    athlete,
    isExpanded,
    onToggle,
    onViewDetails,
    onRefreshSummary
}) {
    const [isGenerating, setIsGenerating] = useState(false)
    const [error, setError] = useState(null)

    // Check if cached summary is still valid
    const currentHash = useMemo(() => generateDataHash(athlete), [athlete])
    const isCacheValid = athlete.ai_summary_data_hash === currentHash && athlete.ai_quick_summary

    // Determine if we need to generate
    const needsGeneration = !athlete.ai_quick_summary || !isCacheValid

    /**
     * Generate or regenerate AI summary
     */
    const handleGenerate = useCallback(async () => {
        setIsGenerating(true)
        setError(null)

        try {
            const result = await generateQuickSummary(athlete)

            // Save to Supabase
            await saveAthleteSummary(athlete.id, {
                ai_quick_summary: result.summary,
                ai_summary_strengths: result.strengths,
                ai_summary_gaps: result.gaps,
                ai_summary_generated_at: new Date().toISOString(),
                ai_summary_data_hash: currentHash
            })

            // Refresh parent data
            if (onRefreshSummary) {
                onRefreshSummary()
            }
        } catch (err) {
            console.error('Failed to generate summary:', err)
            setError('Failed to generate summary. Please try again.')
        } finally {
            setIsGenerating(false)
        }
    }, [athlete, currentHash, onRefreshSummary])

    if (!isExpanded) {
        return null
    }

    return (
        <div className="expandable-summary">
            <div className="expandable-summary-content">
                {/* Score Card Section */}
                <div className="summary-scores">
                    <ScoreCardFull athlete={athlete} />
                </div>

                {/* AI Summary Section */}
                <div className="summary-ai">
                    <div className="summary-ai-header">
                        <h4 className="summary-ai-title">
                            <Icon name="Sparkles" size={16} />
                            Quick Brief
                        </h4>
                        {!needsGeneration && (
                            <span className="summary-freshness">
                                Updated {formatTimeAgo(athlete.ai_summary_generated_at)}
                            </span>
                        )}
                    </div>

                    {isGenerating ? (
                        <div className="summary-loading">
                            <Spinner size="sm" />
                            <span>Generating summary...</span>
                        </div>
                    ) : error ? (
                        <div className="summary-error">
                            <span>{error}</span>
                            <Button size="sm" variant="ghost" onClick={handleGenerate}>
                                Retry
                            </Button>
                        </div>
                    ) : needsGeneration ? (
                        <div className="summary-empty">
                            <p>No AI summary generated yet.</p>
                            <Button
                                size="sm"
                                variant="primary"
                                onClick={handleGenerate}
                                icon="Sparkles"
                            >
                                Generate Summary
                            </Button>
                        </div>
                    ) : (
                        <>
                            {/* Quick Summary Text */}
                            <p className="summary-text">{athlete.ai_quick_summary}</p>

                            {/* Strengths */}
                            {athlete.ai_summary_strengths?.length > 0 && (
                                <div className="summary-list strengths">
                                    <span className="list-label">✓ Strengths</span>
                                    <div className="list-chips">
                                        {athlete.ai_summary_strengths.map((s, i) => (
                                            <span key={i} className="chip chip-success">{s}</span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Gaps */}
                            {athlete.ai_summary_gaps?.length > 0 && (
                                <div className="summary-list gaps">
                                    <span className="list-label">⚠ Gaps</span>
                                    <div className="list-chips">
                                        {athlete.ai_summary_gaps.map((g, i) => (
                                            <span key={i} className="chip chip-warning">{g}</span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Regenerate button */}
                            <Button
                                size="xs"
                                variant="ghost"
                                onClick={handleGenerate}
                                className="regenerate-btn"
                                icon="RefreshCw"
                            >
                                Regenerate
                            </Button>
                        </>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="summary-actions">
                    <Button
                        size="sm"
                        variant="secondary"
                        onClick={onViewDetails}
                        icon="Eye"
                    >
                        Full Profile
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(athlete.ai_quick_summary)}
                        icon="Copy"
                        disabled={!athlete.ai_quick_summary}
                    >
                        Copy Brief
                    </Button>
                </div>
            </div>
        </div>
    )
}

/**
 * Format time ago
 */
function formatTimeAgo(dateString) {
    if (!dateString) return ''

    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
}

/**
 * Copy text to clipboard
 */
async function copyToClipboard(text) {
    if (!text) return

    try {
        await navigator.clipboard.writeText(text)
    } catch (err) {
        console.error('Failed to copy:', err)
    }
}

export default ExpandableAthleteSummary
