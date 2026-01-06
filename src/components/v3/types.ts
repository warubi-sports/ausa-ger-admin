
export type Cohort = '2025' | '2026' | 'Historic' | 'Unassigned';

export interface SeasonStat {
  season: string;
  team: string;
  league: string;
  level: string; 
  type: 'club' | 'college'; 
  games: number;
  starts: number;
  goals: number;
  assists: number;
  minutes: number;
  cleanSheets?: number; 
  goalsConceded?: number; 
}

export interface Task {
  id: string;
  label: string;
  completed: boolean;
}

export interface ActivityLog {
    id: string;
    timestamp: string;
    type: 'Note' | 'Update' | 'Call' | 'Email' | 'Observation';
    content: string;
    author: string;
    fieldChanges?: { field: string; oldVal: any; newVal: any }[];
}

// NEW: Deterministic Breakdowns for Glass Box UI
export interface AthleticBreakdown {
  base: number;
  leagueBonus: number;
  dominanceBonus: number;
  physicalBonus: number;
  total: number;
}

export interface AcademicBreakdown {
  base: number;
  satBonus: number;
  toeflPenalty: number;
  total: number;
}

// Match Explanation for Comparison Tool
export interface MatchFactor {
  score: number;       // 0-100 for this factor
  weight: number;      // Weight in overall score (e.g., 30)
  label: string;       // Human-readable explanation (e.g., "Both Regionalliga performers")
}

export interface MatchBreakdown {
  factors: {
    athletic: MatchFactor;
    league: MatchFactor;
    height: MatchFactor;
    gpa: MatchFactor;
  };
  confidence: 'High' | 'Medium' | 'Low';
  risks: string[];
  story: string;
  prediction: string;
}

export interface EvaluationScores {
  athletic: number; // The "Head" (Calculated 0-10)
  academic: number; // The "Head" (Calculated 0-10)
  eyeTest: number;  // The "Heart" (Scout Subjective 0-10)
  notes: string;
  
  // The "Glass Box" Data (Optional as it's calculated on fly usually, but good to store)
  athleticBreakdown?: AthleticBreakdown;
  academicBreakdown?: AcademicBreakdown;
}

export interface DivisionPredictions {
  d1: 'High' | 'Medium' | 'Low' | 'Reach';
  d2: 'High' | 'Medium' | 'Low';
  d3: 'High' | 'Medium' | 'Low';
  naia: 'High' | 'Medium' | 'Low';
  njcaa: 'High' | 'Medium' | 'Low';
}

export interface CoachRequestFilters {
  sport?: string;
  gender?: string;
  position?: string;
  cohort?: Cohort;
  minHeight?: number;
  maxBudget?: number;
  minGpa?: number;
  minAthleticScore?: number;
  strongFoot?: 'Left' | 'Right' | 'Both';
  targetLevels?: string[]; // ['d1', 'd2', 'naia']
  citizenship?: string;
  summary: string; 
}

export type VerificationSource = 'Verified' | 'Self-Reported' | 'Estimated';

export interface CareerProgression {
    year: 'Fr' | 'So' | 'Jr' | 'Sr';
    minutes: number;
    gpa: number;
    role: string; 
}

export interface CollegeCareer {
    minutesPlayedFreshman: number;
    startsFreshman: number;
    impactRating: number; 
    accolades: string[];
    conference: string; 
    conferenceLevel: 'Power 5' | 'Mid-Major' | 'Low Major' | 'D2 Power' | 'NAIA Top';
    finalRPI: number; 
    trajectory: 'Day 1 Starter' | 'Developmental Project' | 'Reliable Squad Player' | 'Transfer Trampoline';
    progression: CareerProgression[];
}

// --- NEW PLACEMENT TYPES ---
export interface Coach {
    name: string;
    role: string;
    email: string;
    phone?: string;
}

export interface University {
    id: string;
    name: string;
    division: 'NCAA D1' | 'NCAA D2' | 'NCAA D3' | 'NAIA' | 'NJCAA';
    conference: string;
    state: string;
    city: string;
    
    // Fit Metrics
    cost: {
        outOfState: number; // Used for international students mostly
        currency: string;
    };
    academics: {
        avgGpa: number;
        avgSatMath: number;
        avgSatRead: number;
        acceptanceRate: number; // 0.0 to 1.0
    };

    // Metadata
    size: number; // undergrads
    setting: string; // Urban, Rural, etc.
    
    // People
    coaches: Coach[];

    // Dynamic (Calculated at runtime)
    fitScore?: number;
    fitBadges?: { label: string; color: 'green' | 'yellow' | 'red' }[];
}
// ---------------------------

export interface Athlete {
  // Core Identity
  id: string;
  athleteId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;

  // Contact
  email: string;
  phone: string;
  citizenship: string;
  countryResidence: string;
  address: {
    street: string;
    city: string;
    state: string;
  };

  // Athletic Profile
  sport: string;
  position: {
    primary: string;
    secondary?: string;
    tertiary?: string;
  };
  heightCm: number;
  weightKg: number;
  strongFoot: string;
  
  // Physical Testing
  sprint10m?: number;
  sprint30m?: number;

  // Process/Status
  status: 'Building Profile' | 'Ready to Promote' | 'Indecisive' | 'Placed' | 'Unresponsive' | 'Lost';
  transferStatus: 'New' | 'Transfer (Junior)' | 'Transfer (Senior)' | 'Graduate Transfer';
  cohort: Cohort;
  
  // Placement/Timeline
  placement: {
    season: string;
    earliest: string;
    latest: string;
    year: number;
  };

  // Commitment Info
  commitment?: {
    university: string;
    division: string;
    year: number;
    scholarshipAmount?: number; 
    scholarshipType?: 'Full' | 'Partial' | 'None'; 
  };
  
  // HISTORICAL OUTCOME DATA
  collegeCareer?: CollegeCareer;

  // Evaluation & Predictions
  scores: EvaluationScores;
  predictions: DivisionPredictions;
  
  // Data Confidence & Verification
  verification?: {
    athletic?: VerificationSource;
    academic?: VerificationSource;
    physical?: VerificationSource;
    responsive?: VerificationSource;
    gpa?: VerificationSource;
    height?: VerificationSource;
  };

  // Academic
  academic: {
    gpa: number;
    sat?: number;
    toefl?: number;
    major?: string;
  };

  // Budget
  budget: {
    min: number;
    max: number;
    selfReported: number;
    currency: string;
    notes?: string;
  };

  // URLs/Links
  links: {
    highlightVideo?: string;
    profile?: string;
    transfermarkt?: string;
    stats?: string;
    instagram?: string;
    pipedrive?: string;
  };

  // History & Stats
  history: SeasonStat[];

  // AI Summaries
  ai: {
    assessment?: any; 
    quickSummary: string;
    strengths: string[];
    gaps: string[];
    generatedAt?: string;
  };

  // Staff Assignment
  staff: {
    scoutId?: string;
    scoutName?: string;
    salesAgentId?: string;
    salesAgentName?: string;
  };

  // App Specific
  photoUrl: string;
  tasks: Task[];
  activityLog?: ActivityLog[]; 
  eligibility: {
      status: 'Green' | 'Yellow' | 'Red';
      notes: string;
  };
  
  // Metadata
  created_at?: string;
  updated_at?: string;
  
  // Dynamic
  matchScore?: number; 
}

export interface Feedback {
  id: string;
  user: string;
  type: 'Feature' | 'Bug' | 'Design';
  content: string;
  timestamp: Date;
}

// ============================================
// FEEDBACK TICKET SYSTEM
// ============================================

export type TicketCategory = 'Bug' | 'Feature' | 'Design';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Archived';

export interface FeedbackTicket {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  status: TicketStatus;
  screenshot_url?: string;
  ai_analysis?: string;
  created_by: string;
  created_by_email: string;
  resolved_at?: string;
  resolved_by?: string;
  created_at: string;
  updated_at: string;
  comments?: TicketComment[];
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  content: string;
  created_by: string;
  created_by_email: string;
  created_at: string;
}
