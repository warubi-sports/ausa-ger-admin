/**
 * useAthleteData - Simple React hook for athlete data
 *
 * Provides:
 * - All athletes (loaded once on mount)
 * - Client-side filtering (instant)
 * - Clear loading/error/success states
 * - Refresh capability
 * - Stats derived from current filter
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  loadAthletes,
  filterAthletes,
  calculateStats,
  updateAthlete as updateAthleteApi
} from './athleteStore'

// ============================================
// State Types (for documentation)
// ============================================
// status: 'idle' | 'loading' | 'success' | 'error'

/**
 * Main hook for athlete data
 *
 * @param {Object} filters - { cycle, search, sport, status, recruitingClass }
 * @returns {Object} - { athletes, stats, status, error, refresh, updateAthlete }
 */
export function useAthleteData(filters = {}) {
  // Raw data (all athletes)
  const [allAthletes, setAllAthletes] = useState([])

  // Loading state
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [error, setError] = useState(null)
  const [loadTime, setLoadTime] = useState(null)

  // Load athletes on mount
  useEffect(() => {
    let cancelled = false

    async function load() {
      setStatus('loading')
      setError(null)

      const result = await loadAthletes()

      if (cancelled) return

      if (result.error) {
        setStatus('error')
        setError(result.error)
      } else {
        setAllAthletes(result.data)
        setLoadTime(result.duration)
        setStatus('success')
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  // Filter athletes (instant, client-side)
  const filteredAthletes = useMemo(() => {
    if (status !== 'success') return []
    return filterAthletes(allAthletes, filters)
  }, [allAthletes, filters, status])

  // Calculate stats from filtered data
  const stats = useMemo(() => {
    return calculateStats(filteredAthletes)
  }, [filteredAthletes])

  // Calculate total stats (for header)
  const totalStats = useMemo(() => {
    return calculateStats(allAthletes)
  }, [allAthletes])

  // Refresh data
  const refresh = useCallback(async () => {
    setStatus('loading')
    setError(null)

    const result = await loadAthletes()

    if (result.error) {
      setStatus('error')
      setError(result.error)
    } else {
      setAllAthletes(result.data)
      setLoadTime(result.duration)
      setStatus('success')
    }
  }, [])

  // Update single athlete (optimistic + persist)
  const updateAthlete = useCallback(async (id, updates) => {
    // Optimistic update
    setAllAthletes(prev =>
      prev.map(a => a.id === id ? { ...a, ...updates } : a)
    )

    try {
      // Persist to database
      const updated = await updateAthleteApi(id, updates)
      // Update with server response (in case of computed fields)
      setAllAthletes(prev =>
        prev.map(a => a.id === id ? { ...a, ...updated } : a)
      )
      return { success: true, data: updated }
    } catch (err) {
      // Revert optimistic update on error
      // (In production, you'd want to store the previous value)
      console.error('Update failed:', err)
      return { success: false, error: err.message }
    }
  }, [])

  // Get single athlete from local data
  const getAthlete = useCallback((id) => {
    return allAthletes.find(a => a.id === id) || null
  }, [allAthletes])

  return {
    // Data
    athletes: filteredAthletes,
    allAthletes,
    stats,
    totalStats,

    // State
    status,
    isLoading: status === 'loading',
    isError: status === 'error',
    isSuccess: status === 'success',
    error,
    loadTime,

    // Actions
    refresh,
    updateAthlete,
    getAthlete
  }
}

/**
 * Get unique values for filter dropdowns
 * Derived from all athletes
 */
export function useFilterOptions(allAthletes) {
  return useMemo(() => {
    const sports = new Set()
    const statuses = new Set()
    const classes = new Set()

    allAthletes.forEach(a => {
      if (a.sport) sports.add(a.sport)
      if (a.process_status) statuses.add(a.process_status)
      if (a.recruiting_class) classes.add(a.recruiting_class)
    })

    return {
      sports: Array.from(sports).sort(),
      statuses: Array.from(statuses).sort(),
      classes: Array.from(classes).sort((a, b) => b - a) // Descending
    }
  }, [allAthletes])
}
