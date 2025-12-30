/**
 * Batch AI Summary Service
 *
 * Generates AI summaries for multiple athletes with throttling
 * to respect Gemini API rate limits (~60 RPM free tier).
 *
 * Usage:
 *   const athletes = await getAthletesNeedingSummary(5)
 *   await processBatch(athletes, onProgress, onError)
 */

import { supabase } from './supabaseClient'
import { generateQuickSummary, saveAthleteSummary } from './summaryService'

// Delay between API calls (ms) - 1 second to stay under rate limits
const THROTTLE_DELAY = 1000

// localStorage key for progress persistence
const PROGRESS_KEY = 'v3-batch-summary-progress'

/**
 * Get athletes that need AI summaries generated
 * @param {boolean} activeOnly - If true, only return non-placed athletes
 * @param {number} limit - Max athletes to return (for testing)
 * @returns {Promise<Array>} Athletes needing summaries
 */
export async function getAthletesNeedingSummary(activeOnly = false, limit = null) {
  console.log('[BatchSummary] Fetching athletes...', { activeOnly, limit })

  let query = supabase
    .from('athletes')
    .select('*')
    .is('ai_quick_summary', null)
    .order('created_at', { ascending: false })

  // Filter to active athletes only (not placed)
  if (activeOnly) {
    query = query.not('process_status', 'eq', 'Placed')
  }

  // Limit for testing
  if (limit) {
    query = query.limit(limit)
  }

  const { data, error } = await query

  if (error) {
    console.error('[BatchSummary] Error fetching athletes:', error)
    throw error
  }

  console.log('[BatchSummary] Fetched athletes:', data?.length || 0)
  return data || []
}

/**
 * Get count of athletes needing summaries
 * @param {boolean} activeOnly - If true, only count non-placed athletes
 * @returns {Promise<{total: number, active: number}>}
 */
export async function getSummaryStats() {
  console.log('[BatchSummary] Fetching stats...')

  // Run both queries in parallel with timeout
  const timeout = (ms) => new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Query timeout')), ms)
  )

  try {
    const [totalResult, activeResult] = await Promise.race([
      Promise.all([
        supabase
          .from('athletes')
          .select('*', { count: 'exact', head: true })
          .is('ai_quick_summary', null),
        supabase
          .from('athletes')
          .select('*', { count: 'exact', head: true })
          .is('ai_quick_summary', null)
          .not('process_status', 'eq', 'Placed')
      ]),
      timeout(10000) // 10 second timeout
    ])

    if (totalResult.error) throw totalResult.error
    if (activeResult.error) throw activeResult.error

    const stats = {
      total: totalResult.count || 0,
      active: activeResult.count || 0
    }
    console.log('[BatchSummary] Stats loaded:', stats)
    return stats
  } catch (err) {
    console.error('[BatchSummary] Stats query failed:', err)
    throw err
  }
}

/**
 * Process a batch of athletes, generating summaries with throttling
 * @param {Array} athletes - Athletes to process
 * @param {Function} onProgress - Called after each athlete: (current, total, athlete, result)
 * @param {Function} onError - Called on error: (athlete, error)
 * @param {AbortSignal} signal - Optional AbortSignal for cancellation
 * @returns {Promise<{success: number, failed: string[]}>}
 */
export async function processBatch(athletes, onProgress, onError, signal = null) {
  const results = {
    success: 0,
    failed: []
  }

  for (let i = 0; i < athletes.length; i++) {
    // Check for cancellation
    if (signal?.aborted) {
      console.log('Batch processing cancelled')
      break
    }

    const athlete = athletes[i]

    try {
      // Generate summary using existing service
      const result = await generateQuickSummary(athlete)

      // Save to database
      await saveAthleteSummary(athlete.id, result, null)

      results.success++

      // Report progress
      if (onProgress) {
        onProgress(i + 1, athletes.length, athlete, result)
      }
    } catch (error) {
      console.error(`Failed to generate summary for ${athlete.first_name} ${athlete.last_name}:`, error)
      results.failed.push(athlete.athlete_id)

      // Report error
      if (onError) {
        onError(athlete, error)
      }
    }

    // Throttle: wait before next request (except for last one)
    if (i < athletes.length - 1) {
      await sleep(THROTTLE_DELAY)
    }
  }

  return results
}

/**
 * Retry failed athletes from a previous batch
 * @param {string[]} athleteIds - Athlete IDs to retry
 * @param {Function} onProgress - Progress callback
 * @param {Function} onError - Error callback
 * @returns {Promise<{success: number, failed: string[]}>}
 */
export async function retryFailed(athleteIds, onProgress, onError) {
  if (!athleteIds || athleteIds.length === 0) {
    return { success: 0, failed: [] }
  }

  // Fetch athletes by ID
  const { data: athletes, error } = await supabase
    .from('athletes')
    .select('*')
    .in('athlete_id', athleteIds)

  if (error) throw error

  return processBatch(athletes, onProgress, onError)
}

/**
 * Save batch progress to localStorage for resume
 * @param {Object} progress - Progress state to save
 */
export function saveBatchProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({
      ...progress,
      savedAt: new Date().toISOString()
    }))
  } catch (e) {
    console.warn('Failed to save batch progress:', e)
  }
}

/**
 * Load batch progress from localStorage
 * @returns {Object|null} Saved progress or null
 */
export function loadBatchProgress() {
  try {
    const saved = localStorage.getItem(PROGRESS_KEY)
    return saved ? JSON.parse(saved) : null
  } catch (e) {
    console.warn('Failed to load batch progress:', e)
    return null
  }
}

/**
 * Clear batch progress from localStorage
 */
export function clearBatchProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY)
  } catch (e) {
    console.warn('Failed to clear batch progress:', e)
  }
}

// Helper: sleep for ms
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
