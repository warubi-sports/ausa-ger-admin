/**
 * TanStack Query Client Configuration
 *
 * Centralized query client with optimized defaults for:
 * - 30 second stale time (data considered fresh)
 * - 5 minute garbage collection (cache retention)
 * - 2 retries on failure
 * - No refetch on window focus (prevents unnecessary requests)
 */

import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,        // 30 seconds before data is considered stale
      gcTime: 5 * 60 * 1000,       // 5 minutes before unused data is garbage collected
      retry: 2,                     // Retry failed requests twice
      refetchOnWindowFocus: false,  // Don't refetch when user returns to tab
      refetchOnReconnect: true,     // Refetch when network reconnects
    },
    mutations: {
      retry: 1,                     // Retry failed mutations once
    }
  }
})
