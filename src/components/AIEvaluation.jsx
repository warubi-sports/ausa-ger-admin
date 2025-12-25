import { useState } from 'react'
import { callGemini, createAthleteContext, AI_PROMPTS, hasApiKey } from '../lib/ai'
import { supabase } from '../lib/supabase'
import { useToast } from './ui'

// AI Evaluation panel with generate → review → save flow
export function AIEvaluation({ athlete, academics, onUpdate }) {
    const { toast } = useToast()
    const [mode, setMode] = useState('coach') // 'coach' or 'internal'
    const [loading, setLoading] = useState(false)
    const [evaluation, setEvaluation] = useState(athlete.eval_ai_text || '')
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
            const { error } = await supabase
                .from('athletes')
                .update({
                    eval_ai_text: evaluation,
                    updated_at: new Date().toISOString()
                })
                .eq('id', athlete.id)

            if (error) throw error

            setSaved(true)
            if (onUpdate) {
                onUpdate({ ...athlete, eval_ai_text: evaluation })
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
            {!isGenerated && athlete.eval_ai_text && (
                <div className="existing-eval">
                    <span className="existing-label">📄 Saved Evaluation:</span>
                    <div className="eval-content saved">
                        {athlete.eval_ai_text}
                    </div>
                </div>
            )}
        </div>
    )
}
