/**
 * useAppV3Filters - Filtering and sorting logic for AppV3
 *
 * Handles athlete filtering, coach request parsing, and multi-column sorting.
 */

import { useMemo } from 'react';
import { Athlete, CoachRequestFilters } from '../../types';
import { calculateDataHealth } from '../../DataHealthRing';
import { calculateCoachFitScore } from '../../scoringEngine';
import { SortConfig, PIPELINE_ORDER } from '../config/columns';

interface UseAppV3FiltersProps {
    athletes: Athlete[];
    activeCohort: string;
    activeSport: string;
    searchQuery: string;
    coachFilters: CoachRequestFilters | null;
    readinessFilter: 'All' | 'Ready' | 'Almost' | 'Incomplete';
    sortConfigs: SortConfig[];
    isGroupedByStatus: boolean;
}

export function useAppV3Filters({
    athletes,
    activeCohort,
    activeSport,
    searchQuery,
    coachFilters,
    readinessFilter,
    sortConfigs,
    isGroupedByStatus,
}: UseAppV3FiltersProps) {
    // Sort function for multi-column sorting
    const getSortedAthletes = (list: Athlete[]): Athlete[] => {
        if (sortConfigs.length === 0) return list;

        return [...list].sort((a: any, b: any) => {
            for (const config of sortConfigs) {
                const getValue = (obj: any, key: string) => {
                    if (key === 'match_score') return obj.matchScore || 0;
                    if (key === 'score_athletic') return obj.scores?.athletic;
                    if (key === 'score_academic') return obj.scores?.academic;
                    if (key === 'eye_test') return obj.scores?.eyeTest;
                    if (key === 'age') return obj.dob;
                    if (key === 'scout') return obj.staff?.scoutName;
                    if (key === 'agent') return obj.staff?.salesAgentName;
                    if (key.includes('.')) return key.split('.').reduce((o: any, i: any) => o?.[i], obj);
                    if (key === 'academic_gpa') return obj.academic?.gpa;
                    if (key === 'academic_sat') return obj.academic?.sat;
                    if (key === 'readiness_score') return calculateDataHealth(obj).score;
                    return obj[key];
                };

                const valA = getValue(a, config.key);
                const valB = getValue(b, config.key);

                if (valA === valB) continue;
                if (valA === undefined || valA === null) return 1;
                if (valB === undefined || valB === null) return -1;

                const comparison = valA < valB ? -1 : 1;
                return config.direction === 'asc' ? comparison : -comparison;
            }
            return 0;
        });
    };

    // Filtered athletes based on all criteria
    const filteredAthletes = useMemo(() => {
        if (!athletes || athletes.length === 0) return [];

        return athletes.map(a => {
            if (coachFilters) {
                return { ...a, matchScore: calculateCoachFitScore(a, coachFilters) };
            }
            return a;
        }).filter(a => {
            // Search filters within the current cohort (data is already cohort-filtered from DB)
            const matchesSearch = !searchQuery.trim() ||
                a.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                a.sport?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (coachFilters && a.matchScore && a.matchScore > 0);
            const matchesSport = activeSport === 'All' || a.sport === activeSport;

            let matchesCoachStrict = true;
            if (coachFilters) {
                if (coachFilters.gender && coachFilters.gender !== a.gender) matchesCoachStrict = false;
                if (coachFilters.cohort && coachFilters.cohort !== a.cohort) matchesCoachStrict = false;
            }

            let matchesReadiness = true;
            if (readinessFilter !== 'All') {
                const health = calculateDataHealth(a);
                matchesReadiness = health.status === readinessFilter;
            }

            return matchesSearch && matchesSport && matchesCoachStrict && matchesReadiness;
        });
    }, [activeCohort, searchQuery, activeSport, athletes, coachFilters, readinessFilter]);

    // Grouped athletes by status (or single group for list view)
    const groupedAthletes = useMemo(() => {
        if (!isGroupedByStatus) {
            return [['All Athletes', getSortedAthletes(filteredAthletes)]] as [string, Athlete[]][];
        }

        const groups: Record<string, Athlete[]> = {};
        PIPELINE_ORDER.forEach(status => groups[status] = []);

        filteredAthletes.forEach(athlete => {
            if (!groups[athlete.status]) groups[athlete.status] = [];
            groups[athlete.status].push(athlete);
        });

        Object.keys(groups).forEach(status => {
            groups[status] = getSortedAthletes(groups[status]);
        });

        return Object.entries(groups).filter(([_, list]) => list.length > 0);
    }, [filteredAthletes, sortConfigs, isGroupedByStatus]);

    return {
        filteredAthletes,
        groupedAthletes,
        getSortedAthletes,
    };
}
