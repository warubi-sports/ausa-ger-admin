/**
 * Stats Queries
 *
 * TanStack Query hooks for roster statistics and counts.
 * Uses longer cache times since stats change infrequently.
 */

import { useQuery } from '@tanstack/react-query'
import { getAthleteStats } from './athleteService'
import { getCycleCounts } from './cycleService'
import { queryKeys } from './queryKeys'

/**
 * Fetch roster stats (total, by sport, by status)
 * Cached for 30 seconds to keep counts accurate
 */
export function useAthleteStats(options = {}) {
    return useQuery({
        queryKey: queryKeys.athleteStats,
        queryFn: getAthleteStats,
        staleTime: 30 * 1000,  // 30 seconds - keep stats fresh
        ...options
    })
}

/**
 * Fetch cycle tab counts
 * Cached for 30 seconds to keep counts accurate
 */
export function useCycleCounts(options = {}) {
    return useQuery({
        queryKey: queryKeys.cycleCounts,
        queryFn: getCycleCounts,
        staleTime: 30 * 1000,  // 30 seconds - keep stats fresh
        ...options
    })
}
