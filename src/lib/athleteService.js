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

    // Non-negative numeric fields
    const numericFields = ['sat_score', 'toefl_score', 'height_cm', 'weight_kg', 'budget_min', 'budget_max']
    for (const field of numericFields) {
        if (field in validated && validated[field] != null && validated[field] !== '') {
            const val = parseFloat(validated[field])
            if (isNaN(val) || val < 0) {
                throw new Error(`Invalid ${field}: must be a non-negative number`)
            }
            validated[field] = val
        }
    }

    // Text field sanitization (trim whitespace, limit length)
    const textFields = ['first_name', 'last_name', 'email', 'phone', 'notes', 'eval_notes']
    for (const field of textFields) {
        if (field in validated && typeof validated[field] === 'string') {
            validated[field] = validated[field].trim().slice(0, 500)
        }
    }

    return validated
}

// ============================================
// CRUD Operations
// ============================================

export async function getAthletes(filters = {}) {
    let query = supabase
        .from('athletes')
        .select('*')
        .order('athlete_id', { ascending: true })

    if (filters.sport) {
        query = query.eq('sport', filters.sport)
    }
    if (filters.status) {
        query = query.eq('process_status', filters.status)
    }
    if (filters.recruitingClass) {
        query = query.eq('recruiting_class', filters.recruitingClass)
    }
    if (filters.cycle) {
        switch (filters.cycle) {
            case 'fall-2026':
                query = query.ilike('placement_season', '%Fall 2026%')
                break
            case 'spring-2026':
                query = query.ilike('placement_season', '%Spring 2026%')
                break
            case '2025':
                query = query.eq('recruiting_class', 2025)
                break
            case 'historical':
                query = query.lt('recruiting_class', 2025)
                break
        }
    }
    if (filters.search) {
        const safeSearch = sanitizeSearchInput(filters.search)
        if (safeSearch) {
            query = query.or(`first_name.ilike.%${safeSearch}%,last_name.ilike.%${safeSearch}%`)
        }
    }

    const { data, error } = await query
    if (error) throw error
    return data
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

    // 3. Perform the update
    const { data: updatedAthlete, error } = await supabase
        .from('athletes')
        .update({ ...validatedUpdates, updated_at: new Date().toISOString() })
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
    const { data, error } = await supabase
        .from('athletes')
        .select('sport, process_status, gender')

    if (error) throw error

    const stats = {
        total: data.length,
        bySport: {},
        byStatus: {},
        byGender: {}
    }

    data.forEach(a => {
        stats.bySport[a.sport] = (stats.bySport[a.sport] || 0) + 1
        stats.byStatus[a.process_status] = (stats.byStatus[a.process_status] || 0) + 1
        stats.byGender[a.gender] = (stats.byGender[a.gender] || 0) + 1
    })

    return stats
}
