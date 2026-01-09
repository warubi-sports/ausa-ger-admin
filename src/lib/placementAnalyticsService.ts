/**
 * Placement Analytics Service
 *
 * Provides:
 * 1. Aggregate placement statistics via RPC
 * 2. Similar athlete matching for placement prediction
 * 3. Division probability calculations
 */

import { supabase } from './supabaseClient';

// ============================================================================
// Types
// ============================================================================

export interface PlacementStats {
    total_placed: number;
    total_athletes: number;
    by_division: Record<string, number>;
    by_sport: Record<string, number>;
    division_profiles: Record<string, DivisionProfile>;
}

export interface DivisionProfile {
    count: number;
    avg_athletic: number | null;
    avg_sat: number | null;
    avg_height_cm: number | null;
    top_positions: { position: string; count: number }[];
}

export interface TimelineEntry {
    month: string;
    total: number;
    d1: number;
    d2: number;
    naia: number;
    njcaa: number;
    d3: number;
}

export interface SimilarMatch {
    athlete: PlacedAthlete;
    similarity: number;
    reasons: string[];
}

export interface PlacedAthlete {
    id: string;
    full_name: string;
    sport: string;
    gender: string;
    position_primary: string;
    athletic_score: number | null;
    sat_score: number | null;
    height_cm: number | null;
    university_division: string;
    university_committed: string;
}

export interface PlacementPrediction {
    canPredict: boolean;
    matches: SimilarMatch[];
    probabilities: { division: string; probability: number; matchCount: number }[];
    bestFit: { division: string; probability: number } | null;
    confidence: 'High' | 'Medium' | 'Low';
}

// ============================================================================
// RPC Functions
// ============================================================================

/**
 * Fetch aggregate placement statistics
 */
export async function getPlacementStats(): Promise<PlacementStats> {
    const { data, error } = await supabase.rpc('get_placement_stats');
    if (error) throw error;
    return data as PlacementStats;
}

/**
 * Fetch placement timeline (last 2 years by month)
 */
export async function getPlacementTimeline(): Promise<TimelineEntry[]> {
    const { data, error } = await supabase.rpc('get_placement_timeline');
    if (error) throw error;
    return data as TimelineEntry[];
}

// ============================================================================
// Similar Athlete Matching
// ============================================================================

/**
 * Find placed athletes similar to the target
 */
export function findSimilarPlacements(
    target: {
        id: string;
        sport?: string;
        gender?: string;
        position_primary?: string;
        athletic_score?: number | null;
        sat_score?: number | null;
        height_cm?: number | null;
    },
    placedAthletes: PlacedAthlete[],
    options: { limit?: number; minSimilarity?: number } = {}
): SimilarMatch[] {
    const { limit = 5, minSimilarity = 40 } = options;

    // Filter candidates: same sport, same gender, has division data
    const candidates = placedAthletes.filter(a =>
        a.id !== target.id &&
        a.university_division &&
        a.university_division !== 'Unknown' &&
        (!target.sport || !a.sport || normalizeSport(a.sport) === normalizeSport(target.sport)) &&
        (!target.gender || !a.gender || a.gender === target.gender)
    );

    // Score each candidate
    const scored = candidates.map(candidate => {
        const { score, reasons } = calculateSimilarityWithReasons(target, candidate);
        return {
            athlete: candidate,
            similarity: score,
            reasons,
        };
    });

    // Filter, sort, and limit
    return scored
        .filter(s => s.similarity >= minSimilarity)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit);
}

/**
 * Predict division from similar matches
 */
export function predictPlacement(matches: SimilarMatch[]): PlacementPrediction {
    if (matches.length === 0) {
        return {
            canPredict: false,
            matches: [],
            probabilities: [],
            bestFit: null,
            confidence: 'Low',
        };
    }

    // Weight by similarity score
    const weights: Record<string, { weight: number; count: number }> = {};
    let totalWeight = 0;

    matches.forEach(m => {
        const div = m.athlete.university_division;
        const weight = m.similarity;
        if (!weights[div]) {
            weights[div] = { weight: 0, count: 0 };
        }
        weights[div].weight += weight;
        weights[div].count += 1;
        totalWeight += weight;
    });

    // Convert to probabilities
    const probabilities = Object.entries(weights)
        .map(([division, { weight, count }]) => ({
            division,
            probability: Math.round((weight / totalWeight) * 100),
            matchCount: count,
        }))
        .sort((a, b) => b.probability - a.probability);

    // Determine confidence
    const topMatch = matches[0];
    const confidence: 'High' | 'Medium' | 'Low' =
        topMatch.similarity >= 75 && matches.length >= 3 ? 'High' :
        topMatch.similarity >= 55 && matches.length >= 2 ? 'Medium' : 'Low';

    return {
        canPredict: true,
        matches,
        probabilities,
        bestFit: probabilities[0] || null,
        confidence,
    };
}

// ============================================================================
// Similarity Calculation
// ============================================================================

function calculateSimilarityWithReasons(
    target: {
        position_primary?: string;
        athletic_score?: number | null;
        sat_score?: number | null;
        height_cm?: number | null;
    },
    candidate: PlacedAthlete
): { score: number; reasons: string[] } {
    let score = 0;
    const reasons: string[] = [];

    // Position match (30 points)
    if (target.position_primary && candidate.position_primary) {
        const targetPos = target.position_primary.toLowerCase();
        const candPos = candidate.position_primary.toLowerCase();
        if (targetPos === candPos) {
            score += 30;
            reasons.push(`Same position (${candidate.position_primary})`);
        } else if (getPositionCategory(targetPos) === getPositionCategory(candPos)) {
            score += 20;
            reasons.push(`Similar position type`);
        }
    } else {
        score += 15; // No position data to compare
    }

    // Athletic score similarity (30 points)
    if (target.athletic_score != null && candidate.athletic_score != null) {
        const diff = Math.abs(target.athletic_score - candidate.athletic_score);
        if (diff <= 0.5) {
            score += 30;
            reasons.push('Nearly identical athletic profile');
        } else if (diff <= 1.0) {
            score += 25;
            reasons.push('Similar athletic ability');
        } else if (diff <= 1.5) {
            score += 15;
        } else {
            score += 5;
        }
    } else {
        score += 15; // No score data
    }

    // Height similarity (20 points)
    if (target.height_cm != null && candidate.height_cm != null) {
        const diff = Math.abs(target.height_cm - candidate.height_cm);
        if (diff <= 3) {
            score += 20;
            reasons.push('Similar physical profile');
        } else if (diff <= 5) {
            score += 15;
        } else if (diff <= 8) {
            score += 10;
        } else {
            score += 5;
        }
    } else {
        score += 10; // No height data
    }

    // Academic similarity (20 points)
    if (target.sat_score != null && candidate.sat_score != null) {
        const diff = Math.abs(target.sat_score - candidate.sat_score);
        if (diff <= 50) {
            score += 20;
            reasons.push('Comparable academics');
        } else if (diff <= 100) {
            score += 15;
        } else if (diff <= 150) {
            score += 10;
        } else {
            score += 5;
        }
    } else {
        score += 10; // No SAT data
    }

    return { score, reasons: reasons.slice(0, 3) };
}

function getPositionCategory(pos: string): string {
    const p = pos.toLowerCase();
    if (['gk', 'goalkeeper', 'goalie'].some(x => p.includes(x))) return 'goalkeeper';
    if (['cb', 'center back', 'defender'].some(x => p.includes(x)) && !p.includes('full')) return 'defender';
    if (['lb', 'rb', 'fullback', 'wb', 'lwb', 'rwb'].some(x => p.includes(x))) return 'fullback';
    if (['lw', 'rw', 'winger', 'lm', 'rm'].some(x => p.includes(x))) return 'winger';
    if (['st', 'cf', 'striker', 'forward'].some(x => p.includes(x))) return 'forward';
    return 'midfielder';
}

function normalizeSport(sport: string): string {
    // Handle typos in data
    const s = sport.toLowerCase().trim();
    if (s.includes('soccer') || s.includes('socccer') || s.includes('socceer')) {
        return s.startsWith('w') ? 'w soccer' : 'soccer';
    }
    return s;
}
