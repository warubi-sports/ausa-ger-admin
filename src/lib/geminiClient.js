/**
 * Gemini Client
 *
 * API wrapper for Google Gemini AI calls via Edge Function.
 * API key is stored server-side for security.
 */
import { supabase } from './supabaseClient'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

/**
 * Call Gemini AI via secure Edge Function
 * @param {string} prompt - The prompt to send
 * @param {string} context - Context/system prompt
 * @param {object} options - Generation options (temperature, maxTokens, timeout)
 * @returns {Promise<string>} - Generated text response
 */
export async function callGemini(prompt, context, options = {}) {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) {
        throw new Error('You must be logged in to use AI features')
    }

    // Default 30 second timeout, can be overridden via options
    const timeoutMs = options.timeout || 30000
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    try {
        const response = await fetch(
            `${SUPABASE_URL}/functions/v1/ai-generate`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ prompt, context, options }),
                signal: controller.signal
            }
        )

        clearTimeout(timeoutId)

        const data = await response.json()

        if (!data.success) {
            throw new Error(data.error || 'AI generation failed')
        }

        return data.text
    } catch (error) {
        clearTimeout(timeoutId)
        if (error.name === 'AbortError') {
            throw new Error('AI request timed out. Please try again.')
        }
        throw error
    }
}

/**
 * Check if AI features are available
 * API key is stored server-side in Edge Function secrets
 */
export function hasApiKey() {
    return true
}
