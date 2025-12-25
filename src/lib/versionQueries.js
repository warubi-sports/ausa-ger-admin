/**
 * Version Queries
 *
 * TanStack Query hooks for change history and version snapshots.
 * Used in the athlete detail panel for version control features.
 */

import { useQuery, useQueries } from '@tanstack/react-query'
import { getAthleteById } from './athleteService'
import { getChangeHistory, getVersionSnapshots } from './versionService'
import { queryKeys } from './queryKeys'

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
