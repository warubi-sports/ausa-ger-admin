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
