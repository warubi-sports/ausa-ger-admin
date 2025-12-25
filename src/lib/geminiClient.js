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
 * @param {object} options - Generation options (temperature, maxTokens)
 * @returns {Promise<string>} - Generated text response
 */
export async function callGemini(prompt, context, options = {}) {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) {
        throw new Error('You must be logged in to use AI features')
    }

    const response = await fetch(
        `${SUPABASE_URL}/functions/v1/ai-generate`,
        {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ prompt, context, options })
        }
    )

    const data = await response.json()

    if (!data.success) {
        throw new Error(data.error || 'AI generation failed')
    }

    return data.text
}

/**
 * Check if AI features are available
 * API key is stored server-side in Edge Function secrets
 */
export function hasApiKey() {
    return true
}
