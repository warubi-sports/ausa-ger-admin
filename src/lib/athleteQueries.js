/**
 * Athlete Queries
 *
 * TanStack Query hooks for athlete data.
 * Includes queries, mutations, prefetching, and cache invalidation.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getAthletes, getAthleteById, updateAthlete } from './athleteService'
import { queryKeys } from './queryKeys'

// ============================================
// Queries
// ============================================

/**
 * Fetch athletes with filters
 * Automatically cached and deduplicated
 * Uses global staleTime (5 min) for instant tab switching
 */
export function useAthletes(filters, options = {}) {
    return useQuery({
        queryKey: queryKeys.athletes(filters),
        queryFn: () => getAthletes(filters),
        // Uses global staleTime from queryClient (5 minutes)
        ...options
    })
}

/**
 * Fetch single athlete by ID
 */
export function useAthlete(id, options = {}) {
    return useQuery({
        queryKey: queryKeys.athlete(id),
        queryFn: () => getAthleteById(id),
        enabled: !!id,
        // Uses global staleTime from queryClient (5 minutes)
        ...options
    })
}

// ============================================
// Mutations
// ============================================

/**
 * Update athlete with optimistic updates
 * - Immediately updates UI (both single athlete AND list caches)
 * - Rolls back on error
 * - Shows error toast on failure
 * - Invalidates related queries on success
 */
export function useUpdateAthlete() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, updates }) => updateAthlete(id, updates),

        onMutate: async ({ id, updates }) => {
            // Cancel queries for both single athlete and all list queries
            await queryClient.cancelQueries({ queryKey: queryKeys.athlete(id) })
            await queryClient.cancelQueries({ queryKey: ['athletes'] })

            // Snapshot previous values for rollback
            const previousAthlete = queryClient.getQueryData(queryKeys.athlete(id))

            // Snapshot ALL list caches that might contain this athlete
            const previousLists = []
            queryClient.getQueriesData({ queryKey: ['athletes'] }).forEach(([key, data]) => {
                if (Array.isArray(data)) {
                    previousLists.push({ key, data })
                }
            })

            // Optimistically update single athlete cache
            if (previousAthlete) {
                queryClient.setQueryData(
                    queryKeys.athlete(id),
                    { ...previousAthlete, ...updates }
                )
            }

            // Optimistically update athlete in ALL list caches
            // This ensures the grid shows the new value immediately
            queryClient.setQueriesData(
                { queryKey: ['athletes'] },
                (oldData) => {
                    if (!Array.isArray(oldData)) return oldData
                    return oldData.map(athlete =>
                        athlete.id === id ? { ...athlete, ...updates } : athlete
                    )
                }
            )

            return { previousAthlete, previousLists }
        },

        onError: (err, { id }, context) => {
            // Rollback single athlete cache
            if (context?.previousAthlete) {
                queryClient.setQueryData(queryKeys.athlete(id), context.previousAthlete)
            }
            // Rollback all list caches
            context?.previousLists?.forEach(({ key, data }) => {
                queryClient.setQueryData(key, data)
            })
        },

        onSettled: (data, error, { id }) => {
            // Only invalidate the specific athlete - NOT the entire list
            // The list was already optimistically updated in onMutate
            queryClient.invalidateQueries({ queryKey: queryKeys.athlete(id) })

            // DON'T invalidate all athletes - this causes full grid reload
            // List caches were optimistically updated and will stay in sync
            // queryClient.invalidateQueries({ queryKey: ['athletes'] })

            // Stats still need refresh (counts may have changed)
            queryClient.invalidateQueries({ queryKey: queryKeys.athleteStats })
            queryClient.invalidateQueries({ queryKey: queryKeys.cycleCounts })
        }
    })
}

// ============================================
// Prefetching
// ============================================

/**
 * Prefetch ALL cycles immediately on app load
 * This ensures instant tab switching with zero loading
 */
export function usePrefetchAllCycles() {
    const queryClient = useQueryClient()

    return () => {
        const allCycles = ['fall-2026', 'spring-2026', '2025', 'historical', 'all']
        const defaultFilters = { search: '', sport: '', status: '', recruitingClass: '' }

        allCycles.forEach(cycle => {
            queryClient.prefetchQuery({
                queryKey: queryKeys.athletes({ ...defaultFilters, cycle }),
                queryFn: () => getAthletes({ cycle }),
                // Uses global staleTime (5 minutes)
            })
        })
    }
}

/**
 * Prefetch adjacent cycles for instant tab switching
 * (Legacy - kept for backward compatibility, but usePrefetchAllCycles is preferred)
 */
export function usePrefetchCycles(currentCycle) {
    const queryClient = useQueryClient()

    const adjacent = {
        'fall-2026': ['spring-2026'],
        'spring-2026': ['fall-2026', '2025'],
        '2025': ['spring-2026', 'historical'],
        'historical': ['2025'],
        'all': ['fall-2026', 'spring-2026']
    }

    const cyclesToPrefetch = adjacent[currentCycle] || []

    cyclesToPrefetch.forEach(cycle => {
        queryClient.prefetchQuery({
            queryKey: queryKeys.athletes({ cycle }),
            queryFn: () => getAthletes({ cycle }),
            // Uses global staleTime (5 minutes)
        })
    })
}

/**
 * Prefetch a single athlete (e.g., on row hover)
 */
export function usePrefetchAthlete() {
    const queryClient = useQueryClient()

    return (athleteId) => {
        if (!athleteId) return

        queryClient.prefetchQuery({
            queryKey: queryKeys.athlete(athleteId),
            queryFn: () => getAthleteById(athleteId),
            staleTime: 30 * 1000
        })
    }
}

// ============================================
// Cache Invalidation
// ============================================

/**
 * Invalidate all athlete-related queries
 * Use after sync or bulk operations
 */
export function useInvalidateAthletes() {
    const queryClient = useQueryClient()

    return () => {
        queryClient.invalidateQueries({ queryKey: ['athletes'] })
        queryClient.invalidateQueries({ queryKey: queryKeys.athleteStats })
        queryClient.invalidateQueries({ queryKey: queryKeys.cycleCounts })
    }
}
