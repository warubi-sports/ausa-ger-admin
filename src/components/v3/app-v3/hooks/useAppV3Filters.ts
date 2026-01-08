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

// Position groups for filtering (maps filter button to actual position values)
export const POSITION_GROUPS: Record<string, string[]> = {
    'GK': ['Goalkeeper', 'Keeper', 'GK', 'Torwart', 'Torhüter'],
    'DEF': ['Defender', 'CB', 'RB', 'LB', 'Center Back', 'Right Back', 'Left Back', 'Verteidiger', 'Innenverteidiger', 'Außenverteidiger'],
    'MID': ['Midfielder', 'CM', 'CAM', 'CDM', 'Central Midfielder', 'DM', 'Mittelfeld', 'Mittelfeldspieler', 'Zentrales Mittelfeld'],
    'FWD': ['Forward', 'Striker', 'ST', 'CF', 'Center Forward', 'Stürmer', 'Mittelstürmer'],
    'ATT': ['Winger', 'LW', 'RW', 'Left Wing', 'Right Wing', 'Flügelspieler', 'Linksaußen', 'Rechtsaußen', 'Wing'],
};

// Quick sort presets
export const QUICK_SORT_OPTIONS = [
    { value: '', label: 'Default' },
    { value: 'eye_test', label: 'Eye Test' },
    { value: 'readiness_score', label: 'Readiness' },
    { value: 'score_athletic', label: 'Athletic Score' },
    { value: 'updated_at', label: 'Recent' },
    { value: 'fullName', label: 'Name' },
];

interface UseAppV3FiltersProps {
    athletes: Athlete[];
    activeCohort: string;
    activeSport: string;
    activePosition: string;
    searchQuery: string;
    coachFilters: CoachRequestFilters | null;
    readinessFilter: 'All' | 'Ready' | 'Almost' | 'Incomplete';
    sortConfigs: SortConfig[];
    quickSort: string;
    isGroupedByStatus: boolean;
}

export function useAppV3Filters({
    athletes,
    activeCohort,
    activeSport,
    activePosition,
    searchQuery,
    coachFilters,
    readinessFilter,
    sortConfigs,
    quickSort,
    isGroupedByStatus,
}: UseAppV3FiltersProps) {
    // Effective sort config: quickSort overrides column sorts when set
    const effectiveSortConfigs: SortConfig[] = useMemo(() => {
        if (quickSort) {
            // Name sorts ascending, everything else descending (higher = better)
            const direction = quickSort === 'fullName' ? 'asc' : 'desc';
            return [{ key: quickSort, direction }];
        }
        return sortConfigs;
    }, [quickSort, sortConfigs]);

    // Sort function for multi-column sorting
    const getSortedAthletes = (list: Athlete[]): Athlete[] => {
        if (effectiveSortConfigs.length === 0) return list;

        return [...list].sort((a: any, b: any) => {
            for (const config of effectiveSortConfigs) {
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

            // Position filter - check if athlete's position matches the selected group
            // Safely handle position which may not be a string
            const positionStr = typeof a.position === 'string' ? a.position : '';
            const matchesPosition = activePosition === 'All' ||
                POSITION_GROUPS[activePosition]?.some(p =>
                    positionStr.toLowerCase().includes(p.toLowerCase())
                );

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

            return matchesSearch && matchesSport && matchesPosition && matchesCoachStrict && matchesReadiness;
        });
    }, [activeCohort, searchQuery, activeSport, activePosition, athletes, coachFilters, readinessFilter]);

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
    }, [filteredAthletes, effectiveSortConfigs, isGroupedByStatus]);

    return {
        filteredAthletes,
        groupedAthletes,
        getSortedAthletes,
    };
}
