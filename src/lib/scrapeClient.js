/**
 * Scrape Client
 *
 * Core API client for stats scraping via Edge Function.
 * Handles authentication, source detection, retry logic, and API calls.
 */
import { supabase } from './supabaseClient'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

/**
 * Get auth session with timeout protection.
 * Supabase's getSession() can hang forever due to stale navigator.locks.
 * This wrapper ensures we fail fast (10s) instead of hanging indefinitely.
 */
async function getSessionWithTimeout(timeoutMs = 10000) {
    const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Connection slow - please refresh and try again')), timeoutMs)
    )
    const sessionPromise = supabase.auth.getSession()
    return Promise.race([sessionPromise, timeoutPromise])
}

// Retry configuration
const DEFAULT_RETRY_CONFIG = {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 10000,
    backoffMultiplier: 2
}

/**
 * Error types for classification
 */
const ErrorType = {
    RETRYABLE: 'retryable',      // Network errors, timeouts, 5xx
    NON_RETRYABLE: 'non_retryable', // Auth errors, 4xx (except 429)
    RATE_LIMITED: 'rate_limited'    // 429 - needs longer backoff
}

/**
 * Classify error to determine retry strategy
 */
function classifyError(error, statusCode) {
    // Network/connection errors are retryable
    if (error.message?.includes('fetch') ||
        error.message?.includes('network') ||
        error.message?.includes('timeout')) {
        return ErrorType.RETRYABLE
    }

    // Rate limiting needs special handling
    if (statusCode === 429) {
        return ErrorType.RATE_LIMITED
    }

    // Server errors (5xx) are retryable
    if (statusCode >= 500) {
        return ErrorType.RETRYABLE
    }

    // Auth errors (401, 403) are not retryable
    if (statusCode === 401 || statusCode === 403) {
        return ErrorType.NON_RETRYABLE
    }

    // Client errors (4xx) generally not retryable
    if (statusCode >= 400 && statusCode < 500) {
        return ErrorType.NON_RETRYABLE
    }

    // Default: try once more for unknown errors
    return ErrorType.RETRYABLE
}

/**
 * Sleep utility with exponential backoff
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Calculate delay with exponential backoff and jitter
 */
function calculateDelay(attempt, config, isRateLimited = false) {
    // Rate limited errors get longer delays
    const baseDelay = isRateLimited ? config.maxDelayMs : config.initialDelayMs
    const exponentialDelay = baseDelay * Math.pow(config.backoffMultiplier, attempt)
    const cappedDelay = Math.min(exponentialDelay, config.maxDelayMs)

    // Add jitter (±25%) to prevent thundering herd
    const jitter = cappedDelay * 0.25 * (Math.random() * 2 - 1)
    return Math.round(cappedDelay + jitter)
}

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
 * Call the stats-scrape Edge Function with retry logic
 * @param {string} url - URL to scrape
 * @param {'home'|'college'} type - Type of stats to extract
 * @param {object} options - Optional configuration
 * @param {function} options.onRetry - Callback for retry attempts (attempt, delay, error)
 * @returns {Promise<{success: boolean, data?: object, error?: string, attempts?: number}>}
 */
export async function scrapeViaEdgeFunction(url, type, options = {}) {
    const config = { ...DEFAULT_RETRY_CONFIG }
    const { onRetry } = options

    // Get auth session first with timeout (don't retry auth issues)
    // Uses timeout wrapper to prevent infinite hang from stale navigator.locks
    const { data: { session } } = await getSessionWithTimeout(10000)
    if (!session?.access_token) {
        return {
            success: false,
            error: 'You must be logged in to use stats scraping',
            attempts: 0
        }
    }

    let lastError = null
    let lastStatusCode = null

    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
        // Create timeout controller for this attempt (45 seconds)
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 45000)

        try {
            const response = await fetch(
                `${SUPABASE_URL}/functions/v1/stats-scrape`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${session.access_token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ url, type }),
                    signal: controller.signal
                }
            )
            clearTimeout(timeoutId)

            lastStatusCode = response.status

            // Parse response
            const result = await response.json()

            // Success!
            if (result.success) {
                return {
                    success: true,
                    data: result.data,
                    attempts: attempt + 1
                }
            }

            // Check if error is retryable
            lastError = new Error(result.error || 'Scraping failed')
            const errorType = classifyError(lastError, lastStatusCode)

            if (errorType === ErrorType.NON_RETRYABLE) {
                // Don't retry non-recoverable errors
                return {
                    success: false,
                    error: result.error || 'Scraping failed',
                    attempts: attempt + 1
                }
            }

            // Should we retry?
            if (attempt < config.maxRetries) {
                const isRateLimited = errorType === ErrorType.RATE_LIMITED
                const delay = calculateDelay(attempt, config, isRateLimited)

                console.log(`Scrape attempt ${attempt + 1} failed, retrying in ${delay}ms...`)

                if (onRetry) {
                    onRetry(attempt + 1, delay, lastError.message)
                }

                await sleep(delay)
            }
        } catch (networkError) {
            clearTimeout(timeoutId)

            // Handle timeout abort specifically
            if (networkError.name === 'AbortError') {
                lastError = new Error('Request timed out after 45 seconds')
            } else {
                lastError = networkError
            }
            lastStatusCode = null

            // Network errors are always retryable
            if (attempt < config.maxRetries) {
                const delay = calculateDelay(attempt, config)

                console.log(`Network error on attempt ${attempt + 1}, retrying in ${delay}ms...`)

                if (onRetry) {
                    onRetry(attempt + 1, delay, lastError.message)
                }

                await sleep(delay)
            }
        }
    }

    // All retries exhausted
    console.error('Stats scrape failed after all retries:', lastError)
    return {
        success: false,
        error: `Failed after ${config.maxRetries + 1} attempts: ${lastError?.message || 'Unknown error'}`,
        attempts: config.maxRetries + 1
    }
}
