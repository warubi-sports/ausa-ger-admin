/**
 * useGlobalSearch - Search athletes across all cohorts
 *
 * Performs a server-side search when user wants to find athletes
 * regardless of which cohort tab they're on.
 */

import { useState, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { transformToProtoAthlete } from '../../lib/athleteTransformer';
import { Athlete } from './types';

interface GlobalSearchResult {
    results: Athlete[];
    loading: boolean;
    error: string | null;
    search: (query: string) => Promise<void>;
    clear: () => void;
}

export function useGlobalSearch(): GlobalSearchResult {
    const [results, setResults] = useState<Athlete[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const search = useCallback(async (query: string) => {
        if (!query.trim() || query.length < 2) {
            setResults([]);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            // Search by name (first_name, last_name) across all cohorts
            const searchTerm = `%${query.toLowerCase()}%`;

            const { data, error: fetchError } = await supabase
                .from('athletes')
                .select('*')
                .is('deleted_at', null)
                .or(`first_name.ilike.${searchTerm},last_name.ilike.${searchTerm}`)
                .order('updated_at', { ascending: false })
                .limit(50);

            if (fetchError) throw fetchError;

            // Transform the raw data to Athlete objects
            const athletes = (data || []).map(raw => transformToProtoAthlete(raw));
            setResults(athletes);
        } catch (err: any) {
            console.error('Global search error:', err);
            setError(err.message || 'Search failed');
            setResults([]);
        } finally {
            setLoading(false);
        }
    }, []);

    const clear = useCallback(() => {
        setResults([]);
        setError(null);
    }, []);

    return { results, loading, error, search, clear };
}
