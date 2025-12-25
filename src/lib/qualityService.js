/**
 * Quality Service
 *
 * Aggregate data quality calculations across all athletes.
 * Provides stats for the Data Quality Dashboard.
 */

import { calculateCompleteness, COLUMNS } from './columnConfig'
import { calculateRiskFlags } from './riskAnalyzer'

/**
 * Calculate aggregate quality stats for a list of athletes
 * @param {Array} athletes - List of athlete records
 * @returns {Object} Aggregated quality statistics
 */
export function calculateQualityStats(athletes) {
    if (!athletes || athletes.length === 0) {
        return {
            total: 0,
            complete: 0,
            ready: 0,
            incomplete: 0,
            byCompleteness: { high: 0, medium: 0, low: 0 },
            riskFlags: { stale: 0, noVideo: 0, academic: 0, unresponsive: 0 },
            topMissingFields: []
        }
    }

    // Calculate completeness for each athlete once
    const athletesWithCompleteness = athletes.map(a => ({
        athlete: a,
        completeness: calculateCompleteness(a),
        risks: calculateRiskFlags(a)
    }))

    const complete = athletesWithCompleteness.filter(a => a.completeness.isComplete).length
    const ready = athletesWithCompleteness.filter(a => a.completeness.isReady).length
    const incomplete = athletesWithCompleteness.filter(a => !a.completeness.isComplete).length

    // Group by completeness level
    const byCompleteness = {
        high: athletesWithCompleteness.filter(a => a.completeness.overallPercent >= 80).length,
        medium: athletesWithCompleteness.filter(a => {
            const pct = a.completeness.overallPercent
            return pct >= 50 && pct < 80
        }).length,
        low: athletesWithCompleteness.filter(a => a.completeness.overallPercent < 50).length
    }

    // Count risk flags
    const riskFlags = {
        stale: athletesWithCompleteness.filter(a => a.risks.some(r => r.type === 'stale')).length,
        noVideo: athletesWithCompleteness.filter(a => a.risks.some(r => r.type === 'video')).length,
        academic: athletesWithCompleteness.filter(a => a.risks.some(r => r.type === 'academic')).length,
        unresponsive: athletesWithCompleteness.filter(a => a.risks.some(r => r.type === 'unresponsive')).length
    }

    // Calculate top missing fields
    const topMissingFields = getTopMissingFields(athletesWithCompleteness)

    return {
        total: athletes.length,
        complete,
        ready,
        incomplete,
        byCompleteness,
        riskFlags,
        topMissingFields
    }
}

/**
 * Get the most commonly missing fields across all athletes
 * @param {Array} athletesWithCompleteness - Athletes with pre-calculated completeness
 * @returns {Array<{field: string, count: number, percent: number}>}
 */
function getTopMissingFields(athletesWithCompleteness) {
    const fieldCounts = {}
    const total = athletesWithCompleteness.length

    // Count missing critical and important fields
    athletesWithCompleteness.forEach(({ completeness }) => {
        completeness.missingCritical.forEach(field => {
            fieldCounts[field] = (fieldCounts[field] || 0) + 1
        })
        completeness.missingImportant.forEach(field => {
            fieldCounts[field] = (fieldCounts[field] || 0) + 1
        })
    })

    // Sort by count and take top 10
    return Object.entries(fieldCounts)
        .map(([field, count]) => ({
            field,
            count,
            percent: Math.round((count / total) * 100)
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
}

/**
 * Get athletes sorted by completeness (lowest first)
 * @param {Array} athletes - List of athlete records
 * @param {Object} options - Sorting/filtering options
 * @returns {Array} Athletes with completeness data, sorted
 */
export function getIncompleteAthletes(athletes, options = {}) {
    const { limit = 50, minPercent = 0, maxPercent = 100 } = options

    return athletes
        .map(athlete => ({
            ...athlete,
            _completeness: calculateCompleteness(athlete),
            _risks: calculateRiskFlags(athlete)
        }))
        .filter(a => {
            const pct = a._completeness.overallPercent
            return pct >= minPercent && pct <= maxPercent && !a._completeness.isComplete
        })
        .sort((a, b) => a._completeness.overallPercent - b._completeness.overallPercent)
        .slice(0, limit)
}

/**
 * Get athletes with specific risk flags
 * @param {Array} athletes - List of athlete records
 * @param {string} riskType - Type of risk ('stale', 'video', 'academic', 'unresponsive')
 * @returns {Array} Athletes with the specified risk
 */
export function getAthletesWithRisk(athletes, riskType) {
    return athletes
        .map(athlete => ({
            ...athlete,
            _completeness: calculateCompleteness(athlete),
            _risks: calculateRiskFlags(athlete)
        }))
        .filter(a => a._risks.some(r => r.type === riskType))
}

/**
 * Get critical fields that are editable
 * @returns {Array} List of critical column configs
 */
export function getCriticalFields() {
    return COLUMNS.filter(c => c.required === 'critical' && c.editable)
}

/**
 * Get important fields that are editable
 * @returns {Array} List of important column configs
 */
export function getImportantFields() {
    return COLUMNS.filter(c => c.required === 'important' && c.editable)
}
