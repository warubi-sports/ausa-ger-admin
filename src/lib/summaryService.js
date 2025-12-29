/**
 * Summary Service
 *
 * Generates AI summaries for athletes using Gemini.
 * Handles caching and saving to Supabase.
 */
import { supabase } from './supabaseClient'
import { callGemini } from './geminiClient'
import { createAthleteContext } from './athleteContext'

/**
 * Prompt template for quick summaries
 */
const QUICK_SUMMARY_PROMPT = `You are an AI assistant for Athletes USA, a sports recruiting agency.

Generate a concise athlete brief for internal use. This should help the team quickly understand the athlete and pitch them to coaches.

OUTPUT FORMAT (JSON only, no markdown):
{
    "summary": "2-3 sentence summary suitable for sharing with coaches. Focus on position, level, key stats, and what makes them stand out.",
    "strengths": ["strength1", "strength2", "strength3"],
    "gaps": ["gap1", "gap2"]
}

RULES:
- Summary should be professional and positive but honest
- Strengths: 2-4 concrete strengths (e.g., "D2-level speed", "3.5 GPA", "Game footage available")
- Gaps: 1-3 missing or weak areas (e.g., "No SAT score", "Low budget", "Needs video")
- If data is missing, note it in gaps
- Keep strengths and gaps SHORT (2-4 words each)
- Return ONLY valid JSON, no explanation

ATHLETE DATA:
`

/**
 * Generate a quick summary for an athlete
 */
export async function generateQuickSummary(athlete, academics = null) {
    const athleteContext = createAthleteContext(athlete, academics)

    try {
        const text = await callGemini(QUICK_SUMMARY_PROMPT, athleteContext, {
            temperature: 0.4,
            maxTokens: 1000
        })

        // callGemini returns text directly, parse as JSON
        // Extract JSON from response (handle markdown code blocks)
        let jsonStr = text || ''
        if (text.includes('```json')) {
            jsonStr = text.split('```json')[1].split('```')[0].trim()
        } else if (text.includes('```')) {
            jsonStr = text.split('```')[1].split('```')[0].trim()
        }

        // Try to parse JSON, with fallback for truncated responses
        try {
            const parsed = JSON.parse(jsonStr)
            return {
                summary: parsed.summary || '',
                strengths: parsed.strengths || [],
                gaps: parsed.gaps || []
            }
        } catch (parseError) {
            // If JSON is truncated, try to extract what we can
            console.warn('JSON parse failed, attempting recovery:', parseError.message)

            // Try to extract summary from partial JSON
            const summaryMatch = jsonStr.match(/"summary"\s*:\s*"([^"]+)"/)
            const summary = summaryMatch ? summaryMatch[1] : 'Unable to generate summary'

            // Try to extract strengths array
            const strengthsMatch = jsonStr.match(/"strengths"\s*:\s*\[([^\]]*)\]/)
            let strengths = []
            if (strengthsMatch) {
                strengths = strengthsMatch[1].match(/"([^"]+)"/g)?.map(s => s.replace(/"/g, '')) || []
            }

            return { summary, strengths, gaps: ['Profile data incomplete'] }
        }
    } catch (error) {
        console.error('Failed to generate summary:', error)
        throw error
    }
}

/**
 * Save athlete summary to Supabase
 * @param {string} athleteId - Athlete ID
 * @param {object} result - Summary result { summary, strengths, gaps }
 * @param {string} dataHash - Current data hash for cache invalidation
 */
export async function saveAthleteSummary(athleteId, result, dataHash) {
    const updates = {
        ai_quick_summary: result.summary,
        ai_summary_strengths: result.strengths,
        ai_summary_gaps: result.gaps,
        ai_summary_generated_at: new Date().toISOString(),
        ai_summary_data_hash: dataHash
    }

    const { error } = await supabase
        .from('athletes')
        .update(updates)
        .eq('id', athleteId)

    if (error) {
        console.error('Failed to save summary:', error)
        throw error
    }

    return updates
}

/**
 * Check if an athlete's summary needs refresh
 * Returns true if hash mismatch or no summary exists
 */
export function needsSummaryRefresh(athlete, currentHash) {
    if (!athlete.ai_quick_summary) return true
    if (!athlete.ai_summary_data_hash) return true
    return athlete.ai_summary_data_hash !== currentHash
}
