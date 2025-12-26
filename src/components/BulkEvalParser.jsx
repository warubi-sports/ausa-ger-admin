/**
 * BulkEvalParser - Batch extract structured data from eval notes
 *
 * Scans all athletes with eval_notes and extracts SAT, TOEFL, GPA, etc.
 * Shows preview before applying updates.
 */
import { useState } from 'react'
import { Icon } from './ui'
import { useAthletes, useUpdateAthlete } from '../lib/athleteQueries'
import { bulkParseAthletes, getBulkParseSummary, FIELD_LABELS } from '../lib/evalParser'

export function BulkEvalParser() {
    const { data: athletes = [] } = useAthletes({})
    const updateMutation = useUpdateAthlete()

    const [isOpen, setIsOpen] = useState(false)
    const [results, setResults] = useState(null)
    const [summary, setSummary] = useState(null)
    const [applying, setApplying] = useState(false)
    const [progress, setProgress] = useState({ current: 0, total: 0 })
    const [applied, setApplied] = useState(false)

    const handleScan = () => {
        const parseResults = bulkParseAthletes(athletes)
        const parseSummary = getBulkParseSummary(parseResults)
        setResults(parseResults)
        setSummary(parseSummary)
        setApplied(false)
    }

    const handleApply = async () => {
        if (!results?.length) return

        setApplying(true)
        setProgress({ current: 0, total: results.length })

        try {
            for (let i = 0; i < results.length; i++) {
                const r = results[i]
                await updateMutation.mutateAsync({
                    id: r.id,
                    updates: r.updatable
                })
                setProgress({ current: i + 1, total: results.length })
            }
            setApplied(true)
        } catch (err) {
            console.error('Bulk apply failed:', err)
        } finally {
            setApplying(false)
        }
    }

    const handleClose = () => {
        setIsOpen(false)
        setResults(null)
        setSummary(null)
        setApplied(false)
    }

    if (!isOpen) {
        return (
            <button
                className="bulk-parser-trigger"
                onClick={() => setIsOpen(true)}
                title="Bulk extract SAT, TOEFL, GPA from eval notes"
            >
                <Icon name="Wand2" size="sm" />
                Bulk Parse Notes
            </button>
        )
    }

    return (
        <div className="bulk-parser-modal">
            <div className="bulk-parser-content">
                <div className="bulk-parser-header">
                    <h3>
                        <Icon name="Sparkles" size="sm" />
                        Bulk Eval Parser
                    </h3>
                    <button className="close-btn" onClick={handleClose}>
                        <Icon name="X" size="sm" />
                    </button>
                </div>

                {!results ? (
                    <div className="bulk-parser-intro">
                        <p>
                            Scan all athletes with eval_notes and extract structured data
                            (SAT, TOEFL, GPA, Major, Budget, Height).
                        </p>
                        <p className="note">
                            Only empty fields will be populated. Existing values are preserved.
                        </p>
                        <button className="scan-btn" onClick={handleScan}>
                            <Icon name="Search" size="sm" />
                            Scan {athletes.length} Athletes
                        </button>
                    </div>
                ) : (
                    <div className="bulk-parser-results">
                        <div className="summary-box">
                            <div className="stat">
                                <span className="number">{summary.totalAthletes}</span>
                                <span className="label">Athletes with extractable data</span>
                            </div>
                            <div className="stat">
                                <span className="number">{summary.totalFields}</span>
                                <span className="label">Total fields to populate</span>
                            </div>
                        </div>

                        <div className="field-breakdown">
                            {Object.entries(summary.fieldCounts).map(([field, count]) => (
                                count > 0 && (
                                    <div key={field} className="field-count">
                                        <span className="field-name">{FIELD_LABELS[field]}</span>
                                        <span className="count">{count}</span>
                                    </div>
                                )
                            ))}
                        </div>

                        {results.length > 0 && (
                            <div className="preview-list">
                                <h4>Preview (first 10)</h4>
                                {results.slice(0, 10).map(r => (
                                    <div key={r.id} className="preview-item">
                                        <span className="athlete-name">{r.name}</span>
                                        <span className="fields">
                                            {Object.entries(r.updatable).map(([k, v]) => (
                                                <span key={k} className="field-chip">
                                                    {FIELD_LABELS[k]}: {typeof v === 'number' ? v : v.slice(0, 20)}
                                                </span>
                                            ))}
                                        </span>
                                    </div>
                                ))}
                                {results.length > 10 && (
                                    <p className="more">...and {results.length - 10} more</p>
                                )}
                            </div>
                        )}

                        {applying && (
                            <div className="progress-bar">
                                <div
                                    className="progress-fill"
                                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                                />
                                <span>{progress.current} / {progress.total}</span>
                            </div>
                        )}

                        {applied && (
                            <div className="success-message">
                                <Icon name="Check" size="sm" />
                                Successfully updated {results.length} athletes!
                            </div>
                        )}

                        <div className="bulk-parser-actions">
                            <button className="cancel-btn" onClick={handleClose} disabled={applying}>
                                {applied ? 'Close' : 'Cancel'}
                            </button>
                            {!applied && results.length > 0 && (
                                <button
                                    className="apply-btn"
                                    onClick={handleApply}
                                    disabled={applying}
                                >
                                    <Icon name="Check" size="sm" />
                                    {applying
                                        ? `Applying... ${progress.current}/${progress.total}`
                                        : `Apply to ${results.length} Athletes`}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
