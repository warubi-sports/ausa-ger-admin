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
    const context = createAthleteContext(athlete, academics)
    const prompt = QUICK_SUMMARY_PROMPT + context

    try {
        const response = await callGemini(prompt, '', {
            temperature: 0.4,
            maxTokens: 500
        })

        // Parse JSON response
        const text = response?.candidates?.[0]?.content?.parts?.[0]?.text || ''

        // Extract JSON from response (handle markdown code blocks)
        let jsonStr = text
        if (text.includes('```json')) {
            jsonStr = text.split('```json')[1].split('```')[0].trim()
        } else if (text.includes('```')) {
            jsonStr = text.split('```')[1].split('```')[0].trim()
        }

        const parsed = JSON.parse(jsonStr)

        return {
            summary: parsed.summary || '',
            strengths: parsed.strengths || [],
            gaps: parsed.gaps || []
        }
    } catch (error) {
        console.error('Failed to generate summary:', error)
        throw error
    }
}

/**
 * Save athlete summary to Supabase
 */
export async function saveAthleteSummary(athleteId, summaryData) {
    const { error } = await supabase
        .from('athletes')
        .update({
            ai_quick_summary: summaryData.ai_quick_summary,
            ai_summary_strengths: summaryData.ai_summary_strengths,
            ai_summary_gaps: summaryData.ai_summary_gaps,
            ai_summary_generated_at: summaryData.ai_summary_generated_at,
            ai_summary_data_hash: summaryData.ai_summary_data_hash
        })
        .eq('id', athleteId)

    if (error) {
        console.error('Failed to save summary:', error)
        throw error
    }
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
