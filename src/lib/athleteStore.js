/**
 * Athlete Store - Simple, Fast, Reliable
 *
 * Philosophy: Load once, filter client-side, never hang.
 *
 * With ~1000 athletes, we don't need complex caching.
 * This approach is actually FASTER because:
 * - One network request (not many)
 * - Instant client-side filtering
 * - No race conditions
 * - No stale cache issues
 */

import { supabase } from './supabaseClient'

// ============================================
// Constants
// ============================================

const FETCH_TIMEOUT = 10000 // 10 seconds max - never hang forever
const RETRY_DELAY = 1000   // 1 second between retries
const MAX_RETRIES = 2

// ============================================
// Core Data Fetcher
// ============================================

/**
 * Fetch all athletes with timeout protection
 * Returns { data, error, duration }
 */
async function fetchWithTimeout(queryFn, timeout = FETCH_TIMEOUT) {
  const start = Date.now()

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Request timed out. Please try again.')), timeout)
  })

  try {
    const result = await Promise.race([queryFn(), timeoutPromise])
    return {
      data: result,
      error: null,
      duration: Date.now() - start
    }
  } catch (error) {
    return {
      data: null,
      error: error.message || 'Failed to load data',
      duration: Date.now() - start
    }
  }
}

/**
 * Fetch all athletes using pagination
 * Supabase has a 1000-row server-side limit that can't be overridden by .limit()
 * So we use .range() to fetch in batches
 */
async function fetchAllAthletes() {
  const PAGE_SIZE = 1000
  let allData = []
  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from('athletes')
      .select('*')
      .is('deleted_at', null)
      .order('updated_at', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1)

    if (error) throw error

    if (data && data.length > 0) {
      allData = [...allData, ...data]
      offset += PAGE_SIZE
      // If we got fewer rows than PAGE_SIZE, we're done
      hasMore = data.length === PAGE_SIZE
    } else {
      hasMore = false
    }
  }

  return allData
}

/**
 * Fetch athlete stats summary (for merged display)
 */
async function fetchAthleteStats() {
  const { data, error } = await supabase
    .from('athlete_stats_summary')
    .select('*')

  if (error) {
    console.warn('Could not fetch stats summary:', error.message)
    return []
  }
  return data || []
}

/**
 * Main data loader - fetches everything in parallel
 * With retry logic and timeout protection
 */
export async function loadAthletes(retryCount = 0) {
  const result = await fetchWithTimeout(async () => {
    // Fetch athletes and stats in parallel
    const [athletes, stats] = await Promise.all([
      fetchAllAthletes(),
      fetchAthleteStats()
    ])

    // Create stats lookup map
    const statsMap = new Map(stats.map(s => [s.athlete_id, s]))

    // Merge stats into athletes
    return athletes.map(athlete => ({
      ...athlete,
      stats_seasons_count: statsMap.get(athlete.id)?.stats_seasons_count || 0,
      stats_total_games: statsMap.get(athlete.id)?.stats_total_games || 0,
      stats_total_goals: statsMap.get(athlete.id)?.stats_total_goals || 0,
      stats_total_assists: statsMap.get(athlete.id)?.stats_total_assists || 0,
      stats_freshness: statsMap.get(athlete.id)?.stats_freshness || 'none'
    }))
  })

  // Retry on failure (but not on timeout - that's a hard fail)
  if (result.error && retryCount < MAX_RETRIES && !result.error.includes('timed out')) {
    console.warn(`Fetch failed, retrying (${retryCount + 1}/${MAX_RETRIES})...`)
    await new Promise(r => setTimeout(r, RETRY_DELAY))
    return loadAthletes(retryCount + 1)
  }

  return result
}

// ============================================
// Client-Side Filtering (Instant!)
// ============================================

/**
 * Filter athletes by cycle
 * This is instant because it's all in memory
 *
 * Uses recruiting_class as primary field (more consistently populated)
 * Falls back to placement_season for 2026 cycles
 */
export function filterByCycle(athletes, cycle) {
  if (!cycle || cycle === 'all') return athletes

  return athletes.filter(athlete => {
    switch (cycle) {
      case 'fall-2026':
        // Primary: recruiting_class=2026, fallback: placement_season
        return athlete.recruiting_class === 2026 ||
               athlete.placement_season?.toLowerCase().includes('fall 2026')
      case 'spring-2026':
        // Spring is a subset - only those explicitly marked
        return athlete.placement_season?.toLowerCase().includes('spring 2026')
      case '2025':
        return athlete.recruiting_class === 2025
      case 'historical':
        return athlete.recruiting_class && athlete.recruiting_class < 2025
      case 'unassigned':
        // Athletes without recruiting_class - need data cleanup
        return !athlete.recruiting_class
      default:
        return true
    }
  })
}

/**
 * Filter athletes by search query
 * Searches first name, last name, and sport
 */
export function filterBySearch(athletes, query) {
  if (!query?.trim()) return athletes

  const q = query.toLowerCase().trim()
  return athletes.filter(athlete => {
    const searchFields = [
      athlete.first_name,
      athlete.last_name,
      athlete.sport,
      athlete.position_primary,
      athlete.city,
      athlete.country
    ].filter(Boolean).map(f => f.toLowerCase())

    return searchFields.some(field => field.includes(q))
  })
}

/**
 * Filter athletes by dropdown filters
 */
export function filterByDropdowns(athletes, filters) {
  let result = athletes

  if (filters.sport) {
    result = result.filter(a => a.sport === filters.sport)
  }
  if (filters.status) {
    result = result.filter(a => a.process_status === filters.status)
  }
  if (filters.recruitingClass) {
    result = result.filter(a => a.recruiting_class === parseInt(filters.recruitingClass))
  }

  return result
}

/**
 * Combined filter function - chain all filters together
 */
export function filterAthletes(athletes, { cycle, search, sport, status, recruitingClass }) {
  let result = athletes

  result = filterByCycle(result, cycle)
  result = filterBySearch(result, search)
  result = filterByDropdowns(result, { sport, status, recruitingClass })

  return result
}

// ============================================
// Stats Aggregation (for header display)
// ============================================

/**
 * Calculate stats from athlete list
 * Computed client-side from filtered data
 */
export function calculateStats(athletes) {
  const byStatus = {}
  const bySport = {}

  athletes.forEach(athlete => {
    // Count by status
    const status = athlete.process_status || 'Unknown'
    byStatus[status] = (byStatus[status] || 0) + 1

    // Count by sport
    const sport = athlete.sport || 'Unknown'
    bySport[sport] = (bySport[sport] || 0) + 1
  })

  return {
    total: athletes.length,
    byStatus,
    bySport,
    readyToPromote: byStatus['Ready to Promote'] || 0,
    placed: byStatus['Placed'] || 0,
    building: byStatus['Building Profile'] || 0
  }
}

// ============================================
// Single Athlete Operations
// ============================================

/**
 * Update a single athlete
 * Returns updated athlete or throws error
 */
export async function updateAthlete(id, updates) {
  const { data, error } = await supabase
    .from('athletes')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
      last_edit_source: 'quick_view'
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Get a single athlete by ID
 */
export async function getAthlete(id) {
  const { data, error } = await supabase
    .from('athletes')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

/**
 * Fetch home country stats for a specific athlete
 * Returns season-by-season stats from athlete_season_stats table
 */
export async function fetchAthleteSeasonStats(athleteId) {
  const { data, error } = await supabase
    .from('athlete_season_stats')
    .select('*')
    .eq('athlete_id', athleteId)
    .order('season_year', { ascending: false })

  if (error) {
    console.warn('Could not fetch athlete season stats:', error.message)
    return []
  }
  return data || []
}

/**
 * Fetch college season stats for an athlete (normalized table)
 * Returns stats from all schools attended (for transfer players)
 */
export async function fetchCollegeSeasonStats(athleteId) {
  const { data, error } = await supabase
    .from('college_season_stats')
    .select('*')
    .eq('athlete_id', athleteId)
    .order('season_year', { ascending: false })

  if (error) {
    console.warn('Could not fetch college season stats:', error.message)
    return []
  }
  return data || []
}
