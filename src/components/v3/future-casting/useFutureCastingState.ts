/**
 * useFutureCastingState - State management hook for Future-Casting Engine
 *
 * Encapsulates all state, effects, and derived calculations.
 */

import { useState, useMemo, useEffect } from 'react';
import { Athlete, SeasonStat } from '../types';
import { findBestHistoricMatch, calculateProjection, calculateSimilarity, getLeagueMultiplier } from '../scoringEngine';
import { calculateSeasonImpact } from '../SeasonRow';

interface UseFutureCastingStateProps {
    athletes: Athlete[];
}

export interface FormGuideData {
    left: SeasonStat[];
    right: SeasonStat[];
    leftTrend: 'up' | 'down' | 'flat';
    rightTrend: 'up' | 'down' | 'flat';
    sosDiff: number;
}

export interface AggregateStats {
    games: number;
    starts: number;
    minutes: number;
    goals: number;
    assists: number;
    cleanSheets: number;
    conceded: number;
}

export interface HistoriesData {
    left: SeasonStat[];
    right: SeasonStat[];
    rightCollege: SeasonStat[];
}

export function useFutureCastingState({ athletes }: UseFutureCastingStateProps) {
    // Selection State
    const [leftId, setLeftId] = useState<string>('');
    const [rightId, setRightId] = useState<string>('');
    const [manualOverride, setManualOverride] = useState(false);

    // UI State
    const [showHistory, setShowHistory] = useState(false);
    const [showPitchDrawer, setShowPitchDrawer] = useState(false);
    const [activeTone, setActiveTone] = useState<'Legacy' | 'Upgrade' | 'SMS'>('Legacy');
    const [pitchText, setPitchText] = useState('');
    const [copyState, setCopyState] = useState<'idle' | 'text' | 'image'>('idle');

    // Initialize leftId when athletes load
    useEffect(() => {
        if (!leftId && athletes.length > 0) {
            setLeftId(athletes[0].id);
        }
    }, [athletes, leftId]);

    // Derived athletes
    const leftAthlete = athletes.find(a => a.id === leftId);
    const rightAthlete = athletes.find(a => a.id === rightId);

    // Auto-match engine
    useEffect(() => {
        if (leftAthlete && !manualOverride) {
            const bestMatch = findBestHistoricMatch(leftAthlete, athletes);
            if (bestMatch) setRightId(bestMatch.id);
        }
    }, [leftId, manualOverride, athletes, leftAthlete]);

    // Similarity score
    const similarityScore = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return 0;
        return calculateSimilarity(leftAthlete, rightAthlete);
    }, [leftAthlete, rightAthlete]);

    // Projection
    const projection = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return null;
        return calculateProjection(leftAthlete, rightAthlete);
    }, [leftAthlete, rightAthlete]);

    // Form guide data
    const formGuide = useMemo((): FormGuideData | null => {
        if (!leftAthlete || !rightAthlete) return null;

        const getWindow = (history: SeasonStat[], isAlumni: boolean) => {
            const sorted = [...history].sort((a, b) => {
                const getYear = (s: string) => parseInt(s.replace(/^\D+/g, '')) || 0;
                return getYear(a.season) - getYear(b.season);
            });

            if (isAlumni) {
                const collegeIdx = sorted.findIndex(h => h.type === 'college');
                if (collegeIdx === -1) return sorted.slice(-3);
                return sorted.slice(Math.max(0, collegeIdx - 3), collegeIdx);
            }
            return sorted.slice(-3);
        };

        const leftWindow = getWindow(leftAthlete.history, false);
        const rightWindow = getWindow(rightAthlete.history, true);

        const getAvgMult = (window: SeasonStat[]) => {
            if (!window.length) return 0;
            return window.reduce((acc, s) => acc + getLeagueMultiplier(s.league), 0) / window.length;
        };

        const getTrend = (window: SeasonStat[], pos: string): 'up' | 'down' | 'flat' => {
            if (window.length < 2) return 'flat';
            const first = calculateSeasonImpact(window[0], pos.includes('GK'));
            const last = calculateSeasonImpact(window[window.length - 1], pos.includes('GK'));
            if (last - first > 0.5) return 'up';
            if (first - last > 0.5) return 'down';
            return 'flat';
        };

        return {
            left: leftWindow,
            right: rightWindow,
            leftTrend: getTrend(leftWindow, leftAthlete.position.primary),
            rightTrend: getTrend(rightWindow, rightAthlete.position.primary),
            sosDiff: getAvgMult(leftWindow) - getAvgMult(rightWindow),
        };
    }, [leftAthlete, rightAthlete]);

    // Histories
    const histories = useMemo((): HistoriesData | null => {
        if (!leftAthlete || !rightAthlete) return null;
        return {
            left: leftAthlete.history,
            right: rightAthlete.history.filter(h => h.type !== 'college'),
            rightCollege: rightAthlete.history.filter(h => h.type === 'college'),
        };
    }, [leftAthlete, rightAthlete]);

    // Aggregates
    const calcAggregates = (hist: SeasonStat[]): AggregateStats => ({
        games: hist.reduce((a, b) => a + b.games, 0),
        starts: hist.reduce((a, b) => a + b.starts, 0),
        minutes: hist.reduce((a, b) => a + b.minutes, 0),
        goals: hist.reduce((a, b) => a + b.goals, 0),
        assists: hist.reduce((a, b) => a + b.assists, 0),
        cleanSheets: hist.reduce((a, b) => a + (b.cleanSheets || 0), 0),
        conceded: hist.reduce((a, b) => a + (b.goalsConceded || 0), 0),
    });

    const preCollegeAggs = useMemo(() => {
        if (!histories) return null;
        return { left: calcAggregates(histories.left), right: calcAggregates(histories.right) };
    }, [histories]);

    const collegeAggs = useMemo(() => {
        if (!histories?.rightCollege?.length) return null;
        return calcAggregates(histories.rightCollege);
    }, [histories]);

    // Chart data
    const chartData = useMemo(() => {
        if (!projection || !rightAthlete?.collegeCareer) return [];
        return rightAthlete.collegeCareer.progression.map((p, i) => ({
            name: p.year,
            alumni: p.minutes,
            prospect: i === 0 ? projection.minutes : null,
        }));
    }, [projection, rightAthlete]);

    // Handlers
    const handleLeftChange = (id: string) => {
        setLeftId(id);
        setManualOverride(false);
    };

    const handleRightChange = (id: string) => {
        setRightId(id);
        setManualOverride(true);
    };

    const handleCopyText = () => {
        navigator.clipboard.writeText(pitchText);
        setCopyState('text');
        setTimeout(() => setCopyState('idle'), 2000);
    };

    const isGK = leftAthlete
        ? ['GK', 'Goalkeeper'].some(p => leftAthlete.position.primary.includes(p))
        : false;

    return {
        // Selection
        leftId,
        rightId,
        leftAthlete,
        rightAthlete,
        handleLeftChange,
        handleRightChange,

        // UI State
        showHistory,
        setShowHistory,
        showPitchDrawer,
        setShowPitchDrawer,
        activeTone,
        setActiveTone,
        pitchText,
        copyState,
        setCopyState,
        handleCopyText,

        // Derived Data
        similarityScore,
        projection,
        formGuide,
        histories,
        preCollegeAggs,
        collegeAggs,
        chartData,
        isGK,
    };
}
