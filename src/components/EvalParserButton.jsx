/**
 * EvalParserButton - Extract structured data from eval notes
 *
 * Parses free-text eval notes and extracts SAT, TOEFL, GPA, Major, etc.
 * Shows preview of what will be extracted before applying.
 */
import { useState } from 'react'
import { Icon } from './ui'
import { parseEvalNotes, getExtractionSummary, getUpdatableFields, FIELD_LABELS } from '../lib/evalParser'

export function EvalParserButton({ athlete, onUpdate }) {
    const [parsing, setParsing] = useState(false)
    const [result, setResult] = useState(null)
    const [applying, setApplying] = useState(false)

    const handleParse = () => {
        setParsing(true)

        // Parse eval_notes and notes fields
        const parseResult = parseEvalNotes(athlete.eval_notes, athlete.notes)

        // Get only fields that would actually update (not already set)
        const updatableFields = getUpdatableFields(athlete, parseResult.extracted)

        setResult({
            ...parseResult,
            updatable: updatableFields,
            updatableCount: Object.keys(updatableFields).length
        })

        setParsing(false)
    }

    const handleApply = async () => {
        if (!result?.updatableCount) return

        setApplying(true)

        try {
            // Apply each extracted field
            for (const [field, value] of Object.entries(result.updatable)) {
                await onUpdate(field, value)
            }

            // Clear result after successful apply
            setResult(null)
        } catch (error) {
            console.error('Failed to apply parsed values:', error)
        } finally {
            setApplying(false)
        }
    }

    const handleCancel = () => {
        setResult(null)
    }

    // Show parse button if no result
    if (!result) {
        return (
            <button
                className="eval-parser-btn"
                onClick={handleParse}
                disabled={parsing || !athlete.eval_notes}
                title={!athlete.eval_notes ? 'No eval notes to parse' : 'Extract SAT, TOEFL, GPA, Major from notes'}
            >
                <Icon name="Wand2" size="sm" />
                {parsing ? 'Parsing...' : 'Parse Eval Notes'}
            </button>
        )
    }

    // Show results and confirm/cancel
    return (
        <div className="eval-parser-result">
            <div className="eval-parser-header">
                <Icon name="Sparkles" size="sm" color="amber" />
                <span>Extracted Data</span>
            </div>

            {result.updatableCount === 0 ? (
                <div className="eval-parser-empty">
                    {result.foundCount === 0
                        ? 'No structured data found in eval notes'
                        : 'All extracted fields already have values'}
                </div>
            ) : (
                <div className="eval-parser-fields">
                    {Object.entries(result.updatable).map(([field, value]) => (
                        <div key={field} className="eval-parser-field">
                            <span className="field-label">{FIELD_LABELS[field] || field}</span>
                            <span className="field-value">
                                {field === 'budget_min' ? `$${value.toLocaleString()}` : value}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            <div className="eval-parser-actions">
                <button
                    className="eval-parser-cancel"
                    onClick={handleCancel}
                    disabled={applying}
                >
                    Cancel
                </button>
                {result.updatableCount > 0 && (
                    <button
                        className="eval-parser-apply"
                        onClick={handleApply}
                        disabled={applying}
                    >
                        <Icon name="Check" size="sm" />
                        {applying ? 'Applying...' : `Apply ${result.updatableCount} Field${result.updatableCount > 1 ? 's' : ''}`}
                    </button>
                )}
            </div>
        </div>
    )
}
