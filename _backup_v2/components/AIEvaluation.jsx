import { useState } from 'react'
import { callGemini, hasApiKey } from '../lib/geminiClient'
import { createAthleteContext } from '../lib/athleteContext'
import { AI_PROMPTS } from '../lib/promptTemplates'
import { updateAthlete } from '../lib/athleteService'
import { useToast } from './ui'

/**
 * Get text evaluation from ai_assessment (handles both object and legacy string formats)
 */
function getEvaluationText(assessment, mode) {
    if (!assessment) return ''
    // Legacy string format
    if (typeof assessment === 'string') return assessment
    // Object format: get mode-specific text
    return mode === 'coach' ? (assessment.coach_text || '') : (assessment.internal_text || '')
}

/**
 * Get display text for existing evaluation
 */
function getExistingText(assessment) {
    if (!assessment) return null
    if (typeof assessment === 'string') return assessment
    // Show coach text first, then internal
    return assessment.coach_text || assessment.internal_text || null
}

// AI Evaluation panel with generate → review → save flow
export function AIEvaluation({ athlete, academics, onUpdate }) {
    const { toast } = useToast()
    const [mode, setMode] = useState('coach') // 'coach' or 'internal'
    const [loading, setLoading] = useState(false)
    const [evaluation, setEvaluation] = useState(() =>
        getEvaluationText(athlete.ai_assessment, 'coach')
    )
    const [isGenerated, setIsGenerated] = useState(false)
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)

    const handleGenerate = async () => {
        if (!hasApiKey()) {
            toast.warning('Please add VITE_GEMINI_API_KEY to your .env file')
            return
        }

        setLoading(true)
        setIsGenerated(false)
        setSaved(false)

        try {
            const context = createAthleteContext(athlete, academics)
            const prompt = mode === 'coach'
                ? AI_PROMPTS.evaluateCoach
                : AI_PROMPTS.evaluateInternal

            const result = await callGemini(prompt.prompt, context, {
                temperature: prompt.temperature,
                maxTokens: 1000
            })

            setEvaluation(result)
            setIsGenerated(true)
        } catch (err) {
            console.error('AI generation failed:', err)
            toast.error('Failed to generate evaluation: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async () => {
        setSaving(true)
        try {
            // Merge with existing assessment object (preserve qualification data from TasksPanel)
            const existingAssessment = typeof athlete.ai_assessment === 'object'
                ? athlete.ai_assessment
                : {}

            const newAssessment = {
                ...existingAssessment,
                [mode === 'coach' ? 'coach_text' : 'internal_text']: evaluation,
                [`${mode}_generated_at`]: new Date().toISOString()
            }

            // Use updateAthlete helper to ensure version logging
            const updated = await updateAthlete(athlete.id, { ai_assessment: newAssessment })

            setSaved(true)
            if (onUpdate) {
                onUpdate(updated)
            }

            // Reset saved indicator after 2s
            setTimeout(() => setSaved(false), 2000)
        } catch (err) {
            console.error('Failed to save evaluation:', err)
            toast.error('Failed to save: ' + err.message)
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="ai-evaluation">
            <div className="eval-header">
                <span className="eval-title">🤖 AI Evaluation</span>
                {!hasApiKey() && (
                    <span className="api-warning">⚠️ Add API Key</span>
                )}
            </div>

            {/* Mode Selector */}
            <div className="eval-modes">
                <button
                    className={`mode-btn ${mode === 'coach' ? 'active' : ''}`}
                    onClick={() => setMode('coach')}
                >
                    ⭐ Coach-Facing
                </button>
                <button
                    className={`mode-btn ${mode === 'internal' ? 'active' : ''}`}
                    onClick={() => setMode('internal')}
                >
                    🔒 Internal
                </button>
            </div>

            {/* Generate Button */}
            <button
                className="generate-btn"
                onClick={handleGenerate}
                disabled={loading || !hasApiKey()}
            >
                {loading ? '⏳ Generating...' : `🤖 Generate ${mode === 'coach' ? 'Coach' : 'Internal'} Evaluation`}
            </button>

            {/* Evaluation Preview */}
            {(evaluation || isGenerated) && (
                <div className="eval-preview">
                    <div className="eval-content">
                        {evaluation || <span className="placeholder">No evaluation yet. Click generate.</span>}
                    </div>

                    {isGenerated && (
                        <div className="eval-actions">
                            <button
                                className="save-btn"
                                onClick={handleSave}
                                disabled={saving}
                            >
                                {saving ? '⏳ Saving...' : saved ? '✅ Saved!' : '💾 Save to Profile'}
                            </button>
                            <button
                                className="regenerate-btn"
                                onClick={handleGenerate}
                                disabled={loading}
                            >
                                🔄 Regenerate
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Existing Evaluation Display */}
            {!isGenerated && getExistingText(athlete.ai_assessment) && (
                <div className="existing-eval">
                    <span className="existing-label">📄 Saved Evaluation:</span>
                    <div className="eval-content saved">
                        {getExistingText(athlete.ai_assessment)}
                    </div>
                </div>
            )}
        </div>
    )
}
