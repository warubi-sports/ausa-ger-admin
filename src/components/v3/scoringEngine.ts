
// ... (Previous existing code: imports, league bonuses, etc.) ...
import { Athlete, CoachRequestFilters, AthleticBreakdown, AcademicBreakdown, University, MatchBreakdown } from './types';

// 1. LEAGUE MULTIPLIERS (The "Resume" Factor)
const LEAGUE_BONUS: Record<string, number> = {
  // Top Tier (+2.5 to +3.0)
  'bundesliga': 3.0,
  'premier league': 3.0,
  'mls next pro': 2.5,
  '2. bundesliga': 2.5,
  
  // High Tier (+1.5 to +2.0)
  'regionalliga': 2.0,
  'u19 bundesliga': 2.0,
  'mls next': 2.0,
  'ecnl': 1.8,
  '3. liga': 1.5,
  
  // Mid Tier (+0.5 to +1.0)
  'oberliga': 1.0,
  'u17 bundesliga': 1.0,
  'u19 regionalliga': 0.8,
  'gal': 0.8,
  'ea sports': 0.8,
  
  // Lower Tier (0 to -1.0)
  'verbandsliga': 0.0,
  'landesliga': -0.5,
  'bezirksliga': -1.0,
  'kreisliga': -1.5,
  'u19 landesliga': -1.0,
};

export const getLeagueMultiplier = (leagueName: string): number => {
  const normalized = leagueName.toLowerCase().trim();
  
  // Exact Match
  if (LEAGUE_BONUS[normalized] !== undefined) return LEAGUE_BONUS[normalized];
  
  // Partial Match
  for (const [key, val] of Object.entries(LEAGUE_BONUS)) {
    if (normalized.includes(key)) return val;
  }
  
  return 0; // Default Neutral
};

export const getLeagueTierInfo = (leagueName: string) => {
    const bonus = getLeagueMultiplier(leagueName);
    
    if (bonus >= 2.0) return { label: 'Elite', bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' };
    if (bonus >= 1.0) return { label: 'Competitive', bg: 'bg-indigo-500/10', text: 'text-indigo-400', border: 'border-indigo-500/30' };
    if (bonus >= 0) return { label: 'Regional', bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' };
    return { label: 'Local', bg: 'bg-slate-700/30', text: 'text-slate-400', border: 'border-slate-600' };
};

// 2. POSITION CATEGORIES
const getPositionCategory = (pos: string): 'forward' | 'winger' | 'midfielder' | 'defender' | 'fullback' | 'goalkeeper' => {
  const p = pos.toLowerCase();
  if (['gk', 'goalkeeper', 'goalie'].some(x => p.includes(x))) return 'goalkeeper';
  if (['cb', 'center back', 'defender'].some(x => p.includes(x)) && !p.includes('wing') && !p.includes('full')) return 'defender';
  if (['lb', 'rb', 'fullback', 'wb', 'lwb', 'rwb'].some(x => p.includes(x))) return 'fullback';
  if (['lw', 'rw', 'winger', 'lm', 'rm'].some(x => p.includes(x))) return 'winger';
  if (['st', 'cf', 'striker', 'forward'].some(x => p.includes(x))) return 'forward';
  return 'midfielder'; // Default fallback
};

// 3. PHYSICAL BONUS CALCULATOR
const calculatePhysicalBonus = (athlete: Athlete, category: string): number => {
  let bonus = 0;
  const h = athlete.heightCm;

  // Height Bonus
  if (category === 'goalkeeper') {
      if (h >= 192) bonus += 1.5;
      else if (h >= 188) bonus += 1.0;
      else if (h >= 185) bonus += 0.5;
  } else if (category === 'defender') {
      if (h >= 190) bonus += 1.0;
      else if (h >= 185) bonus += 0.5;
  }

  // Speed Bonus (Sprint 30m)
  if (athlete.sprint30m) {
      if (athlete.sprint30m <= 3.90) bonus += 1.5; // Elite Speed
      else if (athlete.sprint30m <= 4.05) bonus += 1.0; // Very Fast
      else if (athlete.sprint30m <= 4.20) bonus += 0.5; // Good
  }

  return bonus;
};

// 4. DOMINANCE CALCULATOR (Stats)
const calculateDominanceBonus = (athlete: Athlete): number => {
    if (!athlete.history || athlete.history.length === 0) return 0;
    
    // Look at last season
    const lastSeason = athlete.history[athlete.history.length - 1];
    let bonus = 0;

    // Starter Bonus
    if (lastSeason.games > 10) {
        const startRatio = lastSeason.starts / lastSeason.games;
        if (startRatio >= 0.9) bonus += 0.5;
    }

    // Minutes Bonus
    if (lastSeason.minutes > 1800) bonus += 0.5;

    // Production Bonus
    const isGK = athlete.position.primary.includes('GK');
    if (isGK) {
        if (lastSeason.cleanSheets && lastSeason.cleanSheets >= 8) bonus += 0.5;
    } else {
        if (lastSeason.goals + lastSeason.goals + lastSeason.assists > 10) bonus += 0.5;
    }

    return bonus;
}

// --- MAIN DETERMINISTIC ATHLETIC CALCULATOR ---
export const calculateAthleticScore = (athlete: Athlete): AthleticBreakdown => {
    const base = 5.0; // Everyone starts average
    
    // 1. League
    let leagueName = '';
    if (athlete.history.length > 0) {
        leagueName = athlete.history[athlete.history.length - 1].league;
    }
    const leagueBonus = getLeagueMultiplier(leagueName);

    // 2. Physical
    const category = getPositionCategory(athlete.position.primary);
    const physicalBonus = calculatePhysicalBonus(athlete, category);

    // 3. Dominance
    const dominanceBonus = calculateDominanceBonus(athlete);

    // Total Calculation
    let total = base + leagueBonus + physicalBonus + dominanceBonus;
    
    // Clamp between 2.0 and 9.9 (10 is reserved for God tier manual override)
    total = Math.max(2.0, Math.min(9.9, total));

    return {
        base,
        leagueBonus,
        physicalBonus,
        dominanceBonus,
        total: parseFloat(total.toFixed(1))
    };
};

// --- MAIN DETERMINISTIC ACADEMIC CALCULATOR ---
export const calculateAcademicScore = (athlete: Athlete): AcademicBreakdown => {
    // Base: GPA * 2.0 (e.g. 4.0 = 8.0, 3.0 = 6.0)
    // We adjust scale slightly so 3.5 is "Good" (7.0)
    let gpaScore = (athlete.academic.gpa || 0) * 2.2; 
    
    // SAT Bonus
    let satBonus = 0;
    if (athlete.academic.sat) {
        if (athlete.academic.sat >= 1300) satBonus = 1.0;
        else if (athlete.academic.sat >= 1100) satBonus = 0.5;
    }

    // TOEFL Penalty
    let toeflPenalty = 0;
    if (athlete.academic.toefl && athlete.academic.toefl < 70) {
        toeflPenalty = -1.5;
    }

    let total = gpaScore + satBonus + toeflPenalty;
    total = Math.max(1.0, Math.min(10.0, total));

    return {
        base: parseFloat(gpaScore.toFixed(1)),
        satBonus,
        toeflPenalty,
        total: parseFloat(total.toFixed(1))
    };
};


// --- UPDATED WEIGHTED COACH MATCHING ENGINE ---
export const calculateCoachFitScore = (athlete: Athlete, filters: CoachRequestFilters): number => {
    let score = 0;
    let maxScore = 100;

    // 1. POSITION (Weight: 30pts)
    // ----------------------------------------------------------------
    if (filters.position) {
        const req = filters.position.toLowerCase();
        const prim = athlete.position.primary.toLowerCase();
        const sec = (athlete.position.secondary || '').toLowerCase();
        
        if (prim.includes(req) || req.includes(prim)) {
            score += 30; // Exact match
        } else if (sec.includes(req)) {
            score += 25; // Secondary match
        } else {
            const reqCat = getPositionCategory(req);
            const athCat = getPositionCategory(prim);
            if (reqCat === athCat) {
                score += 15; // Same group (e.g. "Defender" matched with "CB")
            } else {
                // Mismatch (0pts)
            }
        }
    } else {
        score += 30; // No preference specified
    }

    // 2. PHYSICAL & ATHLETIC (Weight: 20pts)
    // ----------------------------------------------------------------
    let physScore = 0;
    if (filters.minHeight) {
        const diff = (athlete.heightCm || 0) - filters.minHeight;
        if (diff >= 0) physScore += 20;
        else if (diff >= -3) physScore += 15; // Close (within 3cm)
        else if (diff >= -5) physScore += 5; // Acceptable (within 5cm)
    } else {
        physScore += 20; // No height pref
    }
    
    // Adjust if Athletic Score req exists
    if (filters.minAthleticScore) {
        // Split the 20pts between Height and Quality if both exist
        const splitFactor = filters.minHeight ? 0.5 : 1.0;
        physScore = physScore * splitFactor; // Scale down height contribution
        
        const effectiveScore = athlete.scores.eyeTest || athlete.scores.athletic;
        if (effectiveScore >= filters.minAthleticScore) physScore += (20 * splitFactor);
        else if (effectiveScore >= filters.minAthleticScore - 1) physScore += (10 * splitFactor);
    }
    score += physScore;

    // 3. BUDGET (Weight: 20pts)
    // ----------------------------------------------------------------
    if (filters.maxBudget !== undefined && filters.maxBudget > 0) {
        const athMin = athlete.budget.min;
        if (athMin <= filters.maxBudget) {
            score += 20;
        } else {
            const over = athMin - filters.maxBudget;
            if (over <= 2000) score += 15; // Slightly over
            else if (over <= 5000) score += 5; // Moderately over
            // > 5000 over = 0pts
        }
    } else {
        score += 20; // No budget constraint or "Full Ride" logic handled elsewhere
    }

    // 4. LEVEL / PREDICTION (Weight: 15pts)
    // ----------------------------------------------------------------
    if (filters.targetLevels && filters.targetLevels.length > 0) {
        let levelMatch = 0;
        // Check if athlete matches ANY of the target levels
        const isMatch = filters.targetLevels.some(lvl => {
            const l = lvl.toLowerCase();
            if (l.includes('d1') && athlete.predictions.d1 === 'High') return true;
            if (l.includes('d2') && (athlete.predictions.d2 === 'High' || athlete.predictions.d1 === 'Medium')) return true;
            if (l.includes('naia') && athlete.predictions.naia === 'High') return true;
            if (l.includes('njcaa') && athlete.predictions.njcaa === 'High') return true;
            return false;
        });

        if (isMatch) score += 15;
        else score += 5; // Participation points?
    } else {
        score += 15;
    }

    // 5. SPECIFICS (Weight: 15pts)
    // ----------------------------------------------------------------
    // Shared pot for: Strong Foot, Citizenship, GPA
    const specificPointsPerItem = 15; 
    let specificScore = 0;
    let specificCount = 0;
    let specificHits = 0;

    // Check Foot
    if (filters.strongFoot && filters.strongFoot !== 'Both') {
        specificCount++;
        if (athlete.strongFoot === filters.strongFoot || athlete.strongFoot === 'Both') {
            specificHits++;
        }
    }

    // Check Citizenship
    if (filters.citizenship) {
        specificCount++;
        const reqCit = filters.citizenship.toLowerCase();
        const athCit = (athlete.citizenship || '').toLowerCase();
        if (athCit.includes(reqCit)) specificHits++;
    }

    // Check GPA
    if (filters.minGpa) {
        specificCount++;
        if (athlete.academic.gpa >= filters.minGpa) specificHits++;
    }

    if (specificCount > 0) {
        // Calculate ratio of hits
        score += (specificHits / specificCount) * 15;
    } else {
        score += 15; // No specifics required
    }

    return Math.round(score);
};

export const calculateSimilarity = (target: Athlete, candidate: Athlete): number => {
    if (target.id === candidate.id) return 0;

    // Must match: gender, sport, position category
    if (target.gender && candidate.gender && target.gender !== candidate.gender) return 0;
    if (target.sport && candidate.sport && target.sport !== candidate.sport) return 0;
    if (getPositionCategory(target.position.primary) !== getPositionCategory(candidate.position.primary)) return 0;

    let score = 0;
    
    // 1. ATHLETIC SCORE (Algo)
    const scoreDiff = Math.abs(target.scores.athletic - candidate.scores.athletic);
    score += Math.max(0, 100 - (scoreDiff * 50)) * 0.30;

    // 2. LEAGUE LEVEL
    const getLevel = (a: Athlete) => a.history.length ? getLeagueMultiplier(a.history[a.history.length-1].league) : 0;
    const levelDiff = Math.abs(getLevel(target) - getLevel(candidate)); 
    score += Math.max(0, 100 - (levelDiff * 66)) * 0.30;

    // 3. PHYSICAL
    const heightDiff = Math.abs(target.heightCm - candidate.heightCm);
    score += Math.max(0, 100 - (heightDiff * 5)) * 0.20;

    // 4. ACADEMIC
    const gpaDiff = Math.abs(target.academic.gpa - candidate.academic.gpa);
    score += Math.max(0, 100 - (gpaDiff * 30)) * 0.20;

    return Math.round(score);
}

// --- MATCH BREAKDOWN: Explains WHY athletes match ---
export const calculateSimilarityBreakdown = (prospect: Athlete, alumni: Athlete): MatchBreakdown | null => {
    // Early exit if fundamentally incompatible
    if (prospect.id === alumni.id) return null;
    if (prospect.gender && alumni.gender && prospect.gender !== alumni.gender) return null;
    if (prospect.sport && alumni.sport && prospect.sport !== alumni.sport) return null;
    if (getPositionCategory(prospect.position.primary) !== getPositionCategory(alumni.position.primary)) return null;

    // Calculate individual factor scores
    const scoreDiff = Math.abs(prospect.scores.athletic - alumni.scores.athletic);
    const athleticScore = Math.round(Math.max(0, 100 - (scoreDiff * 50)));

    const getLevel = (a: Athlete) => a.history.length ? getLeagueMultiplier(a.history[a.history.length - 1].league) : 0;
    const prospectLevel = getLevel(prospect);
    const alumniLevel = getLevel(alumni);
    const levelDiff = Math.abs(prospectLevel - alumniLevel);
    const leagueScore = Math.round(Math.max(0, 100 - (levelDiff * 66)));

    const heightDiff = Math.abs((prospect.heightCm || 0) - (alumni.heightCm || 0));
    const heightScore = Math.round(Math.max(0, 100 - (heightDiff * 5)));

    const gpaDiff = Math.abs((prospect.academic.gpa || 0) - (alumni.academic.gpa || 0));
    const gpaScore = Math.round(Math.max(0, 100 - (gpaDiff * 30)));

    // Generate human-readable labels
    const getLeagueName = (a: Athlete) => a.history.length ? a.history[a.history.length - 1].league : 'Unknown';
    const prospectLeague = getLeagueName(prospect);
    const alumniLeague = getLeagueName(alumni);

    const athleticLabel = scoreDiff < 1
        ? 'Nearly identical statistical profile'
        : scoreDiff < 2
            ? `Similar output (${prospect.scores.athletic.toFixed(1)} vs ${alumni.scores.athletic.toFixed(1)})`
            : `Different levels (${prospect.scores.athletic.toFixed(1)} vs ${alumni.scores.athletic.toFixed(1)})`;

    const leagueLabel = prospectLeague === alumniLeague
        ? `Both ${prospectLeague} performers`
        : levelDiff < 0.5
            ? `Similar tier (${prospectLeague} ↔ ${alumniLeague})`
            : `Different levels (${prospectLeague} vs ${alumniLeague})`;

    const heightLabel = heightDiff === 0
        ? 'Same height'
        : heightDiff <= 3
            ? `${heightDiff}cm difference (${prospect.heightCm || '?'} vs ${alumni.heightCm || '?'})`
            : `${heightDiff}cm apart (${prospect.heightCm || '?'} vs ${alumni.heightCm || '?'})`;

    const gpaLabel = gpaDiff < 0.2
        ? `Both ${prospect.academic.gpa?.toFixed(1) || '?'}+ GPA scholars`
        : gpaDiff < 0.5
            ? `Similar academics (${prospect.academic.gpa?.toFixed(1) || '?'} vs ${alumni.academic.gpa?.toFixed(1) || '?'})`
            : `Different GPA levels`;

    // Calculate confidence
    let dataPoints = 0;
    const risks: string[] = [];

    if (prospect.history.length >= 2) dataPoints++;
    if (prospect.heightCm > 0) dataPoints++;
    if (prospect.academic.gpa > 0) dataPoints++;
    if (prospect.links?.highlightVideo) dataPoints++;
    else risks.push('No highlight video');

    if (prospect.academic.toefl && prospect.academic.toefl < 70) risks.push('TOEFL below 70');
    if (!prospect.academic.sat) risks.push('SAT pending');
    if (!alumni.collegeCareer) risks.push('No college outcome data');

    const confidence: 'High' | 'Medium' | 'Low' =
        dataPoints >= 4 && risks.length === 0 ? 'High' :
        dataPoints >= 2 ? 'Medium' : 'Low';

    // Generate story
    const position = prospect.position.primary;
    const trajectory = alumni.collegeCareer?.trajectory || 'placed athlete';
    const university = alumni.commitment?.university || 'a US college';

    const story = leagueScore >= 80
        ? `Both are ${position}s from ${prospectLeague} who performed at similar competitive levels – ${alumni.firstName} became a ${trajectory} at ${university}.`
        : `${prospect.firstName} shows statistical similarities to ${alumni.firstName}, who became a ${trajectory} at ${university}.`;

    // Generate prediction
    const similarity = calculateSimilarity(prospect, alumni);
    const division = alumni.collegeCareer?.conferenceLevel || 'college';
    const minutes = alumni.collegeCareer?.minutesPlayedFreshman || 0;
    const prediction = similarity >= 80
        ? `Strong ${similarity}% match predicts similar ${division} outcome. Expect ${Math.round(minutes * 0.9)}+ freshman minutes.`
        : similarity >= 65
            ? `Good ${similarity}% match suggests comparable ${division} trajectory with ~${Math.round(minutes * 0.75)} projected freshman minutes.`
            : `Moderate ${similarity}% match – outcome may vary. Alumni had ${minutes} freshman minutes at ${division}.`;

    return {
        factors: {
            athletic: { score: athleticScore, weight: 30, label: athleticLabel },
            league: { score: leagueScore, weight: 30, label: leagueLabel },
            height: { score: heightScore, weight: 20, label: heightLabel },
            gpa: { score: gpaScore, weight: 20, label: gpaLabel },
        },
        confidence,
        risks,
        story,
        prediction,
    };
};

export const findBestHistoricMatch = (target: Athlete, allAthletes: Athlete[]): Athlete | null => {
    // Pre-filter: must be placed/historic, same gender, same sport
    const candidates = allAthletes.filter(a =>
        a.id !== target.id &&
        (a.status === 'Placed' || a.cohort === 'Historic') &&
        (!target.gender || !a.gender || a.gender === target.gender) &&
        (!target.sport || !a.sport || a.sport === target.sport)
    );
    if (candidates.length === 0) return null;

    let bestMatch: Athlete | null = null;
    let highestScore = -1;

    candidates.forEach(c => {
        const score = calculateSimilarity(target, c);
        if (score > highestScore) {
            highestScore = score;
            bestMatch = c;
        }
    });

    return highestScore >= 60 ? bestMatch : null;
}

export const calculateProjection = (prospect: Athlete, alumni: Athlete) => {
    if (!alumni.collegeCareer) return null;
    const similarity = calculateSimilarity(prospect, alumni) / 100;
    
    // Simple projection
    let modifier = similarity;
    // Boost if prospect is visibly rated higher
    if ((prospect.scores.eyeTest || 0) > (alumni.scores.eyeTest || 0)) modifier += 0.1;

    const projectedMinutes = Math.round(alumni.collegeCareer.minutesPlayedFreshman * modifier);
    const minutes = Math.min(2200, Math.max(0, projectedMinutes));

    return {
        minutes,
        probability: Math.round(similarity * 100),
        trajectory: alumni.collegeCareer.trajectory,
        conferenceLevel: alumni.collegeCareer.conferenceLevel
    };
};

// --- NEW: UNIVERSITY PLACEMENT ENGINE ---
export const calculateUniversityFit = (athlete: Athlete, uni: University): { score: number, badges: { label: string; color: 'green' | 'yellow' | 'red' }[] } => {
    let score = 0;
    const badges: { label: string; color: 'green' | 'yellow' | 'red' }[] = [];

    // 1. ACADEMIC FIT (40 points)
    // ---------------------------
    const gpaDiff = athlete.academic.gpa - uni.academics.avgGpa;
    if (gpaDiff >= -0.2) {
        score += 40;
        badges.push({ label: 'Academic Match', color: 'green' });
    } else if (gpaDiff >= -0.5) {
        score += 20;
        badges.push({ label: 'Academic Reach', color: 'yellow' });
    } else {
        score += 0;
        badges.push({ label: 'Academic Stretch', color: 'red' });
    }

    // 2. FINANCIAL FIT (40 points)
    // ----------------------------
    const cost = uni.cost.outOfState;
    const budget = athlete.budget.max;
    // Assume up to $15k scholarship is reasonable for D1
    const scholarshipPotential = 15000;
    
    if (cost <= budget) {
        score += 40;
        badges.push({ label: 'In Budget', color: 'green' });
    } else if (cost <= budget + scholarshipPotential) {
        score += 30;
        badges.push({ label: 'Needs Scholarship', color: 'yellow' });
    } else {
        score += 0;
        badges.push({ label: 'Expensive', color: 'red' });
    }

    // 3. ATHLETIC FIT (20 points) - Simplified
    // ---------------------------
    // If the athlete is rated "High" for the uni's division, full points.
    let athleticScore = 0;
    if (uni.division === 'NCAA D1' && athlete.predictions.d1 === 'High') athleticScore = 20;
    else if (uni.division === 'NCAA D1' && athlete.predictions.d1 === 'Medium') athleticScore = 10;
    else if (uni.division === 'NCAA D2' && (athlete.predictions.d2 === 'High' || athlete.predictions.d1 !== 'Low')) athleticScore = 20;
    else if (uni.division === 'NAIA' && athlete.predictions.naia === 'High') athleticScore = 20;
    else if (uni.division === 'NCAA D3' && (athlete.predictions.d3 === 'High' || athlete.predictions.d2 !== 'Low')) athleticScore = 20;
    else if (uni.division === 'NJCAA' && athlete.predictions.njcaa === 'High') athleticScore = 20;
    
    score += athleticScore;

    return { score, badges };
};
