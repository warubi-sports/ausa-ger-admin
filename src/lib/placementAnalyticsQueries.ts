/**
 * Placement Analytics Query Hooks
 *
 * TanStack Query hooks for placement analytics data.
 */

import { useQuery } from '@tanstack/react-query';
import {
    getPlacementStats,
    getPlacementTimeline,
    PlacementStats,
    TimelineEntry,
    PlacedAthlete,
} from './placementAnalyticsService';
import { supabase } from './supabaseClient';

// Query keys
export const placementKeys = {
    all: ['placement'] as const,
    stats: () => [...placementKeys.all, 'stats'] as const,
    timeline: () => [...placementKeys.all, 'timeline'] as const,
    placedAthletes: () => [...placementKeys.all, 'placed-athletes'] as const,
};

/**
 * Fetch aggregate placement statistics
 */
export function usePlacementStats() {
    return useQuery<PlacementStats>({
        queryKey: placementKeys.stats(),
        queryFn: getPlacementStats,
        staleTime: 5 * 60 * 1000, // 5 minutes
    });
}

/**
 * Fetch placement timeline data
 */
export function usePlacementTimeline() {
    return useQuery<TimelineEntry[]>({
        queryKey: placementKeys.timeline(),
        queryFn: getPlacementTimeline,
        staleTime: 10 * 60 * 1000, // 10 minutes (historical data)
    });
}

/**
 * Fetch all placed athletes for similarity matching
 */
export function usePlacedAthletes() {
    return useQuery<PlacedAthlete[]>({
        queryKey: placementKeys.placedAthletes(),
        queryFn: async () => {
            // Fetch all placed athletes with relevant fields
            const { data, error } = await supabase
                .from('athletes')
                .select(`
                    id,
                    full_name,
                    sport,
                    gender,
                    position_primary,
                    athletic_score,
                    sat_score,
                    height_cm,
                    university_division,
                    university_committed
                `)
                .eq('process_status', 'Placed')
                .is('deleted_at', null)
                .not('university_division', 'is', null);

            if (error) throw error;
            return data as PlacedAthlete[];
        },
        staleTime: 10 * 60 * 1000, // 10 minutes (historical data changes rarely)
    });
}
