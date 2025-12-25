/**
 * Scrape Client
 *
 * Core API client for stats scraping via Edge Function.
 * Handles authentication, source detection, and API calls.
 */
import { supabase } from './supabaseClient'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

/**
 * Detect the source type from a URL
 * @param {string} url - URL to analyze
 * @returns {'fupa'|'transfermarkt'|'college'|'other'}
 */
export function detectSource(url) {
    if (!url) return 'other'
    const lowerUrl = url.toLowerCase()

    if (lowerUrl.includes('fupa.net')) return 'fupa'
    if (lowerUrl.includes('transfermarkt')) return 'transfermarkt'

    // US college athletics sites (Sidearm Sports platform)
    if (lowerUrl.match(/go\w+\.com|athletics\.com|sidearmsports|scarletknights|lipscombsports/i)) {
        return 'college'
    }

    return 'other'
}

/**
 * Check if scraping is available
 * API key is stored server-side in Edge Function secrets
 */
export function hasFirecrawlKey() {
    return true
}

/**
 * Call the stats-scrape Edge Function
 * @param {string} url - URL to scrape
 * @param {'home'|'college'} type - Type of stats to extract
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function scrapeViaEdgeFunction(url, type) {
    try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session?.access_token) {
            return {
                success: false,
                error: 'You must be logged in to use stats scraping'
            }
        }

        const response = await fetch(
            `${SUPABASE_URL}/functions/v1/stats-scrape`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ url, type })
            }
        )

        const result = await response.json()

        if (!result.success) {
            return { success: false, error: result.error || 'Scraping failed' }
        }

        return { success: true, data: result.data }
    } catch (error) {
        console.error('Stats scrape error:', error)
        return { success: false, error: error.message || 'Unknown error occurred' }
    }
}
