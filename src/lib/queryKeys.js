/**
 * Query Keys
 *
 * Centralized query key definitions for TanStack Query.
 * Using consistent keys enables proper cache invalidation.
 */

export const queryKeys = {
    athletes: (filters) => ['athletes', filters],
    athlete: (id) => ['athlete', id],
    athleteStats: ['athleteStats'],
    cycleCounts: ['cycleCounts'],
    changeHistory: (id) => ['changeHistory', id],
    versions: (id) => ['versions', id],
    syncStatus: ['syncStatus']
}
