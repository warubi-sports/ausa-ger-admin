
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Athlete, Cohort, CoachRequestFilters } from './types';
import { useAthleteData } from './useAthleteData';
import { useAuth } from '../../lib/auth';
import { Login } from '../Login';
import { AthleteDrawer } from './AthleteDrawer';
import { FeedbackModal } from './FeedbackModal';
import { AddAthleteModal } from './AddAthleteModal';
import { DataImportModal } from './DataImportModal';
import { PlacementModal } from './PlacementModal';
import { QuickShareModal } from './QuickShareModal';
import { calculateCoachFitScore } from './scoringEngine';
import { DataHealthRing, calculateDataHealth } from './DataHealthRing';
import { ReadinessWidget } from './ReadinessWidget';
import { ComparisonView } from './ComparisonView';
import { parseCoachCriteria } from './geminiService';
import {
    Filter, Eye, Search, List, MessageSquarePlus,
    ChevronDown, CheckSquare, Square, Youtube, Briefcase,
    ChevronRight, ChevronUp, Pencil, Check, ArrowUpDown, ArrowUp, ArrowDown,
    Settings2, Layers, User, Trophy, GraduationCap, TrendingUp, Users, DollarSign, Calendar, Plus,
    AlignJustify, MoreHorizontal, Instagram, Globe, Link, Clock, MapPin, Hash, Sparkles, XCircle, Layout, Save,
    Target, Share2, Loader2, AlertCircle
} from 'lucide-react';

const PIPELINE_ORDER = [
    'Building Profile', 'Ready to Promote', 'Indecisive', 'Placed', 'Unresponsive', 'Lost'
];

// --- EXTENDED COLUMN DEFINITIONS ---
type ColumnId =
    | 'match_score'
    // Identity
    | 'athlete_id' | 'gender' | 'age' | 'dob' | 'citizenship' | 'country_residence'
    // Contact
    | 'email' | 'phone' | 'address_city' | 'address_state' | 'address_street'
    // Athletic
    | 'sport' | 'position' | 'position_sec' | 'position_tert' | 'strong_foot' | 'height' | 'weight' | 'sprint10m' | 'sprint30m'
    // Scores
    | 'scores_composite' | 'score_athletic' | 'score_academic' | 'eye_test' | 'eval_notes'
    // Predictions
    | 'pred_d1' | 'pred_d2' | 'pred_d3' | 'pred_naia' | 'pred_njcaa'
    // Academic
    | 'academic_gpa' | 'academic_sat' | 'academic_toefl' | 'major'
    // Status & Process
    | 'status' | 'transfer_status' | 'eligibility' | 'updated_at' | 'created_at' | 'readiness_score'
    // Placement & Commitment
    | 'placement_season' | 'placement_earliest' | 'placement_latest' | 'commitment_uni' | 'commitment_div' | 'commitment_year'
    // Financial
    | 'budget' | 'budget_reported' | 'budget_notes'
    // Staff
    | 'scout' | 'agent'
    // Links
    | 'links' | 'url_instagram' | 'url_transfermarkt' | 'url_stats' | 'url_profile'
    // AI
    | 'ai_summary' | 'ai_strengths' | 'ai_gaps';


interface ColumnDef {
    id: ColumnId;
    label: string;
    category: 'Identity' | 'Contact' | 'Athletic' | 'Scores' | 'Predictions' | 'Academic' | 'Status' | 'Placement' | 'Financial' | 'Staff' | 'Links' | 'AI' | 'Meta' | 'Dynamic';
    width: string;
    sortable: boolean;
    type: 'text' | 'number' | 'component' | 'select';
    options?: string[];
    editable?: boolean;
}

const ALL_COLUMNS: ColumnDef[] = [
    // --- DYNAMIC ---
    { id: 'match_score', label: 'Match %', category: 'Dynamic', width: 'min-w-[100px]', sortable: true, type: 'component' },

    // --- STATUS (Fixed Category) ---
    { id: 'status', label: 'Status', category: 'Status', width: 'min-w-[140px]', sortable: true, type: 'select', options: PIPELINE_ORDER, editable: true },
    { id: 'readiness_score', label: 'Readiness', category: 'Status', width: 'min-w-[100px]', sortable: true, type: 'component' },
    { id: 'eligibility', label: 'Eligibility', category: 'Status', width: 'min-w-[110px]', sortable: true, type: 'component' },
    { id: 'transfer_status', label: 'Transfer Status', category: 'Status', width: 'min-w-[130px]', sortable: true, type: 'text', editable: true },

    // --- IDENTITY ---
    { id: 'athlete_id', label: 'ID', category: 'Identity', width: 'min-w-[90px]', sortable: true, type: 'text' },
    { id: 'age', label: 'Age', category: 'Identity', width: 'min-w-[70px]', sortable: true, type: 'number' },
    { id: 'gender', label: 'Gender', category: 'Identity', width: 'min-w-[90px]', sortable: true, type: 'text', editable: true },
    { id: 'citizenship', label: 'Citizenship', category: 'Identity', width: 'min-w-[110px]', sortable: true, type: 'text', editable: true },
    { id: 'country_residence', label: 'Residence', category: 'Identity', width: 'min-w-[110px]', sortable: true, type: 'text', editable: true },
    { id: 'dob', label: 'Date of Birth', category: 'Identity', width: 'min-w-[110px]', sortable: true, type: 'text', editable: true },

    // --- CONTACT ---
    { id: 'email', label: 'Email', category: 'Contact', width: 'min-w-[180px]', sortable: true, type: 'text', editable: true },
    { id: 'phone', label: 'Phone', category: 'Contact', width: 'min-w-[130px]', sortable: true, type: 'text', editable: true },
    { id: 'address_city', label: 'City', category: 'Contact', width: 'min-w-[110px]', sortable: true, type: 'text', editable: true },
    { id: 'address_state', label: 'State', category: 'Contact', width: 'min-w-[80px]', sortable: true, type: 'text', editable: true },
    { id: 'address_street', label: 'Street Address', category: 'Contact', width: 'min-w-[180px]', sortable: true, type: 'text', editable: true },

    // --- ATHLETIC ---
    { id: 'sport', label: 'Sport', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'position', label: 'Prim. Pos', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'position_sec', label: 'Sec. Pos', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'position_tert', label: 'Tert. Pos', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'strong_foot', label: 'Strong Foot', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'height', label: 'Height (cm)', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },
    { id: 'weight', label: 'Weight (kg)', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },
    { id: 'sprint10m', label: '10m Sprint', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },
    { id: 'sprint30m', label: '30m Sprint', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },

    // --- SCORES ---
    { id: 'scores_composite', label: 'All Scores', category: 'Scores', width: 'min-w-[180px]', sortable: true, type: 'component' },
    { id: 'eye_test', label: 'Eye Test', category: 'Scores', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },
    { id: 'score_athletic', label: 'Algo Score', category: 'Scores', width: 'min-w-[110px]', sortable: true, type: 'number' },
    { id: 'score_academic', label: 'Academic Score', category: 'Scores', width: 'min-w-[110px]', sortable: true, type: 'number', editable: true },
    { id: 'eval_notes', label: 'Evaluation Notes', category: 'Scores', width: 'min-w-[250px]', sortable: true, type: 'text', editable: true },

    // --- PREDICTIONS ---
    { id: 'pred_d1', label: 'D1 Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },
    { id: 'pred_d2', label: 'D2 Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },
    { id: 'pred_d3', label: 'D3 Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },
    { id: 'pred_naia', label: 'NAIA Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },
    { id: 'pred_njcaa', label: 'NJCAA Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },

    // --- ACADEMIC ---
    { id: 'academic_gpa', label: 'GPA', category: 'Academic', width: 'min-w-[80px]', sortable: true, type: 'number', editable: true },
    { id: 'academic_sat', label: 'SAT', category: 'Academic', width: 'min-w-[80px]', sortable: true, type: 'number', editable: true },
    { id: 'academic_toefl', label: 'TOEFL', category: 'Academic', width: 'min-w-[80px]', sortable: true, type: 'number', editable: true },
    { id: 'major', label: 'Intended Major', category: 'Academic', width: 'min-w-[160px]', sortable: true, type: 'text', editable: true },

    // --- PLACEMENT ---
    { id: 'placement_season', label: 'Target Season', category: 'Placement', width: 'min-w-[120px]', sortable: true, type: 'text', editable: true },
    { id: 'placement_earliest', label: 'Earliest Start', category: 'Placement', width: 'min-w-[120px]', sortable: true, type: 'text', editable: true },
    { id: 'placement_latest', label: 'Latest Start', category: 'Placement', width: 'min-w-[120px]', sortable: true, type: 'text', editable: true },
    { id: 'commitment_uni', label: 'University', category: 'Placement', width: 'min-w-[160px]', sortable: true, type: 'text', editable: true },
    { id: 'commitment_div', label: 'Division', category: 'Placement', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'commitment_year', label: 'Commit Year', category: 'Placement', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },

    // --- FINANCIAL ---
    { id: 'budget', label: 'Target Budget', category: 'Financial', width: 'min-w-[130px]', sortable: true, type: 'component' },
    { id: 'budget_reported', label: 'Self Reported', category: 'Financial', width: 'min-w-[130px]', sortable: true, type: 'number', editable: true },
    { id: 'budget_notes', label: 'Budget Notes', category: 'Financial', width: 'min-w-[200px]', sortable: true, type: 'text', editable: true },

    // --- STAFF ---
    { id: 'scout', label: 'Assigned Scout', category: 'Staff', width: 'min-w-[130px]', sortable: true, type: 'text', editable: true },
    { id: 'agent', label: 'Sales Agent', category: 'Staff', width: 'min-w-[130px]', sortable: true, type: 'text', editable: true },

    // --- LINKS ---
    { id: 'links', label: 'Quick Links', category: 'Links', width: 'min-w-[100px]', sortable: false, type: 'component' },
    { id: 'url_instagram', label: 'Instagram', category: 'Links', width: 'min-w-[130px]', sortable: false, type: 'component', editable: true },
    { id: 'url_transfermarkt', label: 'Transfermarkt', category: 'Links', width: 'min-w-[130px]', sortable: false, type: 'component', editable: true },
    { id: 'url_stats', label: 'Stats Profile', category: 'Links', width: 'min-w-[130px]', sortable: false, type: 'component', editable: true },
    { id: 'url_profile', label: 'Full Profile', category: 'Links', width: 'min-w-[130px]', sortable: false, type: 'component', editable: true },

    // --- AI ---
    { id: 'ai_summary', label: 'AI Summary', category: 'AI', width: 'min-w-[250px]', sortable: false, type: 'text' },
    { id: 'ai_strengths', label: 'Strengths', category: 'AI', width: 'min-w-[180px]', sortable: false, type: 'text' },
    { id: 'ai_gaps', label: 'Gaps', category: 'AI', width: 'min-w-[180px]', sortable: false, type: 'text' },

    // --- META ---
    { id: 'updated_at', label: 'Last Updated', category: 'Meta', width: 'min-w-[120px]', sortable: true, type: 'text' },
    { id: 'created_at', label: 'Created At', category: 'Meta', width: 'min-w-[120px]', sortable: true, type: 'text' },
];

const RECRUITING_COLUMNS: ColumnId[] = ['status', 'readiness_score', 'sport', 'position', 'eye_test', 'scores_composite', 'eligibility', 'scout', 'links'];
const ALUMNI_COLUMNS: ColumnId[] = ['commitment_uni', 'commitment_div', 'sport', 'position', 'placement_season', 'url_stats', 'url_transfermarkt'];

const VIEW_PRESETS = {
    'Pipeline': RECRUITING_COLUMNS,
    'Alumni View': ALUMNI_COLUMNS,
    'Scout View': ['sport', 'position', 'position_sec', 'height', 'weight', 'eye_test', 'score_athletic', 'score_academic', 'pred_d1', 'links'],
    'Academic & Budget': ['academic_gpa', 'academic_sat', 'budget', 'budget_reported', 'major', 'eligibility', 'status'],
    'Staffing': ['scout', 'agent', 'status', 'transfer_status'],
    'All Data': ALL_COLUMNS.map(c => c.id) // Dump everything
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
    'Dynamic': <Target size={14} className="text-pink-500" />,
    'Identity': <User size={14} />,
    'Contact': <User size={14} />,
    'Athletic': <Trophy size={14} />,
    'Scores': <TrendingUp size={14} />,
    'Predictions': <TrendingUp size={14} />,
    'Academic': <GraduationCap size={14} />,
    'Status': <Calendar size={14} />,
    'Placement': <Calendar size={14} />,
    'Financial': <DollarSign size={14} />,
    'Staff': <Users size={14} />,
    'Links': <Link size={14} />,
    'AI': <MessageSquarePlus size={14} />,
    'Meta': <Clock size={14} />,
};

// --- MULTI-SORT HELPER TYPES ---
type SortDirection = 'asc' | 'desc';
interface SortConfig {
    key: string;
    direction: SortDirection;
}

const App: React.FC = () => {
    // Auth check - hooks must all be at top before any conditional returns
    const { user, loading: authLoading } = useAuth();

    // Filter State (must be before useAthleteData since it uses activeCohort)
    const [activeCohort, setActiveCohort] = useState<Cohort>('2026');
    const [activeSport, setActiveSport] = useState<string>('All');
    const [readinessFilter, setReadinessFilter] = useState<'All' | 'Ready' | 'Almost' | 'Incomplete'>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [isMagicSearching, setIsMagicSearching] = useState(false);

    // View State
    const [viewMode, setViewMode] = useState<'dashboard' | 'comparison'>('dashboard');

    // Magic Coach Search State
    const [coachFilters, setCoachFilters] = useState<CoachRequestFilters | null>(null);

    // View State
    const [isGroupedByStatus, setIsGroupedByStatus] = useState(false);
    const [selectedAthlete, setSelectedAthlete] = useState<Athlete | null>(null);
    const [athleteFocusField, setAthleteFocusField] = useState<string | null>(null);

    // Modals
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);

    // Placement Modal State
    const [placingAthlete, setPlacingAthlete] = useState<Athlete | null>(null);

    // Share Modal State
    const [shareAthlete, setShareAthlete] = useState<Athlete | null>(null);

    const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

    // Column & Sort State
    const [visibleColumnIds, setVisibleColumnIds] = useState<ColumnId[]>(RECRUITING_COLUMNS);
    const [sortConfigs, setSortConfigs] = useState<SortConfig[]>([]);
    const [showColumnMenu, setShowColumnMenu] = useState(false);

    // Editing State
    const [editingCell, setEditingCell] = useState<{ id: string; colId: string; value: any } | null>(null);

    // Data State - from Supabase via hook (only fetch when authenticated)
    const { athletes, loading: athletesLoading, error: athletesError, updateAthlete: updateAthleteDb, addAthlete: addAthleteDb } = useAthleteData(user ? activeCohort : undefined);

    // --- Filtering & Sorting (must be before auth guards) ---
    // Master Sort Function (Multi-Column)
    const getSortedAthletes = (list: Athlete[]) => {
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
                    // Readiness sort (calc on fly)
                    if (key === 'readiness_score') return calculateDataHealth(obj).score;
                    return obj[key];
                };

                const valA = getValue(a, config.key);
                const valB = getValue(b, config.key);

                if (valA === valB) continue; // Try next sort key

                if (valA === undefined || valA === null) return 1;
                if (valB === undefined || valB === null) return -1;

                const comparison = valA < valB ? -1 : 1;
                return config.direction === 'asc' ? comparison : -comparison;
            }
            return 0;
        });
    };

    const filteredAthletes = useMemo(() => {
        if (!athletes || athletes.length === 0) return [];
        return athletes.map(a => {
            // Calculate dynamic match score if filters active
            if (coachFilters) {
                return { ...a, matchScore: calculateCoachFitScore(a, coachFilters) };
            }
            return a;
        }).filter(a => {
            const matchesCohort = a.cohort === activeCohort;
            const matchesSearch = a.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                a.sport?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (coachFilters && a.matchScore && a.matchScore > 0);
            const matchesSport = activeSport === 'All' || a.sport === activeSport;

            let matchesCoachStrict = true;
            if (coachFilters) {
                if (coachFilters.gender && coachFilters.gender !== a.gender) matchesCoachStrict = false;
                if (coachFilters.cohort && coachFilters.cohort !== a.cohort) matchesCoachStrict = false;
            }

            // Readiness Filter
            let matchesReadiness = true;
            if (readinessFilter !== 'All') {
                const health = calculateDataHealth(a);
                matchesReadiness = health.status === readinessFilter;
            }

            return matchesCohort && matchesSearch && matchesSport && matchesCoachStrict && matchesReadiness;
        });
    }, [activeCohort, searchQuery, activeSport, athletes, coachFilters, readinessFilter]);

    const groupedAthletes = useMemo(() => {
        if (!isGroupedByStatus) {
            // Return a single "All" group for the Master List view
            return [['All Athletes', getSortedAthletes(filteredAthletes)]] as [string, Athlete[]][];
        }

        // 1. Group
        const groups: Record<string, Athlete[]> = {};
        PIPELINE_ORDER.forEach(status => groups[status] = []);
        filteredAthletes.forEach(athlete => {
            if (!groups[athlete.status]) groups[athlete.status] = [];
            groups[athlete.status].push(athlete);
        });

        // 2. Sort within groups
        Object.keys(groups).forEach(status => {
            groups[status] = getSortedAthletes(groups[status]);
        });

        return Object.entries(groups).filter(([_, list]) => list.length > 0);
    }, [filteredAthletes, sortConfigs, isGroupedByStatus]);

    // Auth guards - AFTER all hooks
    if (authLoading) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-950">
                <Loader2 className="animate-spin text-indigo-400" size={48} />
            </div>
        );
    }

    if (!user) {
        return <Login />;
    }

    // SMART VIEW LOGIC: Triggered when Cohort changes
    const handleCohortChange = (cohort: Cohort) => {
        setActiveCohort(cohort);
        setViewMode('dashboard'); // Always switch back to dashboard

        if (cohort === 'Historic') {
            // Switch to Alumni View
            setVisibleColumnIds(ALUMNI_COLUMNS);
            // Disable Pipeline Grouping (Not relevant for alumni)
            setIsGroupedByStatus(false);
        } else {
            // Switch to Recruiting View
            setVisibleColumnIds(RECRUITING_COLUMNS);
            // Set to Master List (false) instead of Grouped (true)
            setIsGroupedByStatus(false);
        }
        // Reset readiness filter
        setReadinessFilter('All');
    };

    // Update Logic - persists to Supabase
    const handleUpdateAthlete = async (updatedAthlete: Athlete) => {
        // Check if status changed to 'Placed' from something else
        const original = athletes.find(a => a.id === updatedAthlete.id);
        if (original && original.status !== 'Placed' && updatedAthlete.status === 'Placed') {
            setPlacingAthlete(updatedAthlete);
            return; // Defer update until modal confirmation
        }

        // Update in Supabase (hook updates local state automatically)
        const updated = await updateAthleteDb(updatedAthlete.id, updatedAthlete);
        if (updated && selectedAthlete && selectedAthlete.id === updatedAthlete.id) {
            setSelectedAthlete(updated);
        }
    };

    const handlePlacementConfirm = async (data: { university: string; division: string; year: number; scholarshipAmount: number; moveToHistoric: boolean }) => {
        if (!placingAthlete) return;

        const updatedData: Partial<Athlete> = {
            status: 'Placed',
            cohort: data.moveToHistoric ? 'Historic' : placingAthlete.cohort,
            commitment: {
                university: data.university,
                division: data.division,
                year: data.year,
                scholarshipAmount: data.scholarshipAmount
            },
            placement: {
                ...placingAthlete.placement,
                season: `Fall ${data.year}`
            }
        };

        const updated = await updateAthleteDb(placingAthlete.id, updatedData);

        // Close modal and drawer
        setPlacingAthlete(null);
        if (updated && selectedAthlete && selectedAthlete.id === updated.id) {
            setSelectedAthlete(updated);
        }
    };

    const handleAddAthlete = async (newAthlete: Athlete) => {
        await addAthleteDb(newAthlete);
    };

    const handleImportAthletes = async (imported: Athlete[]) => {
        // Import athletes one by one (could be optimized with bulk insert)
        for (const athlete of imported) {
            await addAthleteDb(athlete);
        }
    };

    const handleMagicSearch = async () => {
        if (!searchQuery.trim()) return;
        setIsMagicSearching(true);
        try {
            const filters = await parseCoachCriteria(searchQuery);
            if (filters) {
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
                // Fallback if no criteria found, just regular filter handles it
                alert("No complex criteria found. Filtering by text.");
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsMagicSearching(false);
        }
    };

    const handleClearCoachFilters = () => {
        setCoachFilters(null);
        setSearchQuery('');
        setVisibleColumnIds(prev => prev.filter(c => c !== 'match_score'));
        setSortConfigs([]);
        if (activeCohort !== 'Historic') setIsGroupedByStatus(false);
    };

    const handleCellCommit = async (id: string, path: string, value: any) => {
        // Special handling for Status -> Placed via Grid Edit
        if (path === 'status' && value === 'Placed') {
            const original = athletes.find(a => a.id === id);
            if (original) {
                setPlacingAthlete({ ...original, status: 'Placed' });
                setEditingCell(null);
                return;
            }
        }

        // Build update object from path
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

    const handleSort = (columnId: string, event: React.MouseEvent) => {
        let key = columnId;
        // Map complex columns for sorting
        if (columnId === 'scores_composite') key = 'scores.athletic'; // PRIMARY SORT BY ATHLETIC
        if (columnId === 'budget') key = 'budget.min';

        const isShift = event.shiftKey;

        setSortConfigs(current => {
            const existingIndex = current.findIndex(c => c.key === key);

            // Case 1: Existing Sort Key
            if (existingIndex >= 0) {
                const existing = current[existingIndex];
                // If DESC, remove. If ASC, toggle to DESC.
                if (existing.direction === 'desc') {
                    const next = current.filter(c => c.key !== key);
                    return next; // If shift was held or not, removing works the same
                } else {
                    // Toggle to DESC
                    const next = [...current];
                    next[existingIndex] = { ...existing, direction: 'desc' };
                    return next;
                }
            }

            // Case 2: New Sort Key
            const newConfig: SortConfig = { key, direction: 'asc' };
            if (isShift) {
                return [...current, newConfig];
            } else {
                return [newConfig]; // Replace all if shift not held
            }
        });
    };

    const handleQuickFix = (athleteId: string, fieldId: string) => {
        const athlete = athletes.find(a => a.id === athleteId);
        if (athlete) {
            setAthleteFocusField(fieldId);
            setSelectedAthlete(athlete);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Building Profile': return 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10';
            case 'Ready to Promote': return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10';
            case 'Indecisive': return 'text-amber-300 border-amber-500/20 bg-amber-500/10';
            case 'Placed': return 'text-amber-400 border-amber-500/20 bg-amber-500/10';
            case 'Unresponsive': return 'text-red-400 border-red-500/20 bg-red-500/10';
            case 'Lost': return 'text-red-400 border-red-500/20 bg-red-500/10';
            default: return 'text-slate-400 border-slate-800 bg-slate-900';
        }
    };

    const toggleGroup = (status: string) => {
        setCollapsedGroups(prev => ({ ...prev, [status]: !prev[status] }));
    };

    const getAge = (dob: string) => {
        if (!dob) return '-';
        const year = parseInt(dob.split('-')[0]);
        return new Date().getFullYear() - year;
    }

    const CohortTab = ({ label, value }: { label: string; value: Cohort }) => (
        <button
            onClick={() => handleCohortChange(value)}
            className={`px-4 py-2.5 font-medium text-xs transition-all duration-200 border-b-2 ${activeCohort === value
                ? (value === 'Historic' ? 'border-amber-500 text-amber-400' : 'border-indigo-500 text-white')
                : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
        >
            {label}
        </button>
    );

    // --- Dynamic Cell Renderer ---
    const renderCell = (athlete: Athlete, columnId: ColumnId) => {
        // 1. CHECK FOR EDIT MODE
        if (editingCell?.id === athlete.id && editingCell?.colId === columnId) {
            const colDef = ALL_COLUMNS.find(c => c.id === columnId);

            const getEditPath = (col: string): string => {
                // Map colId to actual object path
                if (col === 'sport') return 'sport';
                if (col === 'position') return 'position.primary';
                if (col === 'position_sec') return 'position.secondary';
                if (col === 'height') return 'heightCm';
                if (col === 'weight') return 'weightKg';
                if (col === 'sprint10m') return 'sprint10m';
                if (col === 'sprint30m') return 'sprint30m';
                if (col === 'academic_gpa') return 'academic.gpa';
                if (col === 'academic_sat') return 'academic.sat';
                if (col === 'score_academic') return 'scores.academic';
                if (col === 'eye_test') return 'scores.eyeTest';
                if (col === 'individual_rating') return 'scores.eyeTest'; // Legacy mapping
                if (col === 'budget_reported') return 'budget.selfReported';
                if (col === 'email') return 'email';
                if (col === 'phone') return 'phone';
                if (col === 'citizenship') return 'citizenship';
                if (col === 'status') return 'status';
                return col; // Fallback
            };

            const path = getEditPath(columnId);

            // Handle Dropdown for Select Types (e.g. Status)
            if (colDef?.type === 'select' && colDef.options) {
                return (
                    <select
                        autoFocus
                        className="w-full bg-slate-950 border border-indigo-500 rounded px-2 py-1 text-white text-xs outline-none shadow-lg appearance-none cursor-pointer"
                        value={editingCell.value}
                        onChange={(e) => handleCellCommit(athlete.id, path, e.target.value)}
                        onBlur={() => handleCellCommit(athlete.id, path, editingCell.value)}
                    >
                        {colDef.options.map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                        ))}
                    </select>
                );
            }

            const isNumber = colDef?.type === 'number';

            return (
                <input
                    autoFocus
                    type={isNumber ? "number" : "text"}
                    className="w-full bg-slate-950 border border-indigo-500 rounded px-2 py-1 text-white text-xs outline-none shadow-lg"
                    value={editingCell.value}
                    onChange={(e) => setEditingCell({ ...editingCell, value: isNumber ? parseFloat(e.target.value) : e.target.value })}
                    onBlur={() => handleCellCommit(athlete.id, path, editingCell.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCellCommit(athlete.id, path, editingCell.value);
                        if (e.key === 'Escape') setEditingCell(null);
                    }}
                />
            )
        }

        // 2. READ MODE RENDERERS
        const canEdit = ALL_COLUMNS.find(c => c.id === columnId)?.editable;
        const onDoubleClick = canEdit ? () => {
            // Initial Value extraction
            let initialVal: any = '';
            if (columnId === 'sport') initialVal = athlete.sport;
            if (columnId === 'position') initialVal = athlete.position.primary;
            if (columnId === 'position_sec') initialVal = athlete.position.secondary;
            if (columnId === 'height') initialVal = athlete.heightCm;
            if (columnId === 'weight') initialVal = athlete.weightKg;
            if (columnId === 'academic_gpa') initialVal = athlete.academic.gpa;
            if (columnId === 'academic_sat') initialVal = athlete.academic.sat;
            if (columnId === 'score_academic') initialVal = athlete.scores.academic;
            if (columnId === 'eye_test') initialVal = athlete.scores.eyeTest;
            if (columnId === 'budget_reported') initialVal = athlete.budget.selfReported;
            if (columnId === 'email') initialVal = athlete.email;
            if (columnId === 'phone') initialVal = athlete.phone;
            if (columnId === 'citizenship') initialVal = athlete.citizenship;
            if (columnId === 'status') initialVal = athlete.status;

            setEditingCell({ id: athlete.id, colId: columnId, value: initialVal || '' });
        } : undefined;

        const cellClass = canEdit ? "cursor-text hover:bg-slate-800/50 rounded px-1 -mx-1 transition-colors border border-transparent hover:border-slate-700" : "";

        switch (columnId) {
            case 'match_score':
                const score = athlete.matchScore || 0;
                let scoreColor = 'text-slate-500';
                if (score >= 90) scoreColor = 'text-pink-500 font-bold';
                else if (score >= 70) scoreColor = 'text-emerald-400 font-bold';
                else if (score >= 50) scoreColor = 'text-yellow-500';

                return (
                    <div className="flex items-center gap-2">
                        <span className={`text-lg ${scoreColor}`}>{score}%</span>
                        {score >= 90 && <Sparkles size={12} className="text-pink-500 animate-pulse" />}
                    </div>
                );

            case 'readiness_score':
                // Just show the Ring without hover interaction since we can't easily overlay popover in table
                // Actually DataHealthRing handles popover.
                return (
                    <DataHealthRing
                        athlete={athlete}
                        size="sm"
                        interactive={true}
                        onFix={(field) => {
                            setAthleteFocusField(field);
                            setSelectedAthlete(athlete);
                        }}
                    />
                );

            case 'status':
                // Override simple text with dropdown in edit mode (handled above) 
                // or simple pill in read mode
                return (
                    <div onDoubleClick={onDoubleClick} className={`px-2 py-1 rounded text-xs font-bold border w-fit ${getStatusColor(athlete.status)} cursor-pointer`}>
                        {athlete.status}
                    </div>
                );
            case 'sport': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-300">{athlete.sport}</span></div>;
            case 'position': return (
                <div onDoubleClick={onDoubleClick} className={`flex items-center gap-2 ${cellClass}`}>
                    <span className="bg-slate-700/80 px-2.5 py-1 rounded text-xs text-indigo-300 font-medium">{athlete.position.primary}</span>
                    {athlete.position.secondary && <span className="bg-slate-800/50 px-2 py-0.5 rounded text-xs text-slate-500">{athlete.position.secondary}</span>}
                </div>
            );
            case 'position_sec': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.position.secondary || '-'}</span></div>;
            case 'position_tert': return <span className="text-slate-500">{athlete.position.tertiary || '-'}</span>;
            case 'strong_foot': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.strongFoot}</span></div>;
            case 'height': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.heightCm} cm</span></div>;
            case 'weight': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.weightKg} kg</span></div>;
            case 'sprint10m': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.sprint10m ? `${athlete.sprint10m}s` : '-'}</span></div>;
            case 'sprint30m': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.sprint30m ? `${athlete.sprint30m}s` : '-'}</span></div>;

            case 'academic_gpa': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="font-bold text-slate-300">{athlete.academic.gpa.toFixed(2)}</span></div>;
            case 'academic_sat': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.academic.sat || '-'}</span></div>;
            case 'academic_toefl': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.academic.toefl || '-'}</span></div>;
            case 'major': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400 text-xs truncate max-w-[150px]" title={athlete.academic.major}>{athlete.academic.major || '-'}</span></div>;

            case 'budget': return <span className="text-xs font-mono text-slate-400">{athlete.budget.min / 1000}k - {athlete.budget.max / 1000}k</span>;
            case 'budget_reported': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-xs font-mono text-indigo-400">{athlete.budget.selfReported ? `${athlete.budget.selfReported / 1000}k` : '-'}</span></div>;
            case 'budget_notes': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-xs text-slate-500 truncate max-w-[150px]" title={athlete.budget.notes}>{athlete.budget.notes || '-'}</span></div>;

            case 'citizenship': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.citizenship}</span></div>;
            case 'gender': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.gender.charAt(0)}</span></div>;
            case 'age': return <span className="text-slate-400">{getAge(athlete.dob)}</span>;
            case 'dob': return <span className="text-slate-400 text-xs">{athlete.dob}</span>;
            case 'athlete_id': return <span className="text-slate-500 font-mono text-[10px]">{athlete.athleteId}</span>;
            case 'country_residence': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400">{athlete.countryResidence}</span></div>;

            case 'email': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400 text-xs truncate max-w-[150px]" title={athlete.email}>{athlete.email}</span></div>;
            case 'phone': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400 text-xs">{athlete.phone}</span></div>;
            case 'address_city': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400 text-xs">{athlete.address.city}</span></div>;
            case 'address_state': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400 text-xs">{athlete.address.state || '-'}</span></div>;
            case 'address_street': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-500 text-xs truncate max-w-[150px]">{athlete.address.street}</span></div>;

            case 'scout': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-300 text-xs">{athlete.staff.scoutName || '-'}</span></div>;
            case 'agent': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-300 text-xs">{athlete.staff.salesAgentName || '-'}</span></div>;

            case 'transfer_status': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400 text-xs">{athlete.transferStatus}</span></div>;

            case 'placement_season': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-300 text-xs">{athlete.placement.season}</span></div>;
            case 'placement_earliest': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-500 text-xs">{athlete.placement.earliest}</span></div>;
            case 'placement_latest': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-500 text-xs">{athlete.placement.latest}</span></div>;
            case 'commitment_uni': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-indigo-400 font-bold text-xs">{athlete.commitment?.university || '-'}</span></div>;
            case 'commitment_div': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400 text-xs">{athlete.commitment?.division || '-'}</span></div>;
            case 'commitment_year': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-slate-400 text-xs">{athlete.commitment?.year || '-'}</span></div>;

            case 'eligibility':
                return (
                    <div className="flex items-center gap-2 text-slate-300">
                        <div className={`w-2 h-2 rounded-full ${athlete.eligibility.status === 'Green' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' :
                                athlete.eligibility.status === 'Red' ? 'bg-red-500' : 'bg-yellow-500'
                            }`} />
                        {athlete.eligibility.status}
                    </div>
                );
            case 'scores_composite':
                const getScoreColor = (score: number) => score >= 8 ? 'text-emerald-400' : score >= 5 ? 'text-slate-300' : 'text-slate-500';
                return (
                    <div className="flex items-center gap-3">
                        <span className={`font-bold tabular-nums ${getScoreColor(athlete.scores.athletic)}`}>{athlete.scores.athletic || 0}</span>
                        <span className={`font-bold tabular-nums ${getScoreColor(athlete.scores.academic)}`}>{athlete.scores.academic || 0}</span>
                        <span className={`font-bold tabular-nums ${getScoreColor(athlete.scores.eyeTest)}`}>{athlete.scores.eyeTest || 0}</span>
                    </div>
                );
            case 'score_athletic': return <span className={`font-bold ${athlete.scores.athletic >= 8 ? 'text-emerald-400' : 'text-slate-400'}`}>{athlete.scores.athletic}</span>;
            case 'score_academic': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className={`font-bold ${athlete.scores.academic >= 8 ? 'text-emerald-400' : 'text-slate-400'}`}>{athlete.scores.academic}</span></div>;
            case 'eye_test': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className={`font-bold ${athlete.scores.eyeTest >= 8 ? 'text-emerald-400' : athlete.scores.eyeTest >= 5 ? 'text-slate-300' : 'text-red-400'}`}>{athlete.scores.eyeTest || 0}</span></div>;
            case 'eval_notes': return <div onDoubleClick={onDoubleClick} className={cellClass}><span className="text-xs text-slate-500 italic truncate max-w-[200px]" title={athlete.scores.notes}>{athlete.scores.notes}</span></div>;

            // Predictions (Colored Text)
            case 'pred_d1': return <span className={`text-xs font-bold ${athlete.predictions.d1 === 'High' ? 'text-emerald-500' : athlete.predictions.d1 === 'Medium' ? 'text-yellow-500' : 'text-slate-600'}`}>{athlete.predictions.d1}</span>;
            case 'pred_d2': return <span className={`text-xs font-bold ${athlete.predictions.d2 === 'High' ? 'text-emerald-500' : athlete.predictions.d2 === 'Medium' ? 'text-yellow-500' : 'text-slate-600'}`}>{athlete.predictions.d2}</span>;
            case 'pred_d3': return <span className={`text-xs font-bold ${athlete.predictions.d3 === 'High' ? 'text-emerald-500' : athlete.predictions.d3 === 'Medium' ? 'text-yellow-500' : 'text-slate-600'}`}>{athlete.predictions.d3}</span>;
            case 'pred_naia': return <span className={`text-xs font-bold ${athlete.predictions.naia === 'High' ? 'text-emerald-500' : athlete.predictions.naia === 'Medium' ? 'text-yellow-500' : 'text-slate-600'}`}>{athlete.predictions.naia}</span>;
            case 'pred_njcaa': return <span className={`text-xs font-bold ${athlete.predictions.njcaa === 'High' ? 'text-emerald-500' : athlete.predictions.njcaa === 'Medium' ? 'text-yellow-500' : 'text-slate-600'}`}>{athlete.predictions.njcaa}</span>;

            // Links
            case 'links':
                return (
                    <div className="flex items-center gap-1.5">
                        {athlete.links.highlightVideo ? (
                            <a href={athlete.links.highlightVideo} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="p-1.5 rounded hover:bg-slate-700/50 text-red-500 transition-colors" title="Highlight Video"><Youtube size={16} /></a>
                        ) : <div className="p-1.5 text-slate-700"><Youtube size={16} /></div>}
                        {athlete.links.pipedrive ? (
                            <a href={athlete.links.pipedrive} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="p-1.5 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-300 transition-colors" title="Pipedrive"><Briefcase size={16} /></a>
                        ) : <div className="p-1.5 text-slate-700"><Briefcase size={16} /></div>}
                    </div>
                );
            case 'url_instagram': return athlete.links.instagram ? <a href={athlete.links.instagram} target="_blank" className="text-indigo-400 hover:underline flex items-center gap-1 text-xs"><Instagram size={12} /> Profile</a> : <span className="text-slate-600">-</span>;
            case 'url_transfermarkt': return athlete.links.transfermarkt ? <a href={athlete.links.transfermarkt} target="_blank" className="text-indigo-400 hover:underline flex items-center gap-1 text-xs"><Globe size={12} /> TM</a> : <span className="text-slate-600">-</span>;
            case 'url_stats': return athlete.links.stats ? <a href={athlete.links.stats} target="_blank" className="text-indigo-400 hover:underline flex items-center gap-1 text-xs"><Hash size={12} /> Stats</a> : <span className="text-slate-600">-</span>;
            case 'url_profile': return athlete.links.profile ? <a href={athlete.links.profile} target="_blank" className="text-indigo-400 hover:underline flex items-center gap-1 text-xs"><User size={12} /> Profile</a> : <span className="text-slate-600">-</span>;

            // AI
            case 'ai_summary': return <span className="text-xs text-slate-400 truncate max-w-[200px]" title={athlete.ai.quickSummary}>{athlete.ai.quickSummary}</span>;
            case 'ai_strengths': return <span className="text-xs text-emerald-400 truncate max-w-[150px]">{athlete.ai.strengths.join(', ')}</span>;
            case 'ai_gaps': return <span className="text-xs text-red-400 truncate max-w-[150px]">{athlete.ai.gaps.join(', ')}</span>;

            // Meta
            case 'created_at': return <span className="text-[10px] text-slate-500 font-mono">2024-03-15</span>;
            case 'updated_at': return <span className="text-[10px] text-slate-500 font-mono">Today</span>;

            default: return null;
        }
    };

    return (
        <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden">

            {/* Sidebar Navigation */}
            <aside className="w-56 bg-slate-950 border-r border-slate-800/60 flex flex-col shrink-0">
                {/* Logo */}
                <div className="p-4 border-b border-slate-800/40">
                    <h1 className="text-base font-bold text-white tracking-tight flex items-center gap-2.5">
                        <span className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-500/20">A</span>
                        <span className="text-slate-200">Athletes USA</span>
                    </h1>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    <div className="px-2 py-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Cohorts</div>
                    {['2026', '2025', 'Historic'].map((c) => (
                        <button
                            key={c}
                            onClick={() => handleCohortChange(c as Cohort)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-all duration-200 ${activeCohort === c && viewMode === 'dashboard'
                                ? 'bg-indigo-500/10 text-indigo-400 shadow-sm'
                                : 'text-slate-500 hover:bg-slate-800/60 hover:text-slate-300'
                                }`}
                        >
                            <div className={`w-1.5 h-1.5 rounded-full transition-colors ${activeCohort === c ? 'bg-indigo-400' : 'bg-slate-700'}`} />
                            {c} Placement
                        </button>
                    ))}

                    <div className="mt-6 px-2 py-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Analysis</div>
                    <button
                        onClick={() => setViewMode('comparison')}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-all duration-200 ${viewMode === 'comparison'
                            ? 'bg-indigo-500/10 text-indigo-400 shadow-sm'
                            : 'text-slate-500 hover:bg-slate-800/60 hover:text-slate-300'
                            }`}
                    >
                        <TrendingUp size={14} /> Comparison Tool
                    </button>
                </nav>

                <div className="p-3 border-t border-slate-800/40">
                    <button
                        onClick={() => setIsFeedbackOpen(true)}
                        className="w-full flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-300 py-2 rounded-lg text-xs font-medium transition-all border border-slate-800 hover:border-slate-700"
                    >
                        <MessageSquarePlus size={13} /> Feedback
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0">

                {viewMode === 'comparison' ? (
                    <ComparisonView athletes={athletes} />
                ) : (
                    <>
                        {/* Top Bar - OMNIBAR IMPLEMENTATION */}
                        <header className="h-14 border-b border-slate-800/80 bg-slate-950/95 flex items-center justify-between px-5 backdrop-blur-xl shrink-0 relative z-[60]">
                            {/* Subtle bottom glow */}
                            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-slate-700/50 to-transparent" />

                            <div className="flex items-center gap-3 flex-1 mr-6">
                                <div className="relative flex-1 max-w-xl group">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors duration-200" size={16} />
                                    <input
                                        type="text"
                                        placeholder="Search athletes or use AI (e.g. '2026 GK under 15k')"
                                        className="bg-slate-900/70 border border-slate-700/60 text-white text-sm pl-10 pr-11 py-2 rounded-lg w-full
                                            placeholder:text-slate-500 focus:bg-slate-900 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none
                                            transition-all duration-200 shadow-inner shadow-black/20"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleMagicSearch()}
                                    />
                                    <button
                                        onClick={handleMagicSearch}
                                        disabled={isMagicSearching || !searchQuery}
                                        className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition-all duration-200 ${coachFilters
                                            ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                                            : 'hover:bg-slate-700/80 text-slate-500 hover:text-indigo-400'
                                            }`}
                                        title="Magic Search"
                                    >
                                        {isMagicSearching ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                                    </button>
                                </div>

                                {/* Gradient divider */}
                                <div className="h-5 w-px bg-gradient-to-b from-transparent via-slate-700 to-transparent" />

                                <div className="flex gap-1.5">
                                    {['All', 'Soccer', 'Golf', 'Tennis'].map(sport => (
                                        <button
                                            key={sport}
                                            onClick={() => setActiveSport(sport)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${activeSport === sport
                                                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30 shadow-sm shadow-indigo-500/10'
                                                : 'bg-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-800/60 border-transparent'
                                                }`}
                                        >
                                            {sport}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex items-center gap-3">

                                {/* ADD ATHLETE BUTTON */}
                                <button
                                    onClick={() => setIsAddModalOpen(true)}
                                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold
                                        shadow-md shadow-emerald-900/40 hover:shadow-lg hover:shadow-emerald-900/30 transition-all duration-200 active:scale-[0.97] border border-emerald-500/30"
                                >
                                    <Plus size={14} strokeWidth={2.5} /> Add Athlete
                                </button>

                                {/* Gradient divider */}
                                <div className="h-5 w-px bg-gradient-to-b from-transparent via-slate-700 to-transparent" />

                                {/* VIEW CUSTOMIZATION */}
                                <div className="relative">
                                    <button
                                        onClick={() => setShowColumnMenu(!showColumnMenu)}
                                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${showColumnMenu
                                            ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                            : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                                            }`}
                                    >
                                        <Layout size={14} />
                                        <span className="hidden lg:inline">Columns</span>
                                    </button>
                                    {showColumnMenu && (
                                        <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-4 z-[100]">
                                            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">View Presets</div>
                                            <div className="flex flex-wrap gap-2 mb-4">
                                                {Object.entries(VIEW_PRESETS).map(([name, cols]) => (
                                                    <button
                                                        key={name}
                                                        onClick={() => setVisibleColumnIds(cols as ColumnId[])}
                                                        className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[10px] border border-slate-700 text-slate-300 transition-colors"
                                                    >
                                                        {name}
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="h-px bg-slate-800 mb-3"></div>
                                            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Column Visibility</div>
                                            <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                                                {['Dynamic', 'Identity', 'Contact', 'Athletic', 'Scores', 'Predictions', 'Academic', 'Status', 'Placement', 'Financial', 'Staff', 'Links', 'AI', 'Meta'].map(cat => (
                                                    <div key={cat}>
                                                        <div className="text-[10px] font-bold text-indigo-400 mb-1 flex items-center gap-1.5 bg-slate-800/50 py-1 px-2 rounded">
                                                            {CATEGORY_ICONS[cat]} {cat}
                                                        </div>
                                                        <div className="space-y-0.5">
                                                            {ALL_COLUMNS.filter(c => c.category === cat).map(col => (
                                                                <button
                                                                    key={col.id}
                                                                    onClick={() => {
                                                                        setVisibleColumnIds(prev =>
                                                                            prev.includes(col.id)
                                                                                ? prev.filter(c => c !== col.id)
                                                                                : [...prev, col.id]
                                                                        );
                                                                    }}
                                                                    className="w-full flex items-center justify-between px-2 py-1 text-sm text-slate-300 hover:bg-slate-800 rounded group transition-colors"
                                                                >
                                                                    <span className="group-hover:text-white truncate">{col.label}</span>
                                                                    {visibleColumnIds.includes(col.id) ? <Check size={14} className="text-emerald-400 shrink-0" /> : <div className="w-3.5 h-3.5 border border-slate-600 rounded shrink-0" />}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </header>

                        {/* Coach Request Banner */}
                        {coachFilters && (
                            <div className="bg-indigo-600 text-white px-6 py-3 flex items-center justify-between animate-in slide-in-from-top-2">
                                <div className="flex items-center gap-3">
                                    <Sparkles className="text-indigo-200" size={18} />
                                    <div className="text-sm">
                                        <span className="font-bold opacity-80 uppercase tracking-wider text-xs mr-2">Coach Request Active:</span>
                                        <span className="font-bold">"{coachFilters.summary}"</span>
                                        <span className="mx-2 opacity-50">•</span>
                                        <span className="opacity-80 text-xs">Filtering by {Object.keys(coachFilters).filter(k => k !== 'summary').join(', ')}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={handleClearCoachFilters}
                                    className="flex items-center gap-1 text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition-colors font-bold"
                                >
                                    <XCircle size={14} /> Clear Request
                                </button>
                            </div>
                        )}

                        {/* Data View */}
                        <div className="flex-1 overflow-hidden flex flex-col px-6 pb-6">

                            {/* READINESS WIDGET - Only for active pipelines */}
                            {activeCohort !== 'Historic' && !coachFilters && (
                                <div className="pt-6">
                                    <ReadinessWidget
                                        athletes={filteredAthletes}
                                        activeFilter={readinessFilter}
                                        onFilterChange={setReadinessFilter}
                                        onQuickFix={handleQuickFix}
                                    />
                                </div>
                            )}

                            <div className="pt-3 mb-2 flex justify-between items-end shrink-0">
                                <div className="flex">
                                    <CohortTab label="2026 Season" value="2026" />
                                    <CohortTab label="2025 Season" value="2025" />
                                    <CohortTab label="Historical Data" value="Historic" />
                                </div>

                                <div className="flex items-center gap-2">
                                    {/* Double Click Tip - More subtle */}
                                    <div className="text-[10px] text-slate-600 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/30">
                                        <div className="w-1 h-1 rounded-full bg-indigo-500/60"></div>
                                        Double-click to edit • Shift+Click to multi-sort
                                    </div>

                                    <button
                                        onClick={() => setIsGroupedByStatus(!isGroupedByStatus)}
                                        className={`flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-md border transition-all duration-200 ${!isGroupedByStatus
                                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25'
                                            : 'bg-slate-900/50 text-slate-500 border-slate-800 hover:bg-slate-800/80 hover:text-slate-400'
                                            }`}
                                    >
                                        {isGroupedByStatus ? <AlignJustify size={12} /> : <List size={12} />}
                                        {isGroupedByStatus ? 'Pipeline View' : 'List View'}
                                    </button>
                                </div>
                            </div>

                            {/* MAIN TABLE VIEW */}
                            <div className={`flex-1 overflow-auto custom-scrollbar bg-slate-900/80 border border-slate-800/80 rounded-xl shadow-lg shadow-black/20 relative`}>
                                <table className="w-full text-left text-sm whitespace-nowrap">
                                    <thead className="bg-slate-950/95 backdrop-blur-xl text-slate-500 text-[10px] font-semibold uppercase tracking-wider">
                                        <tr>
                                            {/* Name is always fixed */}
                                            <th
                                                className="sticky left-0 top-0 z-50 px-4 py-2.5 cursor-pointer hover:text-slate-300 transition-colors group bg-slate-950 border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)]"
                                                onClick={(e) => handleSort('fullName', e)}
                                            >
                                                <div className="flex items-center gap-1">
                                                    Athlete
                                                    {sortConfigs.find(c => c.key === 'fullName') ? (
                                                        sortConfigs.find(c => c.key === 'fullName')?.direction === 'asc' ? <ArrowUp size={14} className="text-indigo-400" /> : <ArrowDown size={14} className="text-indigo-400" />
                                                    ) : <ArrowUpDown size={14} className="opacity-0 group-hover:opacity-50" />}

                                                    {/* Sort Order Badge */}
                                                    {sortConfigs.length > 1 && sortConfigs.findIndex(c => c.key === 'fullName') > -1 && (
                                                        <span className="ml-1 text-[9px] bg-indigo-500 text-white w-3.5 h-3.5 flex items-center justify-center rounded-full font-bold">
                                                            {sortConfigs.findIndex(c => c.key === 'fullName') + 1}
                                                        </span>
                                                    )}
                                                </div>
                                            </th>
                                            {/* Dynamic Headers */}
                                            {visibleColumnIds.map(colId => {
                                                const colDef = ALL_COLUMNS.find(c => c.id === colId);
                                                if (!colDef) return null;

                                                const sortIndex = sortConfigs.findIndex(c => c.key === colId || (colId === 'scores_composite' && c.key === 'scores.athletic'));
                                                const isSorted = sortIndex > -1;

                                                return (
                                                    <th
                                                        key={colId}
                                                        className={`sticky top-0 z-30 bg-slate-950/95 px-4 py-2.5 ${colDef.width} ${colDef.sortable ? 'cursor-pointer hover:text-slate-300' : ''} transition-colors group`}
                                                        onClick={(e) => colDef.sortable && handleSort(colId, e)}
                                                    >
                                                        <div className="flex items-center gap-1">
                                                            {colDef.label}
                                                            {colDef.sortable && (
                                                                isSorted ? (
                                                                    sortConfigs[sortIndex].direction === 'asc' ? <ArrowUp size={12} className="text-indigo-400" /> : <ArrowDown size={12} className="text-indigo-400" />
                                                                ) : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-40" />
                                                            )}
                                                            {/* Sort Order Badge */}
                                                            {sortConfigs.length > 1 && isSorted && (
                                                                <span className="ml-0.5 text-[8px] bg-indigo-500 text-white w-3 h-3 flex items-center justify-center rounded-full font-bold">
                                                                    {sortIndex + 1}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </th>
                                                );
                                            })}
                                            <th className="sticky right-0 top-0 z-50 px-4 py-2.5 text-right bg-slate-950 border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)]">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800">
                                        {/* Loading State */}
                                        {athletesLoading && (
                                            <tr>
                                                <td colSpan={visibleColumnIds.length + 2} className="p-16 text-center">
                                                    <div className="flex flex-col items-center gap-4">
                                                        <Loader2 size={40} className="animate-spin text-indigo-400" />
                                                        <div className="text-slate-400">
                                                            <p className="font-medium">Loading {activeCohort === 'Historic' ? 'historical data' : 'athletes'}...</p>
                                                            {activeCohort === 'Historic' && (
                                                                <p className="text-xs text-slate-500 mt-1">This may take a moment for 700+ athletes</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                        {/* Empty State */}
                                        {!athletesLoading && filteredAthletes.length === 0 && (
                                            <tr>
                                                <td colSpan={visibleColumnIds.length + 2} className="p-12 text-center text-slate-500">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <Search size={32} className="opacity-20" />
                                                        <p>No athletes found matching your current filters.</p>
                                                        {coachFilters && <p className="text-indigo-400 text-xs">Try clearing the magic search request.</p>}
                                                        {readinessFilter !== 'All' && <p className="text-indigo-400 text-xs">Showing only: <strong>{readinessFilter}</strong> profiles.</p>}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                        {groupedAthletes.map(([status, athletes]) => (
                                            <React.Fragment key={status}>
                                                {/* Group Header (Only if Grouped) */}
                                                {isGroupedByStatus && (
                                                    <tr
                                                        className="bg-slate-800/50 hover:bg-slate-800 cursor-pointer transition-colors"
                                                        onClick={() => toggleGroup(status)}
                                                    >
                                                        {/* Sticky Placeholder for Group Header */}
                                                        <td className="sticky left-0 z-40 bg-slate-900 border-r border-slate-800 px-4 py-2 border-b border-slate-700/50 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.5)]">
                                                            <div className="flex items-center gap-2">
                                                                {collapsedGroups[status] ? <ChevronRight size={16} className="text-slate-400" /> : <ChevronUp size={16} className="text-slate-400" />}
                                                                <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide border ${getStatusColor(status)}`}>
                                                                    {status}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td colSpan={visibleColumnIds.length + 1} className="px-4 py-2 border-b border-slate-700/50">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-xs text-slate-500 font-mono">({athletes.length})</span>
                                                                <div className="h-px bg-slate-700 flex-1 ml-2 opacity-50"></div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}

                                                {/* Group Rows */}
                                                {(!isGroupedByStatus || !collapsedGroups[status]) && athletes.map((athlete) => (
                                                    <tr key={athlete.id} className="hover:bg-slate-800/40 transition-all duration-150 group border-b border-slate-800/40">

                                                        {/* Fixed Name Col */}
                                                        <td className="sticky left-0 z-20 px-4 py-2.5 bg-slate-900/95 group-hover:bg-slate-850 border-r border-slate-800/60 shadow-[4px_0_12px_-2px_rgba(0,0,0,0.6)]">
                                                            <div className="flex items-center gap-2.5">
                                                                {/* DATA HEALTH RING - Small interactive for list */}
                                                                <div className="shrink-0">
                                                                    <DataHealthRing
                                                                        athlete={athlete}
                                                                        size="sm"
                                                                        interactive={true}
                                                                        onFix={(field) => {
                                                                            setAthleteFocusField(field);
                                                                            setSelectedAthlete(athlete);
                                                                        }}
                                                                    />
                                                                </div>
                                                                <div
                                                                    className="cursor-pointer group/name min-w-0"
                                                                    onClick={() => { setAthleteFocusField(null); setSelectedAthlete(athlete); }}
                                                                >
                                                                    <div className="font-medium text-sm text-white group-hover/name:text-indigo-400 transition-colors truncate">{athlete.fullName}</div>
                                                                    <div className="text-[10px] text-slate-500 leading-tight">{athlete.citizenship}</div>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Dynamic Cols */}
                                                        {visibleColumnIds.map(colId => (
                                                            <td key={colId} className="px-4 py-2.5 text-sm">
                                                                {renderCell(athlete, colId)}
                                                            </td>
                                                        ))}

                                                        <td className="sticky right-0 z-20 px-3 py-2.5 text-right bg-slate-900/95 group-hover:bg-slate-850 border-l border-slate-800/60 shadow-[-4px_0_12px_-2px_rgba(0,0,0,0.6)]">
                                                            <div className="flex items-center justify-end gap-0.5">
                                                                {/* Share Action */}
                                                                <button
                                                                    onClick={() => setShareAthlete(athlete)}
                                                                    className="text-slate-600 hover:text-slate-400 p-1.5 rounded-md hover:bg-slate-700/50 transition-all"
                                                                    title="Share Profile"
                                                                >
                                                                    <Share2 size={13} />
                                                                </button>

                                                                <button
                                                                    onClick={() => { setAthleteFocusField(null); setSelectedAthlete(athlete); }}
                                                                    className="text-slate-500 hover:text-white font-medium text-[10px] px-2.5 py-1 rounded-md hover:bg-slate-700/50 transition-all uppercase tracking-wide"
                                                                >
                                                                    View
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </React.Fragment>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </main>

            {/* Slide-over Drawer with Edit Capability */}
            {selectedAthlete && (
                <AthleteDrawer
                    athlete={selectedAthlete}
                    allAthletes={athletes}
                    initialFocus={athleteFocusField}
                    onClose={() => { setSelectedAthlete(null); setAthleteFocusField(null); }}
                    onSave={handleUpdateAthlete}
                    onShare={(athlete) => setShareAthlete(athlete)}
                />
            )}

            {/* Placement Modal - Triggered when status changes to 'Placed' */}
            <PlacementModal
                isOpen={!!placingAthlete}
                athlete={placingAthlete}
                onClose={() => setPlacingAthlete(null)}
                onConfirm={handlePlacementConfirm}
            />

            {/* Quick Share Modal */}
            <QuickShareModal
                athlete={shareAthlete}
                onClose={() => setShareAthlete(null)}
            />

            {/* Feedback Modal */}
            <FeedbackModal isOpen={isFeedbackOpen} onClose={() => setIsFeedbackOpen(false)} />

            {/* Add Athlete Modal */}
            <AddAthleteModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onAdd={handleAddAthlete}
            />

            {/* Import Modal */}
            <DataImportModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onImport={handleImportAthletes}
            />
        </div>
    );
};

export default App;
