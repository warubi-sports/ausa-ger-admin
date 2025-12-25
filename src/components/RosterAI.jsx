import { useState, useEffect, useRef } from 'react'
import { callGemini, hasApiKey } from '../lib/geminiClient'
import { getAthletes } from '../lib/athleteService'
import { Button, IconButton, Icon } from './ui'

// Build roster summary for AI context
function buildRosterContext(athletes) {
    // Count by status
    const byStatus = {}
    athletes.forEach(a => {
        const status = a.process_status || 'unknown'
        byStatus[status] = (byStatus[status] || 0) + 1
    })

    // Count by sport
    const bySport = {}
    athletes.forEach(a => {
        const sport = a.sport || 'unknown'
        bySport[sport] = (bySport[sport] || 0) + 1
    })

    // Count by country
    const byCountry = {}
    athletes.forEach(a => {
        const country = a.citizenship_1 || a.citizenship || 'unknown'
        byCountry[country] = (byCountry[country] || 0) + 1
    })

    // Find athletes with missing critical data
    const missingSAT = athletes.filter(a => !a.sat_score).map(a => `${a.first_name} ${a.last_name}`)
    const missingVideo = athletes.filter(a => !a.highlight_video_url).map(a => `${a.first_name} ${a.last_name}`)
    const unresponsive = athletes.filter(a => a.process_status === 'unresponsive').map(a => `${a.first_name} ${a.last_name}`)

    // Ready to promote athletes
    const readyToPromote = athletes
        .filter(a => a.process_status === 'ready to promote')
        .map(a => ({
            name: `${a.first_name} ${a.last_name}`,
            sport: a.sport,
            position: a.position_primary,
            athleticScore: a.athletic_score,
            academicScore: a.academic_score
        }))

    // Top athletes by athletic score
    const topAthletes = [...athletes]
        .filter(a => a.athletic_score)
        .sort((a, b) => (b.athletic_score || 0) - (a.athletic_score || 0))
        .slice(0, 10)
        .map(a => ({
            name: `${a.first_name} ${a.last_name}`,
            sport: a.sport,
            position: a.position_primary,
            athleticScore: a.athletic_score,
            predD1: a.pred_ncaa_d1
        }))

    return `
ROSTER OVERVIEW
═══════════════════════════════════════════════════════════════
Total Athletes: ${athletes.length}

BY STATUS:
${Object.entries(byStatus).map(([s, c]) => `• ${s}: ${c}`).join('\n')}

BY SPORT:
${Object.entries(bySport).map(([s, c]) => `• ${s}: ${c}`).join('\n')}

BY COUNTRY (Top 5):
${Object.entries(byCountry).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s, c]) => `• ${s}: ${c}`).join('\n')}

READY TO PROMOTE (${readyToPromote.length}):
${readyToPromote.slice(0, 10).map(a => `• ${a.name} - ${a.sport} ${a.position} (Athletic: ${a.athleticScore}/10)`).join('\n')}
${readyToPromote.length > 10 ? `...and ${readyToPromote.length - 10} more` : ''}

TOP ATHLETES BY SCORE:
${topAthletes.map(a => `• ${a.name} - ${a.sport} ${a.position} (${a.athleticScore}/10, D1: ${a.predD1 || 'N/A'})`).join('\n')}

MISSING DATA:
• Athletes without SAT: ${missingSAT.length} (${missingSAT.slice(0, 5).join(', ')}${missingSAT.length > 5 ? '...' : ''})
• Athletes without highlight video: ${missingVideo.length}
• Marked unresponsive: ${unresponsive.length} (${unresponsive.join(', ')})
═══════════════════════════════════════════════════════════════
`.trim()
}

// Quick prompts for common questions
const QUICK_PROMPTS = [
    { label: 'Ready to promote', icon: 'Target', query: 'List all athletes who are ready to promote, grouped by sport. Include their position and scores.' },
    { label: 'Missing data', icon: 'FileWarning', query: 'Give me a detailed report of athletes with missing critical data (SAT, videos, evaluations). Prioritize by importance.' },
    { label: 'D1 candidates', icon: 'Trophy', query: 'Who are the best D1 candidates? Rank them by likelihood of D1 placement.' },
    { label: 'Roster summary', icon: 'BarChart3', query: 'Give me a high-level summary of the roster status, key metrics, and priority actions for this week.' },
    { label: 'Unresponsive', icon: 'AlertTriangle', query: 'Which athletes are unresponsive? What should we do about them?' },
    { label: 'Need SAT', icon: 'GraduationCap', query: 'Which athletes are missing SAT scores and are close to being ready to promote?' }
]

export function RosterAI({ isOpen, onClose }) {
    const [query, setQuery] = useState('')
    const [loading, setLoading] = useState(false)
    const [response, setResponse] = useState('')
    const [athletes, setAthletes] = useState([])
    const [rosterContext, setRosterContext] = useState('')
    const inputRef = useRef(null)

    // Load athletes and build context when modal opens
    useEffect(() => {
        if (isOpen) {
            loadRoster()
            inputRef.current?.focus()
        }
    }, [isOpen])

    const loadRoster = async () => {
        try {
            const data = await getAthletes({})
            setAthletes(data)
            setRosterContext(buildRosterContext(data))
        } catch (err) {
            console.error('Failed to load roster:', err)
        }
    }

    const handleAsk = async (questionText) => {
        const q = questionText || query
        if (!q.trim()) return

        setLoading(true)
        setResponse('')

        try {
            const systemPrompt = `You are an AI assistant for Athletes USA, a sports recruiting agency.
You help analyze the athlete roster and answer questions about recruitment.
Be concise and actionable. Use bullet points and clear formatting.
When listing athletes, include their sport and position.

${rosterContext}`

            const result = await callGemini(q, systemPrompt, {
                temperature: 0.5,
                maxTokens: 1500
            })
            setResponse(result)
        } catch (err) {
            setResponse(`Error: ${err.message}`)
        } finally {
            setLoading(false)
        }
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleAsk()
        }
        if (e.key === 'Escape') {
            onClose()
        }
    }

    if (!isOpen) return null

    return (
        <div
            className="roster-ai-overlay"
            onClick={onClose}
            role="presentation"
        >
            <div
                className="roster-ai-modal"
                onClick={e => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="roster-ai-title"
            >
                <div className="roster-ai-header">
                    <Icon name="Sparkles" size="lg" color="amber" />
                    <h3 id="roster-ai-title">Ask AI About Your Roster</h3>
                    <span className="roster-count">
                        <Icon name="Users" size="xs" />
                        {athletes.length} loaded
                    </span>
                    <IconButton
                        icon="X"
                        label="Close"
                        size="md"
                        onClick={onClose}
                    />
                </div>

                {/* Quick Prompts */}
                <div className="quick-prompts">
                    {QUICK_PROMPTS.map((prompt, i) => (
                        <button
                            key={i}
                            className="quick-prompt-btn"
                            onClick={() => {
                                setQuery(prompt.query)
                                handleAsk(prompt.query)
                            }}
                            disabled={loading}
                        >
                            <Icon name={prompt.icon} size="xs" />
                            {prompt.label}
                        </button>
                    ))}
                </div>

                {/* Input */}
                <div className="ai-input-container">
                    <textarea
                        ref={inputRef}
                        className="ai-input"
                        placeholder="Ask anything about your athletes... (Enter to send)"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        rows={2}
                        disabled={loading}
                    />
                    <Button
                        variant="primary"
                        onClick={() => handleAsk()}
                        disabled={loading || !query.trim()}
                        leftIcon={loading ? 'Loader2' : 'Send'}
                        loading={loading}
                    />
                </div>

                {/* Response */}
                {(response || loading) && (
                    <div className="ai-response">
                        {loading ? (
                            <div className="loading-indicator">
                                <Icon name="Loader2" size="sm" className="spinner" color="amber" />
                                Analyzing roster...
                            </div>
                        ) : (
                            <div className="response-content">
                                {response}
                            </div>
                        )}
                    </div>
                )}

                {!hasApiKey() && (
                    <div className="api-warning-bar">
                        <Icon name="AlertTriangle" size="sm" color="warning" />
                        Add VITE_GEMINI_API_KEY to your .env file
                    </div>
                )}
            </div>
        </div>
    )
}
