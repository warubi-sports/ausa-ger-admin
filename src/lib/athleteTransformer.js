/**
 * Athlete Data Transformer
 *
 * Transforms flat Supabase data → nested prototype Athlete interface.
 * This bridges the existing database schema with the new V3 UI.
 */

/**
 * Transform a flat Supabase athlete row into nested prototype format
 * @param {Object} dbAthlete - Flat athlete record from Supabase
 * @param {Array} seasonStats - Optional season stats from athlete_season_stats
 * @returns {Object} - Nested Athlete object for prototype UI
 */
export function transformToProtoAthlete(dbAthlete, seasonStats = []) {
  if (!dbAthlete) return null;

  const a = dbAthlete;

  // Transform season stats once (used for both history and collegeCareer)
  const transformedHistory = transformSeasonStats(seasonStats);

  return {
    // Core Identity
    id: a.id,
    athleteId: a.athlete_id || `GER-${a.id?.slice(0, 3).toUpperCase()}`,
    firstName: a.first_name || '',
    lastName: a.last_name || '',
    fullName: a.full_name || `${a.first_name || ''} ${a.last_name || ''}`.trim(),
    gender: a.gender || 'Male',
    dob: a.date_of_birth || '',

    // Contact
    email: a.email || '',
    phone: a.phone || '',
    citizenship: a.citizenship || '',
    countryResidence: a.country_residence || '',
    address: {
      street: a.address_street || '',
      city: a.address_city || '',
      state: a.address_state || '',
    },

    // Athletic Profile
    sport: a.sport || 'Soccer',
    position: {
      primary: a.position_primary || '',
      secondary: a.position_secondary || undefined,
      tertiary: a.position_tertiary || undefined,
    },
    heightCm: a.height_cm || 0,
    weightKg: a.weight_kg || 0,
    strongFoot: a.strong_foot || 'Right',

    // Process/Status - Map DB values to prototype status values
    status: mapStatus(a.process_status),
    transferStatus: a.transfer_status || 'New',
    cohort: mapCohort(a.recruiting_class, a.placement_season),

    // Placement/Timeline
    placement: {
      season: a.placement_season || '',
      earliest: a.earliest_placement || '',
      latest: a.latest_placement || '',
      year: a.placement_year_num || a.recruiting_class || new Date().getFullYear(),
    },

    // Commitment Info
    commitment: a.university_committed ? {
      university: a.university_committed,
      division: a.university_division || '',
      year: a.commitment_year || a.recruiting_class,
      scholarshipAmount: undefined,
      scholarshipType: undefined,
    } : undefined,

    // Evaluation Scores
    scores: {
      athletic: normalizeScore(a.athletic_score),
      academic: normalizeScore(a.academic_score),
      eyeTest: normalizeScore(a.individual_rating || a.physical_score),
      notes: a.eval_notes || '',
      athleticBreakdown: undefined, // Calculated on demand by scoringService
      academicBreakdown: undefined,
    },

    // Division Predictions
    predictions: {
      d1: mapPrediction(a.pred_ncaa_d1),
      d2: mapPrediction(a.pred_ncaa_d2),
      d3: mapPrediction(a.pred_ncaa_d3),
      naia: mapPrediction(a.pred_naia),
      njcaa: mapPrediction(a.pred_njcaa),
    },

    // Verification (defaults - can be enhanced with actual verification data)
    verification: {
      athletic: a.athletic_score ? 'Verified' : 'Estimated',
      academic: a.gpa_overall ? 'Verified' : 'Self-Reported',
      physical: a.height_cm ? 'Verified' : 'Self-Reported',
      responsive: 'Verified',
      gpa: a.gpa_overall ? 'Verified' : 'Estimated',
      height: a.height_cm ? 'Verified' : 'Self-Reported',
    },

    // Academic
    academic: {
      gpa: a.gpa_overall || 0,
      sat: a.sat_score || undefined,
      toefl: a.toefl_score || undefined,
      major: a.intended_major || undefined,
    },

    // Budget
    budget: {
      min: a.budget_min || 0,
      max: a.budget_max || 0,
      selfReported: a.budget_self_reported || a.budget_min || 0,
      currency: 'USD',
      notes: a.budget_notes || undefined,
    },

    // URLs/Links
    links: {
      highlightVideo: a.highlight_video_url || undefined,
      profile: a.profile_url || undefined,
      transfermarkt: a.transfermarkt_url || undefined,
      stats: a.stats_url || a.home_statistics_url || undefined,
      instagram: a.instagram_url || undefined,
      pipedrive: a.pipedrive_deal_url || undefined,
    },

    // History - transform season stats
    history: transformedHistory,

    // College Career - for comparison tool (built from college stats)
    collegeCareer: buildCollegeCareer(transformedHistory, a),

    // AI Summaries
    ai: {
      assessment: a.ai_assessment || undefined,
      quickSummary: a.ai_quick_summary || '',
      strengths: parseJsonArray(a.ai_summary_strengths) || [],
      gaps: parseJsonArray(a.ai_summary_gaps) || [],
      generatedAt: a.ai_summary_generated_at || undefined,
      placementAnalysis: a.ai_placement_analysis || undefined,
      placementAnalysisAt: a.ai_placement_analysis_at || undefined,
    },

    // Pass through raw AI placement cache for drawer (maintains snake_case for direct access)
    ai_placement_analysis: a.ai_placement_analysis || undefined,
    ai_placement_analysis_at: a.ai_placement_analysis_at || undefined,

    // Staff Assignment
    staff: {
      scoutId: a.scout_id || undefined,
      scoutName: undefined, // Would need join to get name
      salesAgentId: a.sales_agent_id || undefined,
      salesAgentName: undefined,
    },

    // App Specific
    photoUrl: generatePhotoUrl(a.first_name, a.last_name),
    tasks: [], // Loaded separately from athlete_tasks table
    activityLog: [], // Loaded separately from change_history
    eligibility: calculateEligibility(a),

    // Metadata
    created_at: a.created_at,
    updated_at: a.updated_at,
  };
}

/**
 * Transform nested prototype format back to flat Supabase format for updates
 * @param {Object} protoAthlete - Nested athlete from prototype
 * @returns {Object} - Flat object for Supabase update
 */
export function transformToDbAthlete(protoAthlete) {
  const p = protoAthlete;

  return {
    first_name: p.firstName,
    last_name: p.lastName,
    full_name: p.fullName,
    gender: p.gender,
    date_of_birth: p.dob,
    email: p.email,
    phone: p.phone,
    citizenship: p.citizenship,
    country_residence: p.countryResidence,
    address_street: p.address?.street,
    address_city: p.address?.city,
    address_state: p.address?.state,
    sport: p.sport,
    position_primary: p.position?.primary,
    position_secondary: p.position?.secondary,
    position_tertiary: p.position?.tertiary,
    height_cm: p.heightCm || null,
    weight_kg: p.weightKg || null,
    strong_foot: p.strongFoot,
    process_status: reverseMapStatus(p.status),
    transfer_status: p.transferStatus,
    recruiting_class: p.cohort === 'Historic' ? null : parseInt(p.cohort) || null,
    placement_season: p.placement?.season,
    earliest_placement: p.placement?.earliest,
    latest_placement: p.placement?.latest,
    placement_year_num: p.placement?.year,
    university_committed: p.commitment?.university,
    university_division: p.commitment?.division,
    commitment_year: p.commitment?.year,
    athletic_score: p.scores?.athletic,
    academic_score: p.scores?.academic,
    individual_rating: p.scores?.eyeTest,
    eval_notes: p.scores?.notes,
    pred_ncaa_d1: reversePrediction(p.predictions?.d1),
    pred_ncaa_d2: reversePrediction(p.predictions?.d2),
    pred_ncaa_d3: reversePrediction(p.predictions?.d3),
    pred_naia: reversePrediction(p.predictions?.naia),
    pred_njcaa: reversePrediction(p.predictions?.njcaa),
    budget_min: p.budget?.min,
    budget_max: p.budget?.max,
    budget_self_reported: p.budget?.selfReported,
    budget_notes: p.budget?.notes,
    gpa_overall: p.academic?.gpa || null,
    sat_score: p.academic?.sat || null,
    toefl_score: p.academic?.toefl || null,
    intended_major: p.academic?.major,
    highlight_video_url: p.links?.highlightVideo,
    profile_url: p.links?.profile,
    transfermarkt_url: p.links?.transfermarkt,
    stats_url: p.links?.stats,
    instagram_url: p.links?.instagram,
    pipedrive_deal_url: p.links?.pipedrive,
  };
}

// ============================================
// Helper Functions
// ============================================

function mapStatus(dbStatus) {
  const statusMap = {
    'New': 'Building Profile',
    'Building Profile': 'Building Profile',
    'Ready to Promote': 'Ready to Promote',
    'In Conversation': 'Ready to Promote',
    'Offer Received': 'Ready to Promote',
    'Committed': 'Placed',
    'Placed': 'Placed',
    'On Hold': 'Indecisive',
    'Indecisive': 'Indecisive',
    'Unresponsive': 'Unresponsive',
    'Lost': 'Lost',
  };
  return statusMap[dbStatus] || 'Building Profile';
}

function reverseMapStatus(protoStatus) {
  const reverseMap = {
    'Building Profile': 'Building Profile',
    'Ready to Promote': 'Ready to Promote',
    'Placed': 'Placed',
    'Indecisive': 'Indecisive',
    'Unresponsive': 'Unresponsive',
    'Lost': 'Lost',
  };
  return reverseMap[protoStatus] || protoStatus;
}

function mapCohort(recruitingClass, placementSeason) {
  if (!recruitingClass && !placementSeason) return '2026';

  const year = recruitingClass || extractYearFromSeason(placementSeason);
  const currentYear = new Date().getFullYear();  // 2026
  const previousYear = currentYear - 1;          // 2025

  // Explicit cohorts for current and previous year
  if (year === currentYear) return String(currentYear);       // 2026
  if (year === previousYear) return String(previousYear);     // 2025

  // Everything older is Historic
  if (year < previousYear) return 'Historic';

  // Future years default to current year cohort
  return String(currentYear);
}

function extractYearFromSeason(season) {
  if (!season) return null;
  const match = season.match(/20\d{2}/);
  return match ? parseInt(match[0]) : null;
}

function mapPrediction(dbValue) {
  if (!dbValue) return 'Low';
  const val = String(dbValue).toLowerCase();
  if (val.includes('high') || val.includes('strong')) return 'High';
  if (val.includes('medium') || val.includes('good')) return 'Medium';
  if (val.includes('reach')) return 'Reach';
  return 'Low';
}

function reversePrediction(protoValue) {
  const map = {
    'High': 'High',
    'Medium': 'Medium',
    'Low': 'Low',
    'Reach': 'Reach',
  };
  return map[protoValue] || protoValue;
}

function normalizeScore(score) {
  if (score == null) return 0;
  // Scores in DB are 0-10, prototype expects same
  return Math.min(10, Math.max(0, parseFloat(score) || 0));
}

function parseJsonArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

function generatePhotoUrl(firstName, lastName) {
  const name = `${firstName || 'A'}+${lastName || 'Athlete'}`;
  const colors = ['0D9488', '6366F1', 'F59E0B', '10B981', 'EF4444'];
  const color = colors[Math.abs(hashCode(name)) % colors.length];
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${color}&color=fff`;
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

function calculateEligibility(athlete) {
  // Simple eligibility check based on data completeness
  const hasVideo = !!athlete.highlight_video_url;
  const hasGpa = !!athlete.gpa_overall;
  const hasToefl = !!athlete.toefl_score;
  const hasHeight = !!athlete.height_cm;

  if (hasVideo && hasGpa && hasToefl && hasHeight) {
    return { status: 'Green', notes: 'Full Qualifier' };
  }
  if (hasVideo || hasGpa) {
    return { status: 'Yellow', notes: 'Missing key data' };
  }
  return { status: 'Red', notes: 'Incomplete profile' };
}

function transformSeasonStats(stats) {
  if (!stats || stats.length === 0) return [];

  return stats.map(s => {
    // Check if this is a college stat (from college_season_stats table)
    const isCollegeStat = s._source === 'college' || s.school_name;

    if (isCollegeStat) {
      // College stats (from college_season_stats)
      return {
        season: String(s.season_year || s.academic_year || ''),
        team: s.school_name || '',
        league: s.conference || s.division || 'NCAA',
        level: s.division || 'College',
        type: 'college',
        games: s.games_played || 0,
        starts: s.games_started || 0,
        goals: s.goals || 0,
        assists: s.assists || 0,
        minutes: s.minutes_played || 0,
        cleanSheets: s.shutouts || undefined,
        goalsConceded: s.goals_against || undefined,
      };
    } else {
      // Pre-college stats (from athlete_season_stats - FuPa/German)
      return {
        season: String(s.season_year || ''),
        team: s.club_name || '',
        league: s.league_name || '',
        level: s.level_category || 'Youth',
        type: 'club',
        games: s.games_played || s.games_total || 0,
        starts: s.games_played || 0, // We don't have starts data
        goals: s.goals || 0,
        assists: s.assists || 0,
        minutes: s.minutes_played || 0,
        cleanSheets: undefined,
        goalsConceded: undefined,
      };
    }
  }).sort((a, b) => {
    // Sort by season year descending (most recent first)
    const yearA = parseInt(a.season) || 0;
    const yearB = parseInt(b.season) || 0;
    return yearB - yearA;
  });
}

/**
 * Build collegeCareer object from college stats for the comparison tool
 * @param {Array} stats - Season stats array (already transformed)
 * @param {Object} dbAthlete - Original athlete record for division info
 * @returns {Object|undefined} - CollegeCareer object or undefined
 */
function buildCollegeCareer(stats, dbAthlete) {
  // Filter to college stats only
  const collegeStats = stats.filter(s => s.type === 'college');
  if (collegeStats.length === 0) return undefined;

  // Sort chronologically (oldest first) for progression
  const sorted = [...collegeStats].sort((a, b) => {
    const yearA = parseInt(a.season) || 0;
    const yearB = parseInt(b.season) || 0;
    return yearA - yearB;
  });

  const firstSeason = sorted[0];
  const totalMinutes = sorted.reduce((sum, s) => sum + (s.minutes || 0), 0);
  const totalStarts = sorted.reduce((sum, s) => sum + (s.starts || 0), 0);
  const totalGames = sorted.reduce((sum, s) => sum + (s.games || 0), 0);

  // Determine conference level from division
  const division = dbAthlete?.university_division || firstSeason.level || '';
  let conferenceLevel = 'Mid-Major';
  if (division.includes('D1') || division.includes('NCAA D1')) {
    conferenceLevel = 'Mid-Major'; // Default D1 to Mid-Major (Power 5 would need specific conference)
  } else if (division.includes('D2') || division.includes('NCAA D2')) {
    conferenceLevel = 'D2 Power';
  } else if (division.includes('NAIA')) {
    conferenceLevel = 'NAIA Top';
  } else if (division.includes('NJCAA')) {
    conferenceLevel = 'Low Major';
  }

  // Determine trajectory based on freshman season performance
  let trajectory = 'Developmental Project';
  if (firstSeason.starts >= 10 && firstSeason.minutes >= 800) {
    trajectory = 'Day 1 Starter';
  } else if (firstSeason.starts >= 5 || firstSeason.minutes >= 400) {
    trajectory = 'Reliable Squad Player';
  } else if (sorted.length > 1) {
    // Check if they improved significantly (transfer success)
    const lastSeason = sorted[sorted.length - 1];
    if (lastSeason.starts > firstSeason.starts * 2) {
      trajectory = 'Transfer Trampoline';
    }
  }

  // Build progression array
  const progression = sorted.map(s => ({
    year: s.season,
    minutes: s.minutes || 0,
    starts: s.starts || 0,
    goals: s.goals || 0,
    assists: s.assists || 0
  }));

  return {
    minutesPlayedFreshman: firstSeason.minutes || 0,
    startsFreshman: firstSeason.starts || 0,
    impactRating: Math.min(10, Math.round((totalMinutes / Math.max(1, totalGames)) / 9)), // Minutes per game / 9
    accolades: [], // Could be populated from achievements data if available
    conference: firstSeason.team || dbAthlete?.university_committed || '',
    conferenceLevel,
    finalRPI: 0, // Not available
    trajectory,
    progression
  };
}

/**
 * Batch transform multiple athletes
 * @param {Array} dbAthletes - Array of flat athlete records
 * @param {Map} statsMap - Map of athlete_id -> season stats array
 * @returns {Array} - Array of nested Athlete objects
 */
export function transformAthleteBatch(dbAthletes, statsMap = new Map()) {
  return dbAthletes.map(a =>
    transformToProtoAthlete(a, statsMap.get(a.id) || [])
  );
}
