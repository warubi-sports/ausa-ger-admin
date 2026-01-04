/**
 * useAppV3Handlers - Event handlers for AppV3
 *
 * Handles athlete updates, placements, sorting, and AI search.
 */

import { Athlete } from '../../types';
import { ColumnId, SortConfig, RECRUITING_COLUMNS, ALUMNI_COLUMNS } from '../config/columns';

interface UseAppV3HandlersProps {
    athletes: Athlete[];
    activeCohort: string;
    selectedAthlete: Athlete | null;
    sortConfigs: SortConfig[];
    visibleColumnIds: ColumnId[];
    updateAthleteDb: (id: string, updates: Partial<Athlete>) => Promise<Athlete | null>;
    setActiveCohort: (cohort: any) => void;
    setViewMode: (mode: 'dashboard' | 'comparison') => void;
    setVisibleColumnIds: (cols: ColumnId[] | ((prev: ColumnId[]) => ColumnId[])) => void;
    setIsGroupedByStatus: (grouped: boolean) => void;
    setReadinessFilter: (filter: any) => void;
    setPlacingAthlete: (athlete: Athlete | null) => void;
    setSelectedAthlete: (athlete: Athlete | null) => void;
    setEditingCell: (cell: any) => void;
    setSortConfigs: (configs: SortConfig[] | ((prev: SortConfig[]) => SortConfig[])) => void;
    setAthleteFocusField: (field: string | null) => void;
    setCoachFilters: (filters: any) => void;
    setSearchQuery: (query: string) => void;
    setActiveSport: (sport: string) => void;
    setIsMagicSearching: (loading: boolean) => void;
    parseCoachCriteria: (query: string) => Promise<any>;
}

export function useAppV3Handlers(props: UseAppV3HandlersProps) {
    const {
        athletes, activeCohort, selectedAthlete, sortConfigs, visibleColumnIds,
        updateAthleteDb, setActiveCohort, setViewMode, setVisibleColumnIds,
        setIsGroupedByStatus, setReadinessFilter, setPlacingAthlete, setSelectedAthlete,
        setEditingCell, setSortConfigs, setAthleteFocusField, setCoachFilters,
        setSearchQuery, setActiveSport, setIsMagicSearching, parseCoachCriteria,
    } = props;

    // Cohort change with smart view switching
    const handleCohortChange = (cohort: any) => {
        setActiveCohort(cohort);
        setViewMode('dashboard');

        if (cohort === 'Historic') {
            setVisibleColumnIds(ALUMNI_COLUMNS);
            setIsGroupedByStatus(false);
        } else {
            setVisibleColumnIds(RECRUITING_COLUMNS);
            setIsGroupedByStatus(false);
        }
        setReadinessFilter('All');
    };

    // Update athlete with placement modal trigger
    const handleUpdateAthlete = async (updatedAthlete: Athlete) => {
        const original = athletes.find(a => a.id === updatedAthlete.id);
        if (original && original.status !== 'Placed' && updatedAthlete.status === 'Placed') {
            setPlacingAthlete(updatedAthlete);
            return;
        }

        const updated = await updateAthleteDb(updatedAthlete.id, updatedAthlete);
        if (updated && selectedAthlete && selectedAthlete.id === updatedAthlete.id) {
            setSelectedAthlete(updated);
        }
    };

    // Cell commit with special handling for status changes
    const handleCellCommit = async (id: string, path: string, value: any) => {
        if (path === 'status' && value === 'Placed') {
            const original = athletes.find(a => a.id === id);
            if (original) {
                setPlacingAthlete({ ...original, status: 'Placed' });
                setEditingCell(null);
                return;
            }
        }

        const keys = path.split('.');
        let updateData: any = {};

        if (keys.length === 1) {
            updateData[keys[0]] = value;
        } else if (keys.length === 2) {
            const athlete = athletes.find(a => a.id === id);
            if (athlete) {
                updateData[keys[0]] = { ...(athlete as any)[keys[0]], [keys[1]]: value };
            }
        }

        await updateAthleteDb(id, updateData);
        setEditingCell(null);
    };

    // Multi-column sorting
    const handleSort = (columnId: string, event: React.MouseEvent) => {
        let key = columnId;
        if (columnId === 'scores_composite') key = 'scores.athletic';
        if (columnId === 'budget') key = 'budget.min';

        const isShift = event.shiftKey;

        setSortConfigs(current => {
            const existingIndex = current.findIndex(c => c.key === key);

            if (existingIndex >= 0) {
                const existing = current[existingIndex];
                if (existing.direction === 'desc') {
                    return current.filter(c => c.key !== key);
                } else {
                    const next = [...current];
                    next[existingIndex] = { ...existing, direction: 'desc' };
                    return next;
                }
            }

            const newConfig: SortConfig = { key, direction: 'asc' };
            return isShift ? [...current, newConfig] : [newConfig];
        });
    };

    // Quick fix from data health ring
    const handleQuickFix = (athleteId: string, fieldId: string) => {
        const athlete = athletes.find(a => a.id === athleteId);
        if (athlete) {
            setAthleteFocusField(fieldId);
            setSelectedAthlete(athlete);
        }
    };

    // AI magic search with improved feedback
    const handleMagicSearch = async (searchQuery: string) => {
        if (!searchQuery.trim()) return;
        setIsMagicSearching(true);
        try {
            const filters = await parseCoachCriteria(searchQuery);
            if (filters) {
                // AI successfully parsed the query
                setCoachFilters(filters);
                if (filters.cohort && filters.cohort !== activeCohort) {
                    handleCohortChange(filters.cohort);
                }
                if (filters.sport) {
                    setActiveSport(filters.sport);
                }
                setVisibleColumnIds(prev => {
                    let nextCols = [...prev];
                    if (!nextCols.includes('match_score')) nextCols = ['match_score', ...nextCols];
                    if (filters.strongFoot && !nextCols.includes('strong_foot')) nextCols.splice(2, 0, 'strong_foot');
                    if (filters.citizenship && !nextCols.includes('citizenship')) nextCols.push('citizenship');
                    return nextCols;
                });
                setSortConfigs([{ key: 'match_score', direction: 'desc' }]);
                setIsGroupedByStatus(false);
            } else {
                // AI couldn't parse - create fallback filter to show feedback banner
                setCoachFilters({
                    summary: `Text search: "${searchQuery}"`,
                } as any);
            }
        } catch (e) {
            console.error('AI Search Error:', e);
            // On error, still provide feedback via fallback filter
            setCoachFilters({
                summary: `Search failed - showing text results for "${searchQuery}"`,
            } as any);
        } finally {
            setIsMagicSearching(false);
        }
    };

    // Clear AI search
    const handleClearCoachFilters = () => {
        setCoachFilters(null);
        setSearchQuery('');
        setVisibleColumnIds(prev => prev.filter(c => c !== 'match_score'));
        setSortConfigs([]);
        if (activeCohort !== 'Historic') setIsGroupedByStatus(false);
    };

    return {
        handleCohortChange,
        handleUpdateAthlete,
        handleCellCommit,
        handleSort,
        handleQuickFix,
        handleMagicSearch,
        handleClearCoachFilters,
    };
}
