/**
 * Supabase Data Hook for V3
 *
 * Replaces MOCK_ATHLETES with real Supabase data.
 * Uses the athleteTransformer to convert flat DB rows → nested Athlete objects.
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { transformToProtoAthlete, transformToDbAthlete, transformAthleteBatch } from '../../lib/athleteTransformer';
import type { Athlete, Cohort } from './types';

interface UseAthleteDataResult {
  athletes: Athlete[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  updateAthlete: (id: string, updates: Partial<Athlete>) => Promise<Athlete | null>;
  addAthlete: (athlete: Partial<Athlete>) => Promise<Athlete | null>;
}

// Timeout wrapper for fetch operations
const withTimeout = <T,>(promise: Promise<T>, ms: number, message: string): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(message)), ms)
    )
  ]);
};

export function useAthleteData(cohort?: Cohort): UseAthleteDataResult {
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingStartTime, setLoadingStartTime] = useState<number | null>(null);

  const fetchAthletes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setLoadingStartTime(Date.now());

      // Dynamic timeout: Historic has 700+ athletes with stats, needs more time
      // 60s for normal cohorts, 120s for Historic
      const FETCH_TIMEOUT = cohort === 'Historic' ? 120000 : 60000;

      // Wrap entire fetch operation (athletes + stats) in timeout
      const fetchAllData = async () => {
        // Build query with cohort filter
        let query = supabase
          .from('athletes')
          .select('*')
          .is('deleted_at', null)
          .order('updated_at', { ascending: false });

        // Apply cohort filter
        if (cohort === 'Unassigned') {
          // Unassigned: NULL recruiting_class AND not Placed
          query = query.is('recruiting_class', null).neq('process_status', 'Placed');
        } else if (cohort && cohort !== 'Historic') {
          const year = parseInt(cohort);
          if (!isNaN(year)) {
            query = query.eq('recruiting_class', year);
          }
        } else if (cohort === 'Historic') {
          // Historic includes:
          // 1. Athletes with recruiting_class < current year (2017-2025)
          // 2. Placed athletes with NULL recruiting_class (historical placements)
          const currentYear = new Date().getFullYear();
          query = query.or(`recruiting_class.lt.${currentYear},and(process_status.eq.Placed,recruiting_class.is.null)`);
        }

        // Fetch athletes (handle pagination for > 1000 rows)
        const allAthletes: any[] = [];
        let from = 0;
        const pageSize = 1000;
        let hasMore = true;

        while (hasMore) {
          const { data, error: fetchError } = await query.range(from, from + pageSize - 1);

          if (fetchError) throw fetchError;

          if (data && data.length > 0) {
            allAthletes.push(...data);
            from += pageSize;
            hasMore = data.length === pageSize;
          } else {
            hasMore = false;
          }
        }

        // Fetch season stats for all athletes (both pre-college AND college)
        const athleteIds = allAthletes.map(a => a.id);
        const statsMap = new Map<string, any[]>();

        if (athleteIds.length > 0) {
          // Fetch in batches of 100 to avoid query limits
          for (let i = 0; i < athleteIds.length; i += 100) {
            const batchIds = athleteIds.slice(i, i + 100);

            // Fetch pre-college stats (FuPa/German)
            const { data: preCollegeStats } = await supabase
              .from('athlete_season_stats')
              .select('*')
              .in('athlete_id', batchIds);

            if (preCollegeStats) {
              preCollegeStats.forEach(stat => {
                const existing = statsMap.get(stat.athlete_id) || [];
                existing.push({ ...stat, _source: 'pre_college' });
                statsMap.set(stat.athlete_id, existing);
              });
            }

            // Fetch college stats (US college)
            const { data: collegeStats } = await supabase
              .from('college_season_stats')
              .select('*')
              .in('athlete_id', batchIds);

            if (collegeStats) {
              collegeStats.forEach(stat => {
                const existing = statsMap.get(stat.athlete_id) || [];
                existing.push({ ...stat, _source: 'college' });
                statsMap.set(stat.athlete_id, existing);
              });
            }
          }
        }

        return { allAthletes, statsMap };
      };

      const { allAthletes, statsMap } = await withTimeout(
        fetchAllData(),
        FETCH_TIMEOUT,
        'Loading took too long. Please try again or check your connection.'
      );

      // Transform to prototype format
      const transformed = transformAthleteBatch(allAthletes, statsMap);
      setAthletes(transformed);

    } catch (err: any) {
      console.error('Error fetching athletes:', err);
      setError(err.message || 'Failed to fetch athletes');
    } finally {
      setLoading(false);
    }
  }, [cohort]);

  useEffect(() => {
    // Don't fetch if cohort is undefined (user not yet authenticated)
    // This prevents fetching ALL 1000+ athletes on initial load
    if (cohort === undefined) {
      setLoading(false);
      return;
    }
    fetchAthletes();
  }, [fetchAthletes, cohort]);

  const updateAthlete = useCallback(async (id: string, updates: Partial<Athlete>): Promise<Athlete | null> => {
    try {
      // Transform nested updates to flat DB format
      const dbUpdates = transformToDbAthlete(updates as Athlete);

      // Remove undefined values from transformed updates
      const cleanMapped = Object.fromEntries(
        Object.entries(dbUpdates).filter(([_, v]) => v !== undefined)
      );

      // Extract raw DB column names (snake_case fields passed directly, like 'individual_rating')
      // These bypass the transformer for inline cell edits
      const rawDbFields = Object.fromEntries(
        Object.entries(updates).filter(([key, value]) =>
          key.includes('_') && // Snake_case = raw DB column
          typeof value !== 'object' && // Exclude nested objects
          value !== undefined
        )
      );

      // Merge: transformed nested props + raw DB column overrides
      const cleanUpdates = { ...cleanMapped, ...rawDbFields };

      const { data, error: updateError } = await supabase
        .from('athletes')
        .update({
          ...cleanUpdates,
          updated_at: new Date().toISOString(),
          last_edit_source: 'quick_view_v3'
        })
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;

      // Transform back to prototype format
      const updated = transformToProtoAthlete(data);

      // Update local state
      setAthletes(prev => prev.map(a => a.id === id ? { ...a, ...updated } : a));

      return updated;
    } catch (err: any) {
      console.error('Error updating athlete:', err);
      setError(err.message || 'Failed to update athlete');
      return null;
    }
  }, []);

  const addAthlete = useCallback(async (athlete: Partial<Athlete>): Promise<Athlete | null> => {
    try {
      // Transform to DB format
      const dbAthlete = transformToDbAthlete(athlete as Athlete);

      const { data, error: insertError } = await supabase
        .from('athletes')
        .insert({
          ...dbAthlete,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Transform back and add to state
      const newAthlete = transformToProtoAthlete(data);
      setAthletes(prev => [newAthlete, ...prev]);

      return newAthlete;
    } catch (err: any) {
      console.error('Error adding athlete:', err);
      setError(err.message || 'Failed to add athlete');
      return null;
    }
  }, []);

  return {
    athletes,
    loading,
    error,
    refetch: fetchAthletes,
    updateAthlete,
    addAthlete,
  };
}

/**
 * Hook to get a single athlete by ID
 */
export function useAthlete(id: string | null) {
  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setAthlete(null);
      return;
    }

    const fetchAthlete = async () => {
      try {
        setLoading(true);

        const { data, error: fetchError } = await supabase
          .from('athletes')
          .select('*')
          .eq('id', id)
          .single();

        if (fetchError) throw fetchError;

        // Fetch both pre-college and college stats
        const { data: preCollegeStats } = await supabase
          .from('athlete_season_stats')
          .select('*')
          .eq('athlete_id', id);

        const { data: collegeStats } = await supabase
          .from('college_season_stats')
          .select('*')
          .eq('athlete_id', id);

        // Combine both stats arrays with source markers
        const allStats = [
          ...(preCollegeStats || []).map(s => ({ ...s, _source: 'pre_college' })),
          ...(collegeStats || []).map(s => ({ ...s, _source: 'college' }))
        ];

        const transformed = transformToProtoAthlete(data, allStats);
        setAthlete(transformed);

      } catch (err: any) {
        console.error('Error fetching athlete:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAthlete();
  }, [id]);

  return { athlete, loading, error };
}
