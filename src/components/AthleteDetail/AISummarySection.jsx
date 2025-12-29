/**
 * AISummarySection - AI-powered athlete overview
 *
 * Displays score cards and AI-generated summary with strengths/gaps.
 * Uses hybrid caching: generates on first view, caches in Supabase.
 */
import { useState, useEffect, useMemo } from 'react'
import { ScoreCardFull } from '../ScoreCard'
import { generateQuickSummary, saveAthleteSummary } from '../../lib/summaryService'
import { generateDataHash } from '../../lib/scoringService'
import { Button, Icon } from '../ui'

export function AISummarySection({ athlete, onUpdate }) {
    const [summary, setSummary] = useState(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState(null)

    // Check if cached summary is still valid
    const currentHash = useMemo(() => generateDataHash(athlete), [athlete])
    const isCacheValid = athlete.ai_summary_data_hash === currentHash && athlete.ai_quick_summary

    // Load cached summary on mount
    useEffect(() => {
        if (isCacheValid) {
            setSummary({
                summary: athlete.ai_quick_summary,
                strengths: athlete.ai_summary_strengths || [],
                gaps: athlete.ai_summary_gaps || []
            })
        }
    }, [athlete.id, isCacheValid])

    // Generate or regenerate summary
    const handleGenerate = async () => {
        setIsLoading(true)
        setError(null)

        try {
            const result = await generateQuickSummary(athlete)
            setSummary(result)

            // Save to Supabase
            const updates = await saveAthleteSummary(athlete.id, result, currentHash)

            // Notify parent of update
            if (onUpdate) {
                onUpdate({ ...athlete, ...updates })
            }
        } catch (err) {
            console.error('Failed to generate summary:', err)
            setError('Failed to generate summary. Please try again.')
        } finally {
            setIsLoading(false)
        }
    }

    const hasApiKey = !!import.meta.env.VITE_GEMINI_API_KEY

    return (
        <div className="ai-summary-section">
            <div className="section-header">
                <h4>
                    <Icon name="Sparkles" size="sm" />
                    AI Overview
                </h4>
                {summary && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleGenerate}
                        disabled={isLoading || !hasApiKey}
                        leftIcon={isLoading ? 'Loader2' : 'RefreshCw'}
                        title="Regenerate summary"
                    >
                        Refresh
                    </Button>
                )}
            </div>

            {/* Score Cards */}
            <ScoreCardFull athlete={athlete} />

            {/* Summary Content */}
            <div className="summary-content">
                {!summary && !isLoading && (
                    <div className="summary-empty">
                        <p>Generate an AI overview to see strengths, gaps, and a quick pitch for coaches.</p>
                        <Button
                            variant="primary"
                            onClick={handleGenerate}
                            disabled={isLoading || !hasApiKey}
                            leftIcon={isLoading ? 'Loader2' : 'Sparkles'}
                        >
                            {isLoading ? 'Generating...' : 'Generate Overview'}
                        </Button>
                        {!hasApiKey && (
                            <p className="text-muted">API key required for AI features</p>
                        )}
                    </div>
                )}

                {isLoading && (
                    <div className="summary-loading">
                        <Icon name="Loader2" className="spin" />
                        <span>Analyzing athlete profile...</span>
                    </div>
                )}

                {error && (
                    <div className="summary-error">
                        <Icon name="AlertTriangle" color="warning" />
                        <span>{error}</span>
                    </div>
                )}

                {summary && !isLoading && (
                    <>
                        {/* Quick Summary */}
                        <div className="summary-text">
                            <p>{summary.summary}</p>
                        </div>

                        {/* Strengths */}
                        {summary.strengths?.length > 0 && (
                            <div className="summary-list strengths">
                                <h5>
                                    <Icon name="ThumbsUp" size="sm" />
                                    Strengths
                                </h5>
                                <ul>
                                    {summary.strengths.map((s, i) => (
                                        <li key={i}>{s}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Gaps */}
                        {summary.gaps?.length > 0 && (
                            <div className="summary-list gaps">
                                <h5>
                                    <Icon name="AlertCircle" size="sm" />
                                    Needs Attention
                                </h5>
                                <ul>
                                    {summary.gaps.map((g, i) => (
                                        <li key={i}>{g}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Cache info */}
                        {athlete.ai_summary_generated_at && (
                            <div className="summary-meta">
                                <span>
                                    Last updated: {new Date(athlete.ai_summary_generated_at).toLocaleDateString()}
                                </span>
                                {!isCacheValid && (
                                    <span className="cache-stale">
                                        <Icon name="AlertTriangle" size="sm" />
                                        Profile changed - consider refreshing
                                    </span>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
