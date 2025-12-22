import { useState } from 'react'
import { getAthletes } from '../lib/supabase'

const SUGGESTIONS = [
    "Who's ready to promote?",
    "Athletes needing follow-up",
    "Pipeline summary",
    "Find D1 candidates",
]

export function AIAssistant() {
    const [messages, setMessages] = useState([
        { role: 'assistant', content: 'Hi! I can help you analyze your athletes. Ask me anything or try a suggestion below.' }
    ])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY

    const sendMessage = async (text) => {
        if (!text.trim()) return

        const userMessage = { role: 'user', content: text }
        setMessages(prev => [...prev, userMessage])
        setInput('')
        setLoading(true)

        try {
            // Fetch athlete data for context
            const athletes = await getAthletes()

            // Create context summary
            const context = createContext(athletes)

            if (!apiKey) {
                // No API key - provide basic analysis
                const response = await generateLocalResponse(text, athletes)
                setMessages(prev => [...prev, { role: 'assistant', content: response }])
            } else {
                // Use Gemini API
                const response = await callGemini(text, context)
                setMessages(prev => [...prev, { role: 'assistant', content: response }])
            }
        } catch (error) {
            console.error('AI error:', error)
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: 'Sorry, I encountered an error. Please try again.'
            }])
        } finally {
            setLoading(false)
        }
    }

    const createContext = (athletes) => {
        const stats = {
            total: athletes.length,
            bySport: {},
            byStatus: {},
            readyToPromote: athletes.filter(a => a.process_status?.includes('ready')),
            needsAttention: athletes.filter(a =>
                a.process_status?.includes('building') ||
                a.process_status?.includes('new')
            )
        }

        athletes.forEach(a => {
            stats.bySport[a.sport] = (stats.bySport[a.sport] || 0) + 1
            stats.byStatus[a.process_status] = (stats.byStatus[a.process_status] || 0) + 1
        })

        return `
You are an AI assistant for Athletes USA, a sports recruiting agency.

Current Database Summary:
- Total Athletes: ${stats.total}
- By Sport: ${Object.entries(stats.bySport).map(([k, v]) => `${k}: ${v}`).join(', ')}
- By Status: ${Object.entries(stats.byStatus).map(([k, v]) => `${k}: ${v}`).join(', ')}

Ready to Promote (${stats.readyToPromote.length}):
${stats.readyToPromote.slice(0, 10).map(a => `- ${a.first_name} ${a.last_name} (${a.sport}, ${a.position_primary})`).join('\n')}

Provide helpful, concise insights about the athletes. Be specific with names when relevant.
`
    }

    const callGemini = async (text, context) => {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: `${context}\n\nUser question: ${text}` }]
                    }],
                    generationConfig: {
                        maxOutputTokens: 500,
                        temperature: 0.7
                    }
                })
            }
        )

        const data = await response.json()

        if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
            return data.candidates[0].content.parts[0].text
        }

        throw new Error('No response from Gemini')
    }

    const generateLocalResponse = async (text, athletes) => {
        const query = text.toLowerCase()

        if (query.includes('ready') || query.includes('promote')) {
            const ready = athletes.filter(a => a.process_status?.includes('ready'))
            return `📊 **${ready.length} athletes ready to promote:**\n\n${ready.slice(0, 5).map(a =>
                `• **${a.first_name} ${a.last_name}** - ${a.sport}, ${a.position_primary || 'N/A'}`
            ).join('\n')}\n\n${ready.length > 5 ? `...and ${ready.length - 5} more` : ''}`
        }

        if (query.includes('summary') || query.includes('pipeline')) {
            const byStatus = {}
            athletes.forEach(a => {
                byStatus[a.process_status] = (byStatus[a.process_status] || 0) + 1
            })
            return `📊 **Pipeline Summary (${athletes.length} total):**\n\n${Object.entries(byStatus).map(([status, count]) =>
                `• ${status}: **${count}** athletes`
            ).join('\n')}`
        }

        if (query.includes('follow') || query.includes('attention')) {
            const needs = athletes.filter(a =>
                a.process_status?.includes('building') ||
                a.process_status === 'new' ||
                a.process_status?.includes('indec')
            )
            return `⚠️ **${needs.length} athletes need attention:**\n\n${needs.slice(0, 5).map(a =>
                `• **${a.first_name} ${a.last_name}** - ${a.process_status}`
            ).join('\n')}`
        }

        if (query.includes('d1') || query.includes('division 1')) {
            const ready = athletes.filter(a => a.process_status?.includes('ready'))
            return `🏆 **Potential D1 Candidates:**\n\n${ready.slice(0, 5).map(a =>
                `• **${a.first_name} ${a.last_name}** - ${a.sport}, ${a.position_primary || 'N/A'}`
            ).join('\n')}\n\n*Note: Add your Gemini API key for more detailed analysis.*`
        }

        return `I found **${athletes.length}** athletes in your database.\n\nTry asking:\n• "Who's ready to promote?"\n• "Pipeline summary"\n• "Athletes needing follow-up"\n\n*💡 Add your Gemini API key in .env for AI-powered insights!*`
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            sendMessage(input)
        }
    }

    return (
        <div className="ai-panel">
            <div className="ai-header">
                <span>🤖</span>
                <h2>AI Assistant</h2>
                {!apiKey && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>(Basic mode)</span>}
            </div>

            <div className="ai-messages">
                {messages.map((msg, i) => (
                    <div key={i} className={`ai-message ${msg.role}`}>
                        {msg.content.split('\n').map((line, j) => (
                            <span key={j}>
                                {line.replace(/\*\*(.*?)\*\*/g, (_, text) => text)}
                                {j < msg.content.split('\n').length - 1 && <br />}
                            </span>
                        ))}
                    </div>
                ))}
                {loading && (
                    <div className="ai-message assistant">
                        <div className="spinner" style={{ width: 16, height: 16 }}></div>
                    </div>
                )}
            </div>

            <div className="ai-input-container">
                <textarea
                    className="ai-input"
                    placeholder="Ask about your athletes..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={2}
                />
                <div className="ai-suggestions">
                    {SUGGESTIONS.map(suggestion => (
                        <button
                            key={suggestion}
                            className="ai-suggestion"
                            onClick={() => sendMessage(suggestion)}
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}
