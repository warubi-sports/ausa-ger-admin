/**
 * TanStack Query Hooks for Athletes USA
 *
 * Replaces manual caching with declarative, automatic caching.
 * Benefits:
 * - Request deduplication (multiple components = 1 request)
 * - Smart cache invalidation
 * - Built-in loading/error states
 * - Optimistic updates with rollback
 * - Prefetching for instant navigation
 */

import { useQuery, useMutation, useQueryClient, useQueries } from '@tanstack/react-query'
import {
  getAthletes,
  getAthleteById,
  getAthleteStats,
  getCycleCounts,
  updateAthlete,
  getChangeHistory,
  getVersionSnapshots,
  getSyncStatus
} from './supabase'

// ============================================
// Query Keys (centralized for easy invalidation)
// ============================================

export const queryKeys = {
  athletes: (filters) => ['athletes', filters],
  athlete: (id) => ['athlete', id],
  athleteStats: ['athleteStats'],
  cycleCounts: ['cycleCounts'],
  changeHistory: (id) => ['changeHistory', id],
  versions: (id) => ['versions', id],
  syncStatus: ['syncStatus']
}

// ============================================
// List Queries
// ============================================

/**
 * Fetch athletes with filters
 * Automatically cached and deduplicated
 */
export function useAthletes(filters, options = {}) {
  return useQuery({
    queryKey: queryKeys.athletes(filters),
    queryFn: () => getAthletes(filters, { forceRefresh: true }),
    staleTime: 30 * 1000,  // 30 seconds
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
    staleTime: 30 * 1000,
    ...options
  })
}

// ============================================
// Stats & Counts (longer cache)
// ============================================

/**
 * Fetch roster stats (total, by sport, by status)
 * Cached for 5 minutes since stats change infrequently
 */
export function useAthleteStats(options = {}) {
  return useQuery({
    queryKey: queryKeys.athleteStats,
    queryFn: getAthleteStats,
    staleTime: 5 * 60 * 1000,  // 5 minutes
    ...options
  })
}

/**
 * Fetch cycle tab counts
 * Cached for 5 minutes
 */
export function useCycleCounts(options = {}) {
  return useQuery({
    queryKey: queryKeys.cycleCounts,
    queryFn: getCycleCounts,
    staleTime: 5 * 60 * 1000,  // 5 minutes
    ...options
  })
}

/**
 * Fetch sync status
 * Short cache for near-realtime updates
 */
export function useSyncStatus(options = {}) {
  return useQuery({
    queryKey: queryKeys.syncStatus,
    queryFn: getSyncStatus,
    staleTime: 10 * 1000,  // 10 seconds
    refetchInterval: 30 * 1000,  // Poll every 30 seconds
    ...options
  })
}

// ============================================
// Detail Panel Queries
// ============================================

/**
 * Fetch change history for an athlete
 */
export function useChangeHistory(athleteId, options = {}) {
  return useQuery({
    queryKey: queryKeys.changeHistory(athleteId),
    queryFn: () => getChangeHistory(athleteId),
    enabled: !!athleteId,
    staleTime: 60 * 1000,  // 1 minute
    ...options
  })
}

/**
 * Fetch version snapshots for an athlete
 */
export function useVersionSnapshots(athleteId, options = {}) {
  return useQuery({
    queryKey: queryKeys.versions(athleteId),
    queryFn: () => getVersionSnapshots(athleteId),
    enabled: !!athleteId,
    staleTime: 60 * 1000,  // 1 minute
    ...options
  })
}

/**
 * Parallel fetch for athlete detail panel
 * Loads athlete, history, and versions simultaneously
 */
export function useAthleteDetail(athleteId) {
  const results = useQueries({
    queries: [
      {
        queryKey: queryKeys.athlete(athleteId),
        queryFn: () => getAthleteById(athleteId),
        enabled: !!athleteId,
        staleTime: 30 * 1000
      },
      {
        queryKey: queryKeys.changeHistory(athleteId),
        queryFn: () => getChangeHistory(athleteId),
        enabled: !!athleteId,
        staleTime: 60 * 1000
      },
      {
        queryKey: queryKeys.versions(athleteId),
        queryFn: () => getVersionSnapshots(athleteId),
        enabled: !!athleteId,
        staleTime: 60 * 1000
      }
    ]
  })

  const [athleteQuery, historyQuery, versionsQuery] = results

  return {
    athlete: athleteQuery.data,
    changeHistory: historyQuery.data || [],
    versions: versionsQuery.data || [],
    isLoading: results.some(r => r.isLoading),
    isError: results.some(r => r.isError),
    error: results.find(r => r.error)?.error
  }
}

// ============================================
// Mutations (Updates with Optimistic UI)
// ============================================

/**
 * Update athlete with optimistic updates
 * - Immediately updates UI
 * - Rolls back on error
 * - Invalidates related queries on success
 */
export function useUpdateAthlete() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, updates }) => updateAthlete(id, updates),

    onMutate: async ({ id, updates }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.athlete(id) })

      // Snapshot previous value for rollback
      const previousAthlete = queryClient.getQueryData(queryKeys.athlete(id))

      // Optimistically update the cache
      if (previousAthlete) {
        queryClient.setQueryData(
          queryKeys.athlete(id),
          { ...previousAthlete, ...updates }
        )
      }

      return { previousAthlete }
    },

    onError: (err, { id }, context) => {
      // Rollback on error
      if (context?.previousAthlete) {
        queryClient.setQueryData(queryKeys.athlete(id), context.previousAthlete)
      }
    },

    onSettled: (data, error, { id }) => {
      // Always refetch after mutation to ensure server state
      queryClient.invalidateQueries({ queryKey: queryKeys.athlete(id) })
      queryClient.invalidateQueries({ queryKey: ['athletes'] })
      queryClient.invalidateQueries({ queryKey: queryKeys.athleteStats })
      queryClient.invalidateQueries({ queryKey: queryKeys.cycleCounts })
    }
  })
}

// ============================================
// Prefetching (for instant navigation)
// ============================================

/**
 * Prefetch adjacent cycles for instant tab switching
 * Call this when a cycle is selected to preload neighbors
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

  // Prefetch adjacent cycles in the background
  const cyclesToPrefetch = adjacent[currentCycle] || []

  cyclesToPrefetch.forEach(cycle => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.athletes({ cycle }),
      queryFn: () => getAthletes({ cycle }),
      staleTime: 60 * 1000  // Keep prefetched data fresh for 1 minute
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
// Cache Invalidation Helpers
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
