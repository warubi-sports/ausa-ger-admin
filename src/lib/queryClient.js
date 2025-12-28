/**
 * TanStack Query Client Configuration
 *
 * Centralized query client with optimized defaults for:
 * - 5 minute stale time (data considered fresh for instant tab switching)
 * - 30 minute garbage collection (cache retention)
 * - 2 retries on failure
 * - No refetch on window focus (prevents unnecessary requests)
 * - Stale-while-revalidate pattern: show cached data instantly, refresh in background
 */

import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,     // 5 minutes - data stays fresh for instant navigation
      gcTime: 30 * 60 * 1000,       // 30 minutes - keep unused data longer for return visits
      retry: 2,                     // Retry failed requests twice
      refetchOnWindowFocus: false,  // Don't refetch when user returns to tab
      refetchOnReconnect: true,     // Refetch when network reconnects
    },
    mutations: {
      retry: 1,                     // Retry failed mutations once
    }
  }
})
