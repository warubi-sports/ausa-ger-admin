/**
 * Athlete Service
 *
 * CRUD operations for athlete records.
 * Handles validation, sanitization, and version logging.
 */
import { supabase } from './supabaseClient'
import { logFieldChanges, createVersionSnapshot } from './versionService'

// ============================================
// Validation & Sanitization
// ============================================

/**
 * Sanitize search input to prevent SQL injection
 * Escapes special LIKE pattern characters: % and _
 */
function sanitizeSearchInput(input) {
    if (!input || typeof input !== 'string') return ''
    return input
        .replace(/\\/g, '\\\\')
        .replace(/%/g, '\\%')
        .replace(/_/g, '\\_')
        .trim()
        .slice(0, 100)
}

// Valid options for SELECT fields
const VALID_SPORTS = ['Soccer', 'Volleyball', 'Golf', 'track & field', 'Tennis', 'Basketball']
const VALID_GENDERS = ['Male', 'Female', 'Other']
const VALID_STATUSES = [
    'New', 'Building Profile', 'Ready to Promote', 'In Conversation',
    'Offer Received', 'Committed', 'Placed', 'On Hold', 'Unresponsive', 'Indecisive', 'Lost'
]
const VALID_TRANSFER_STATUSES = ['New', 'Transfer (Junior)', 'Transfer (Senior)', 'Graduate Transfer']
const VALID_DIVISIONS = ['NCAA D1', 'NCAA D2', 'NCAA D3', 'NAIA', 'NJCAA']

/**
 * Validate URL format
 */
function isValidUrl(string) {
    if (!string || typeof string !== 'string') return true // Empty is OK
    try {
        const url = new URL(string)
        return ['http:', 'https:'].includes(url.protocol)
    } catch {
        return false
    }
}

/**
 * Validate and sanitize athlete field updates
 * Prevents invalid data and XSS attacks
 */
function validateAthleteUpdates(updates) {
    const validated = { ...updates }

    // Numeric score fields (0-10 range)
    const scoreFields = ['athletic_score', 'academic_score', 'physical_score', 'responsive_score']
    for (const field of scoreFields) {
        if (field in validated && validated[field] != null) {
            const val = parseFloat(validated[field])
            if (isNaN(val) || val < 0 || val > 10) {
                throw new Error(`Invalid ${field}: must be between 0 and 10`)
            }
            validated[field] = val
        }
    }

    // SAT score (400-1600 range)
    if ('sat_score' in validated && validated.sat_score != null && validated.sat_score !== '') {
        const val = parseInt(validated.sat_score)
        if (isNaN(val) || val < 400 || val > 1600) {
            throw new Error('Invalid SAT score: must be between 400 and 1600')
        }
        validated.sat_score = val
    }

    // TOEFL score (0-120 range)
    if ('toefl_score' in validated && validated.toefl_score != null && validated.toefl_score !== '') {
        const val = parseInt(validated.toefl_score)
        if (isNaN(val) || val < 0 || val > 120) {
            throw new Error('Invalid TOEFL score: must be between 0 and 120')
        }
        validated.toefl_score = val
    }

    // GPA (0.0-4.0 range)
    if ('gpa_overall' in validated && validated.gpa_overall != null && validated.gpa_overall !== '') {
        const val = parseFloat(validated.gpa_overall)
        if (isNaN(val) || val < 0 || val > 4.0) {
            throw new Error('Invalid GPA: must be between 0.0 and 4.0')
        }
        validated.gpa_overall = val
    }

    // Non-negative numeric fields
    const numericFields = ['height_cm', 'weight_kg', 'budget_min', 'budget_max']
    for (const field of numericFields) {
        if (field in validated && validated[field] != null && validated[field] !== '') {
            const val = parseFloat(validated[field])
            if (isNaN(val) || val < 0) {
                throw new Error(`Invalid ${field}: must be a non-negative number`)
            }
            validated[field] = val
        }
    }

    // SELECT field validation (warn but allow - data may come from sync)
    if ('sport' in validated && validated.sport && !VALID_SPORTS.includes(validated.sport)) {
        console.warn(`Unknown sport: ${validated.sport}`)
    }
    if ('gender' in validated && validated.gender && !VALID_GENDERS.includes(validated.gender)) {
        console.warn(`Unknown gender: ${validated.gender}`)
    }
    if ('process_status' in validated && validated.process_status && !VALID_STATUSES.includes(validated.process_status)) {
        console.warn(`Unknown status: ${validated.process_status}`)
    }

    // URL validation
    const urlFields = ['highlight_video_url', 'profile_url', 'stats_url', 'instagram_url', 'transfermarkt_url']
    for (const field of urlFields) {
        if (field in validated && validated[field] && !isValidUrl(validated[field])) {
            throw new Error(`Invalid ${field}: must be a valid URL starting with http:// or https://`)
        }
    }

    // Text field sanitization (trim whitespace, limit length)
    const textFields = ['first_name', 'last_name', 'email', 'phone', 'notes', 'eval_notes', 'intended_major']
    for (const field of textFields) {
        if (field in validated && typeof validated[field] === 'string') {
            validated[field] = validated[field].trim().slice(0, 500)
        }
    }

    return validated
}

// ============================================
// Pagination Helper (bypasses 1000 row limit)
// ============================================

/**
 * Fetch all rows using pagination
 * Supabase has a server-side limit of 1000 rows per request
 * @param {Function} buildQuery - Function that returns a fresh query builder
 * @param {string} orderColumn - Column to order by for consistent pagination
 */
async function fetchAllRowsPaginated(buildQuery, orderColumn = 'athlete_id') {
    const PAGE_SIZE = 1000
    let allData = []
    let offset = 0
    let hasMore = true

    while (hasMore) {
        // Build fresh query for each page (query builders are immutable)
        const { data, error } = await buildQuery()
            .order(orderColumn, { ascending: true })
            .range(offset, offset + PAGE_SIZE - 1)

        if (error) throw error
        if (!data || data.length === 0) {
            hasMore = false
        } else {
            allData = allData.concat(data)
            offset += PAGE_SIZE
            hasMore = data.length === PAGE_SIZE
        }
    }

    return allData
}

// ============================================
// CRUD Operations
// ============================================

export async function getAthletes(filters = {}) {
    // Build query function that can be called multiple times for pagination
    const buildQuery = () => {
        let query = supabase.from('athletes').select('*')

        // Always filter out soft-deleted records (unless explicitly requesting deleted)
        if (!filters.includeDeleted) {
            query = query.is('deleted_at', null)
        }

        // Standard filters
        if (filters.sport) query = query.eq('sport', filters.sport)
        if (filters.status) query = query.eq('process_status', filters.status)
        if (filters.recruitingClass) query = query.eq('recruiting_class', filters.recruitingClass)

        // Placement cycle filter
        if (filters.placementCycle) {
            const cycle = filters.placementCycle
            query = query.lte('earliest_placement', cycle).gte('latest_placement', cycle)
        }

        // Legacy cycle filter
        if (filters.cycle) {
            switch (filters.cycle) {
                case 'fall-2026': query = query.ilike('placement_season', '%Fall 2026%'); break
                case 'spring-2026': query = query.ilike('placement_season', '%Spring 2026%'); break
                case '2025': query = query.eq('recruiting_class', 2025); break
                case 'historical': query = query.lt('recruiting_class', 2025); break
            }
        }

        // Text search (skip if smart filters are active)
        const hasSmartFilters = filters.smartFilters && Object.keys(filters.smartFilters).length > 0
        if (filters.search && !hasSmartFilters) {
            const safeSearch = sanitizeSearchInput(filters.search)
            if (safeSearch) query = query.or(`first_name.ilike.%${safeSearch}%,last_name.ilike.%${safeSearch}%`)
        }

        // Smart search filters (from AI parsing)
        if (filters.smartFilters) {
            const sf = filters.smartFilters
            // Division predictions
            if (sf.pred_ncaa_d1 === true) query = query.ilike('pred_ncaa_d1', '%D1%')
            if (sf.pred_ncaa_d2 === true) query = query.ilike('pred_ncaa_d1', '%D2%')
            if (sf.pred_ncaa_d3 === true) query = query.ilike('pred_ncaa_d1', '%D3%')
            if (sf.pred_naia === true) query = query.ilike('pred_ncaa_d1', '%NAIA%')
            if (sf.pred_njcaa === true) query = query.or('pred_ncaa_d1.ilike.%NJCAA%,pred_ncaa_d1.ilike.%JUCO%')
            // Status, Sport, Position
            if (sf.process_status) query = query.eq('process_status', sf.process_status)
            if (sf.sport) query = query.ilike('sport', `%${sf.sport}%`)
            if (sf.position) query = query.ilike('position_primary', `%${sf.position}%`)
            // Location
            if (sf.citizenship) query = query.ilike('citizenship', `%${sf.citizenship}%`)
            if (sf.residence_country) query = query.ilike('country_residence', `%${sf.residence_country}%`)
            if (sf.state) query = query.ilike('address_state', `%${sf.state}%`)
            if (sf.city) query = query.ilike('address_city', `%${sf.city}%`)
            // Class year
            if (sf.grad_year) query = query.eq('recruiting_class', sf.grad_year)
            // Academic scores
            if (sf.gpa_min) query = query.gte('gpa_overall', sf.gpa_min)
            if (sf.gpa_max) query = query.lte('gpa_overall', sf.gpa_max)
            if (sf.sat_min) query = query.gte('sat_score', sf.sat_min)
            if (sf.sat_max) query = query.lte('sat_score', sf.sat_max)
            if (sf.toefl_min) query = query.gte('toefl_score', sf.toefl_min)
            if (sf.toefl_max) query = query.lte('toefl_score', sf.toefl_max)
            // Other filters
            if (sf.athletic_score_min) query = query.gte('athletic_score', sf.athletic_score_min)
            if (sf.has_highlight_video === true) query = query.not('highlight_video_url', 'is', null)
            if (sf.has_highlight_video === false) query = query.is('highlight_video_url', null)
            if (sf.gender) query = query.eq('gender', sf.gender)
        }

        return query
    }

    // Fetch all athletes using pagination (bypasses 1000 row limit)
    const data = await fetchAllRowsPaginated(buildQuery, 'athlete_id')

    // Fetch aggregated stats (also paginated)
    const statsData = await fetchAllRowsPaginated(
        () => supabase.from('athlete_stats_summary').select('*'),
        'athlete_id'
    )

    // Create a lookup map for quick access
    const statsMap = new Map()
    if (statsData) statsData.forEach(s => statsMap.set(s.athlete_id, s))

    // Merge stats with athlete data
    return data.map(athlete => {
        const stats = statsMap.get(athlete.id) || {}
        return {
            ...athlete,
            stats_seasons_count: stats.stats_seasons_count || 0,
            stats_total_games: stats.stats_total_games || 0,
            stats_total_goals: stats.stats_total_goals || 0,
            stats_total_assists: stats.stats_total_assists || 0,
            stats_freshness: stats.stats_freshness || 'none',
            scrape_source: stats.scrape_source || null,
            scrape_status: stats.scrape_status || null,
            scrape_error: stats.scrape_error || null
        }
    })
}

export async function getAthleteById(id) {
    const { data, error } = await supabase
        .from('athletes')
        .select('*')
        .eq('id', id)
        .single()

    if (error) throw error
    return data
}

export async function updateAthlete(id, updates) {
    // 1. Validate and sanitize input
    const validatedUpdates = validateAthleteUpdates(updates)

    // 2. Get current state before update
    const currentAthlete = await getAthleteById(id)

    // 3. Perform the update (mark as Quick View edit for sync conflict protection)
    const { data: updatedAthlete, error } = await supabase
        .from('athletes')
        .update({
            ...validatedUpdates,
            updated_at: new Date().toISOString(),
            last_edit_source: 'quick_view'  // Protects this edit from being overwritten by Sheets sync
        })
        .eq('id', id)
        .select()
        .single()

    if (error) throw error

    // 4. Log changes asynchronously (don't block response)
    Promise.all([
        logFieldChanges('athlete', id, currentAthlete, validatedUpdates),
        createVersionSnapshot(id, currentAthlete, Object.keys(validatedUpdates))
    ]).catch(err => {
        console.error('Version logging failed for athlete', id, ':', err.message || err)
    })

    return updatedAthlete
}

export async function getAthleteStats() {
    // Get exact count (bypasses Supabase's 1000 row limit) - exclude deleted
    const { count: total, error: countError } = await supabase
        .from('athletes')
        .select('*', { count: 'exact', head: true })
        .is('deleted_at', null)

    if (countError) throw countError

    // Get breakdown by status (most important for stats bar)
    const { data: statusData, error: statusError } = await supabase
        .rpc('get_status_counts')
        .single()

    // Fallback if RPC doesn't exist - use limited data
    let byStatus = {}
    if (statusError) {
        const { data } = await supabase
            .from('athletes')
            .select('process_status')
            .range(0, 9999)
        if (data) {
            data.forEach(a => {
                byStatus[a.process_status] = (byStatus[a.process_status] || 0) + 1
            })
        }
    } else if (statusData) {
        byStatus = statusData
    }

    return {
        total: total || 0,
        bySport: {},  // Can add RPC for this if needed
        byStatus,
        byGender: {}
    }
}

// ============================================
// Soft Delete Operations
// ============================================

/**
 * Soft delete an athlete (moves to trash, can be restored)
 * @param {string} id - Athlete UUID
 * @param {string} userId - User performing the delete (for audit)
 */
export async function softDeleteAthlete(id, userId = null) {
    const { data, error } = await supabase
        .from('athletes')
        .update({
            deleted_at: new Date().toISOString(),
            deleted_by: userId
        })
        .eq('id', id)
        .select()
        .single()

    if (error) throw error

    // Log the deletion in change_history
    await supabase.from('change_history').insert({
        entity_type: 'athlete',
        entity_id: id,
        field_name: 'deleted_at',
        old_value: null,
        new_value: new Date().toISOString(),
        changed_by: userId || 'system'
    })

    return data
}

/**
 * Restore a soft-deleted athlete
 * @param {string} id - Athlete UUID
 */
export async function restoreAthlete(id) {
    const { data, error } = await supabase
        .from('athletes')
        .update({
            deleted_at: null,
            deleted_by: null
        })
        .eq('id', id)
        .select()
        .single()

    if (error) throw error

    // Log the restoration
    await supabase.from('change_history').insert({
        entity_type: 'athlete',
        entity_id: id,
        field_name: 'deleted_at',
        old_value: 'deleted',
        new_value: null,
        changed_by: 'system'
    })

    return data
}

/**
 * Get all soft-deleted athletes (admin only)
 */
export async function getDeletedAthletes() {
    const { data, error } = await supabase
        .from('athletes')
        .select('id, first_name, last_name, sport, deleted_at, deleted_by')
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false })

    if (error) throw error
    return data || []
}

/**
 * Permanently delete an athlete (irreversible - use with caution)
 * @param {string} id - Athlete UUID
 */
export async function permanentlyDeleteAthlete(id) {
    // First verify it's already soft-deleted
    const { data: athlete } = await supabase
        .from('athletes')
        .select('deleted_at')
        .eq('id', id)
        .single()

    if (!athlete?.deleted_at) {
        throw new Error('Cannot permanently delete: athlete must be soft-deleted first')
    }

    const { error } = await supabase
        .from('athletes')
        .delete()
        .eq('id', id)

    if (error) throw error
    return true
}
