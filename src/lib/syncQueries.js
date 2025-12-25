/**
 * Sync Queries
 *
 * TanStack Query hooks for Google Sheets sync status.
 * Uses short cache and polling for near-realtime updates.
 */

import { useQuery } from '@tanstack/react-query'
import { getSyncStatus } from './syncService'
import { queryKeys } from './queryKeys'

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
