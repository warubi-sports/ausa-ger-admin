// Column Configuration for Data Grid
// All 105 columns organized by group with metadata for editing and gap detection

// Placement cycle options for filtering
// Format: season-year, chronologically ordered
export const PLACEMENT_CYCLES = [
    { value: 'spring-2025', label: 'Spring 2025' },
    { value: 'fall-2025', label: 'Fall 2025' },
    { value: 'spring-2026', label: 'Spring 2026' },
    { value: 'fall-2026', label: 'Fall 2026' },
    { value: 'spring-2027', label: 'Spring 2027' },
    { value: 'fall-2027', label: 'Fall 2027' },
    { value: 'spring-2028', label: 'Spring 2028' },
    { value: 'fall-2028', label: 'Fall 2028' },
]

export const COLUMN_GROUPS = {
    identity: { label: 'Identity', icon: '👤', color: '#6366f1' },
    contact: { label: 'Contact', icon: '📍', color: '#8b5cf6' },
    athletic: { label: 'Athletic', icon: '⚽', color: '#10b981' },
    evaluation: { label: 'Evaluation', icon: '📊', color: '#f59e0b' },
    academic: { label: 'Academic', icon: '🎓', color: '#3b82f6' },
    homeStats: { label: 'Home Stats', icon: '🏠', color: '#ec4899' },
    collegeStats: { label: 'College Stats', icon: '🇺🇸', color: '#dc2626' },
    placement: { label: 'Placement', icon: '🏫', color: '#14b8a6' },
    college: { label: 'College Info', icon: '🎯', color: '#f97316' },
    internal: { label: 'Internal', icon: '🔒', color: '#64748b' },
}

// Required levels: 'critical' | 'important' | 'optional'
export const COLUMNS = [
    // === IDENTITY ===
    { key: 'athlete_id', label: 'ID', group: 'identity', type: 'text', width: 80, editable: false, required: 'critical' },
    {
        key: 'process_status', label: 'Status', group: 'identity', type: 'select', width: 130, editable: true, required: 'critical',
        options: ['New', 'Building Profile', 'Ready to Promote', 'In Conversation', 'Offer Received', 'Committed', 'Placed', 'Unresponsive', 'Indecisive', 'On Hold', 'Lost']
    },
    {
        key: 'recruiting_class', label: 'Class', group: 'identity', type: 'select', width: 70, editable: true, required: 'important',
        options: [2026, 2025, 2024, 2023, 2022, 2021, 2020]
    },
    { key: 'launch_stage', label: 'Launch Stage', group: 'identity', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'first_name', label: 'First Name', group: 'identity', type: 'text', width: 120, editable: true, required: 'critical' },
    { key: 'last_name', label: 'Last Name', group: 'identity', type: 'text', width: 120, editable: true, required: 'critical' },
    { key: 'full_name', label: 'Full Name', group: 'identity', type: 'text', width: 160, editable: false, required: 'optional' },
    {
        key: 'gender', label: 'Gender', group: 'identity', type: 'select', width: 80, editable: true, required: 'critical',
        options: ['Male', 'Female']
    },
    { key: 'citizenship', label: 'Citizenship', group: 'identity', type: 'text', width: 100, editable: true, required: 'important' },
    { key: 'citizenship_dual_flag', label: 'Dual Citizen', group: 'identity', type: 'text', width: 80, editable: true, required: 'optional' },
    { key: 'country_residence', label: 'Residence', group: 'identity', type: 'text', width: 100, editable: true, required: 'optional' },

    // === CONTACT ===
    { key: 'address_street', label: 'Street', group: 'contact', type: 'text', width: 150, editable: true, required: 'optional' },
    { key: 'address_city', label: 'City', group: 'contact', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'address_state', label: 'State', group: 'contact', type: 'text', width: 80, editable: true, required: 'optional' },
    { key: 'pipedrive_deal_url', label: 'Pipedrive', group: 'contact', type: 'url', width: 100, editable: true, required: 'important' },
    { key: 'ausa_profile_url', label: 'AUSA Profile', group: 'contact', type: 'url', width: 100, editable: true, required: 'important' },

    // === ATHLETIC ===
    {
        key: 'sport', label: 'Sport', group: 'athletic', type: 'select', width: 100, editable: true, required: 'critical',
        options: ['Soccer', 'Volleyball', 'Golf', 'track & field']
    },
    { key: 'position_primary', label: 'Position', group: 'athletic', type: 'text', width: 80, editable: true, required: 'critical' },
    { key: 'position_secondary', label: 'Alt Pos 1', group: 'athletic', type: 'text', width: 70, editable: true, required: 'optional' },
    { key: 'position_tertiary', label: 'Alt Pos 2', group: 'athletic', type: 'text', width: 70, editable: true, required: 'optional' },
    { key: 'height_cm', label: 'Height (cm)', group: 'athletic', type: 'number', width: 80, editable: true, required: 'important' },
    { key: 'height_ft', label: 'Height (ft)', group: 'athletic', type: 'text', width: 80, editable: true, required: 'optional' },
    {
        key: 'strong_foot', label: 'Strong Foot', group: 'athletic', type: 'select', width: 90, editable: true, required: 'optional',
        options: ['Left', 'Right', 'Both']
    },
    { key: 'sprint_10m_time', label: '10m Sprint', group: 'athletic', type: 'number', width: 80, editable: true, required: 'optional' },
    { key: 'sprint_30m_time', label: '30m Sprint', group: 'athletic', type: 'number', width: 80, editable: true, required: 'optional' },

    // === EVALUATION ===
    { key: 'internal_code', label: 'Int. Code', group: 'evaluation', type: 'text', width: 80, editable: true, required: 'optional' },
    { key: 'athletic_score', label: 'Athletic', group: 'evaluation', type: 'number', width: 70, editable: true, required: 'important', min: 0, max: 10 },
    { key: 'academic_score', label: 'Academic', group: 'evaluation', type: 'number', width: 70, editable: true, required: 'important', min: 0, max: 10 },
    { key: 'individual_rating', label: 'Our Rating', group: 'evaluation', type: 'number', width: 80, editable: true, required: 'important', min: 1, max: 10 },
    { key: 'physical_score', label: 'Physical', group: 'evaluation', type: 'number', width: 70, editable: true, required: 'optional', min: 0, max: 10 },
    { key: 'responsive_score', label: 'Responsive', group: 'evaluation', type: 'number', width: 80, editable: true, required: 'optional', min: 0, max: 10 },
    { key: 'ai_assessment', label: 'AI Summary', group: 'evaluation', type: 'text', width: 200, editable: true, required: 'optional' },
    { key: 'pred_ncaa_d1', label: 'NCAA D1', group: 'evaluation', type: 'boolean', width: 70, editable: true, required: 'optional' },
    { key: 'pred_ncaa_d2', label: 'NCAA D2', group: 'evaluation', type: 'boolean', width: 70, editable: true, required: 'optional' },
    { key: 'pred_ncaa_d3', label: 'NCAA D3', group: 'evaluation', type: 'boolean', width: 70, editable: true, required: 'optional' },
    { key: 'pred_naia', label: 'NAIA', group: 'evaluation', type: 'boolean', width: 60, editable: true, required: 'optional' },
    { key: 'pred_njcaa', label: 'NJCAA', group: 'evaluation', type: 'boolean', width: 60, editable: true, required: 'optional' },
    { key: 'budget_min', label: 'Budget Min', group: 'evaluation', type: 'number', width: 90, editable: true, required: 'important' },
    { key: 'budget_max', label: 'Budget Max', group: 'evaluation', type: 'number', width: 90, editable: true, required: 'optional' },
    { key: 'budget_self_reported', label: 'Budget (Self)', group: 'evaluation', type: 'number', width: 100, editable: true, required: 'optional' },
    { key: 'transfer_status', label: 'Transfer', group: 'evaluation', type: 'text', width: 100, editable: true, required: 'important' },
    { key: 'placement_season', label: 'Season (old)', group: 'evaluation', type: 'text', width: 100, editable: false, required: 'optional' },
    {
        key: 'earliest_placement', label: 'Available From', group: 'evaluation', type: 'select', width: 110, editable: true, required: 'important',
        options: ['spring-2025', 'fall-2025', 'spring-2026', 'fall-2026', 'spring-2027', 'fall-2027', 'spring-2028', 'fall-2028']
    },
    {
        key: 'latest_placement', label: 'Available Until', group: 'evaluation', type: 'select', width: 110, editable: true, required: 'important',
        options: ['spring-2025', 'fall-2025', 'spring-2026', 'fall-2026', 'spring-2027', 'fall-2027', 'spring-2028', 'fall-2028']
    },

    // === ACADEMIC ===
    { key: 'high_school_grad_date', label: 'HS Grad', group: 'academic', type: 'text', width: 120, editable: true, required: 'optional' },
    {
        key: 'academic_year', label: 'Year', group: 'academic', type: 'select', width: 90, editable: true, required: 'important',
        options: ['freshman', 'sophomore', 'junior', 'senior', 'graduate']
    },
    { key: 'sat_score', label: 'SAT', group: 'academic', type: 'number', width: 70, editable: true, required: 'important' },
    { key: 'toefl_score', label: 'TOEFL', group: 'academic', type: 'number', width: 70, editable: true, required: 'important' },
    { key: 'duolingo_score', label: 'Duolingo', group: 'academic', type: 'number', width: 80, editable: true, required: 'optional' },
    { key: 'gpa_overall', label: 'GPA', group: 'academic', type: 'text', width: 80, editable: true, required: 'important' },
    { key: 'gpa_germany', label: 'GPA (DE)', group: 'academic', type: 'text', width: 80, editable: true, required: 'optional' },
    { key: 'gpa_us', label: 'GPA (US)', group: 'academic', type: 'text', width: 80, editable: true, required: 'optional' },
    { key: 'intended_major', label: 'Major', group: 'academic', type: 'text', width: 150, editable: true, required: 'important' },
    { key: 'transcripts_status', label: 'Transcripts', group: 'academic', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'eligibility_status', label: 'Eligibility', group: 'academic', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'highlight_video_url', label: 'Video', group: 'academic', type: 'url', width: 80, editable: true, required: 'important' },
    { key: 'full_game_1_url', label: 'Full Game 1', group: 'academic', type: 'url', width: 90, editable: true, required: 'optional' },
    { key: 'full_game_2_url', label: 'Full Game 2', group: 'academic', type: 'url', width: 90, editable: true, required: 'optional' },

    // === HOME STATS ===
    // Aggregated stats from scraping (read-only computed fields)
    { key: 'stats_total_games', label: 'Games', group: 'homeStats', type: 'number', width: 65, editable: false, required: 'optional' },
    { key: 'stats_total_goals', label: 'Goals', group: 'homeStats', type: 'number', width: 60, editable: false, required: 'optional' },
    { key: 'stats_total_assists', label: 'Assists', group: 'homeStats', type: 'number', width: 65, editable: false, required: 'optional' },
    { key: 'stats_seasons_count', label: 'Seasons', group: 'homeStats', type: 'number', width: 70, editable: false, required: 'optional' },
    { key: 'stats_freshness', label: 'Fresh', group: 'homeStats', type: 'badge', width: 55, editable: false, required: 'optional' },
    { key: 'scrape_source', label: 'Source', group: 'homeStats', type: 'source-badge', width: 60, editable: false, required: 'optional' },
    { key: 'scrape_status', label: 'Status', group: 'homeStats', type: 'scrape-status', width: 55, editable: false, required: 'optional' },
    { key: 'home_statistics_url', label: 'Stats URL', group: 'homeStats', type: 'url', width: 90, editable: true, required: 'optional' },
    { key: 'home_last_4_seasons_summary', label: '4 Season Summary', group: 'homeStats', type: 'text', width: 200, editable: true, required: 'optional' },
    // Season 1
    { key: 'home_season_1_club_name', label: 'S1 Club', group: 'homeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    { key: 'home_season_1_level_category', label: 'S1 Level', group: 'homeStats', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'home_season_1_tier_division', label: 'S1 Tier', group: 'homeStats', type: 'text', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_1_games_total', label: 'S1 Games', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_1_games_played', label: 'S1 Played', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_1_minutes_played', label: 'S1 Mins', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_1_goals', label: 'S1 Goals', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_1_assists', label: 'S1 Assists', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    // Season 2
    { key: 'home_season_2_club_name', label: 'S2 Club', group: 'homeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    { key: 'home_season_2_level_category', label: 'S2 Level', group: 'homeStats', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'home_season_2_tier_division', label: 'S2 Tier', group: 'homeStats', type: 'text', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_2_games_total', label: 'S2 Games', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_2_games_played', label: 'S2 Played', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_2_minutes_played', label: 'S2 Mins', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_2_goals', label: 'S2 Goals', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_2_assists', label: 'S2 Assists', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    // Season 3
    { key: 'home_season_3_club_name', label: 'S3 Club', group: 'homeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    { key: 'home_season_3_level_category', label: 'S3 Level', group: 'homeStats', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'home_season_3_tier_division', label: 'S3 Tier', group: 'homeStats', type: 'text', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_3_games_total', label: 'S3 Games', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_3_games_played', label: 'S3 Played', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_3_minutes_played', label: 'S3 Mins', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_3_goals', label: 'S3 Goals', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_3_assists', label: 'S3 Assists', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    // Season 4
    { key: 'home_season_4_club_name', label: 'S4 Club', group: 'homeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    { key: 'home_season_4_level_category', label: 'S4 Level', group: 'homeStats', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'home_season_4_tier_division', label: 'S4 Tier', group: 'homeStats', type: 'text', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_4_games_total', label: 'S4 Games', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_4_games_played', label: 'S4 Played', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_4_minutes_played', label: 'S4 Mins', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_4_goals', label: 'S4 Goals', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },
    { key: 'home_season_4_assists', label: 'S4 Assists', group: 'homeStats', type: 'number', width: 70, editable: true, required: 'optional' },

    // === PLACEMENT ===
    { key: 'placement_year_num', label: 'Placed', group: 'placement', type: 'number', width: 70, editable: false, required: 'optional' },
    { key: 'placement_year', label: 'Placed (Full)', group: 'placement', type: 'text', width: 130, editable: false, required: 'optional' },
    { key: 'offers_summary', label: 'Offers', group: 'placement', type: 'text', width: 150, editable: true, required: 'optional' },
    { key: 'target_university_name', label: 'Target Uni', group: 'placement', type: 'text', width: 150, editable: true, required: 'optional' },
    { key: 'out_of_pocket_cost_commitment', label: 'OOP Cost', group: 'placement', type: 'number', width: 90, editable: true, required: 'optional' },
    { key: 'committed_university_name', label: 'Committed Uni', group: 'placement', type: 'text', width: 150, editable: true, required: 'optional' },
    { key: 'committed_division', label: 'Division', group: 'placement', type: 'text', width: 80, editable: true, required: 'optional' },
    { key: 'committed_conference', label: 'Conference', group: 'placement', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'placement_fee_status', label: 'Fee Status', group: 'placement', type: 'text', width: 100, editable: true, required: 'optional' },

    // === COLLEGE STATS (5 years - Freshman through 5th Year) ===
    // Year 1 (Freshman)
    { key: 'college_year_1_url', label: 'Y1 URL', group: 'collegeStats', type: 'url', width: 80, editable: true, required: 'optional' },
    { key: 'college_year_1_club', label: 'Y1 School', group: 'collegeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    {
        key: 'college_year_1_division', label: 'Y1 Div', group: 'collegeStats', type: 'select', width: 80, editable: true, required: 'optional',
        options: ['NCAA D1', 'NCAA D2', 'NCAA D3', 'NAIA', 'NJCAA']
    },
    { key: 'college_year_1_games', label: 'Y1 GP', group: 'collegeStats', type: 'number', width: 60, editable: true, required: 'optional' },
    { key: 'college_year_1_goals', label: 'Y1 G', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_1_assists', label: 'Y1 A', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_1_minutes', label: 'Y1 Min', group: 'collegeStats', type: 'number', width: 65, editable: true, required: 'optional' },
    // Year 2 (Sophomore)
    { key: 'college_year_2_url', label: 'Y2 URL', group: 'collegeStats', type: 'url', width: 80, editable: true, required: 'optional' },
    { key: 'college_year_2_club', label: 'Y2 School', group: 'collegeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    {
        key: 'college_year_2_division', label: 'Y2 Div', group: 'collegeStats', type: 'select', width: 80, editable: true, required: 'optional',
        options: ['NCAA D1', 'NCAA D2', 'NCAA D3', 'NAIA', 'NJCAA']
    },
    { key: 'college_year_2_games', label: 'Y2 GP', group: 'collegeStats', type: 'number', width: 60, editable: true, required: 'optional' },
    { key: 'college_year_2_goals', label: 'Y2 G', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_2_assists', label: 'Y2 A', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_2_minutes', label: 'Y2 Min', group: 'collegeStats', type: 'number', width: 65, editable: true, required: 'optional' },
    // Year 3 (Junior)
    { key: 'college_year_3_url', label: 'Y3 URL', group: 'collegeStats', type: 'url', width: 80, editable: true, required: 'optional' },
    { key: 'college_year_3_club', label: 'Y3 School', group: 'collegeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    {
        key: 'college_year_3_division', label: 'Y3 Div', group: 'collegeStats', type: 'select', width: 80, editable: true, required: 'optional',
        options: ['NCAA D1', 'NCAA D2', 'NCAA D3', 'NAIA', 'NJCAA']
    },
    { key: 'college_year_3_games', label: 'Y3 GP', group: 'collegeStats', type: 'number', width: 60, editable: true, required: 'optional' },
    { key: 'college_year_3_goals', label: 'Y3 G', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_3_assists', label: 'Y3 A', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_3_minutes', label: 'Y3 Min', group: 'collegeStats', type: 'number', width: 65, editable: true, required: 'optional' },
    // Year 4 (Senior)
    { key: 'college_year_4_url', label: 'Y4 URL', group: 'collegeStats', type: 'url', width: 80, editable: true, required: 'optional' },
    { key: 'college_year_4_club', label: 'Y4 School', group: 'collegeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    {
        key: 'college_year_4_division', label: 'Y4 Div', group: 'collegeStats', type: 'select', width: 80, editable: true, required: 'optional',
        options: ['NCAA D1', 'NCAA D2', 'NCAA D3', 'NAIA', 'NJCAA']
    },
    { key: 'college_year_4_games', label: 'Y4 GP', group: 'collegeStats', type: 'number', width: 60, editable: true, required: 'optional' },
    { key: 'college_year_4_goals', label: 'Y4 G', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_4_assists', label: 'Y4 A', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_4_minutes', label: 'Y4 Min', group: 'collegeStats', type: 'number', width: 65, editable: true, required: 'optional' },
    // Year 5 (5th Year / Graduate)
    { key: 'college_year_5_url', label: 'Y5 URL', group: 'collegeStats', type: 'url', width: 80, editable: true, required: 'optional' },
    { key: 'college_year_5_club', label: 'Y5 School', group: 'collegeStats', type: 'text', width: 120, editable: true, required: 'optional' },
    {
        key: 'college_year_5_division', label: 'Y5 Div', group: 'collegeStats', type: 'select', width: 80, editable: true, required: 'optional',
        options: ['NCAA D1', 'NCAA D2', 'NCAA D3', 'NAIA', 'NJCAA']
    },
    { key: 'college_year_5_games', label: 'Y5 GP', group: 'collegeStats', type: 'number', width: 60, editable: true, required: 'optional' },
    { key: 'college_year_5_goals', label: 'Y5 G', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_5_assists', label: 'Y5 A', group: 'collegeStats', type: 'number', width: 55, editable: true, required: 'optional' },
    { key: 'college_year_5_minutes', label: 'Y5 Min', group: 'collegeStats', type: 'number', width: 65, editable: true, required: 'optional' },

    // === COLLEGE INFO ===
    { key: 'college_teams_names', label: 'College Teams', group: 'college', type: 'text', width: 150, editable: true, required: 'optional' },
    { key: 'college_teams_divisions', label: 'Team Divisions', group: 'college', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'college_teams_conferences', label: 'Conferences', group: 'college', type: 'text', width: 120, editable: true, required: 'optional' },
    { key: 'college_teams_records', label: 'Records', group: 'college', type: 'text', width: 100, editable: true, required: 'optional' },
    { key: 'college_stats_profile_url', label: 'Stats URL', group: 'college', type: 'url', width: 90, editable: true, required: 'optional' },
    { key: 'college_stats_summary', label: 'Stats Summary', group: 'college', type: 'text', width: 200, editable: true, required: 'optional' },
    { key: 'college_gpa', label: 'College GPA', group: 'college', type: 'text', width: 90, editable: true, required: 'optional' },

    // === INTERNAL ===
    { key: 'notes_internal', label: 'Notes', group: 'internal', type: 'text', width: 250, editable: true, required: 'optional' },
]

// Pre-built views
export const SAVED_VIEWS = {
    recruiting: {
        label: 'Recruiting View',
        icon: '🎯',
        columns: ['athlete_id', 'recruiting_class', 'process_status', 'first_name', 'last_name', 'sport', 'position_primary',
            'athletic_score', 'academic_score', 'stats_total_games', 'stats_total_goals', 'stats_total_assists',
            'budget_min', 'transfer_status', 'earliest_placement', 'latest_placement', 'placement_year_num', 'highlight_video_url']
    },
    academic: {
        label: 'Academic View',
        icon: '🎓',
        columns: ['athlete_id', 'first_name', 'last_name', 'sat_score', 'toefl_score', 'duolingo_score',
            'gpa_overall', 'gpa_germany', 'gpa_us', 'intended_major', 'academic_year',
            'transcripts_status', 'eligibility_status']
    },
    placement: {
        label: 'Placement View',
        icon: '🏫',
        columns: ['athlete_id', 'first_name', 'last_name', 'process_status', 'placement_year_num', 'placement_year',
            'offers_summary', 'target_university_name', 'committed_university_name', 'committed_division',
            'committed_conference', 'out_of_pocket_cost_commitment', 'placement_fee_status']
    },
    homeStats: {
        label: 'Home Stats',
        icon: '🏠',
        columns: ['athlete_id', 'first_name', 'last_name', 'sport', 'position_primary',
            'stats_total_games', 'stats_total_goals', 'stats_total_assists', 'stats_seasons_count', 'stats_freshness', 'scrape_source', 'scrape_status',
            'home_statistics_url', 'home_season_1_club_name', 'home_season_1_level_category', 'home_season_1_games_played', 'home_season_1_goals', 'home_season_1_assists',
            'home_season_2_club_name', 'home_season_2_games_played', 'home_season_2_goals', 'home_season_2_assists']
    },
    collegeStats: {
        label: 'College Stats',
        icon: '🇺🇸',
        columns: ['athlete_id', 'first_name', 'last_name', 'sport', 'position_primary',
            'college_year_1_url', 'college_year_1_club', 'college_year_1_division', 'college_year_1_games', 'college_year_1_goals', 'college_year_1_assists',
            'college_year_2_url', 'college_year_2_club', 'college_year_2_division', 'college_year_2_games', 'college_year_2_goals', 'college_year_2_assists']
    },
    minimal: {
        label: 'Minimal',
        icon: '📋',
        columns: ['athlete_id', 'recruiting_class', 'process_status', 'first_name', 'last_name', 'sport', 'position_primary', 'gender', 'citizenship']
    },
    full: {
        label: 'All Columns',
        icon: '📊',
        columns: null // null = show all
    }
}

// Helper to calculate completeness
export function calculateCompleteness(athlete) {
    const critical = COLUMNS.filter(c => c.required === 'critical')
    const important = COLUMNS.filter(c => c.required === 'important')

    const criticalFilled = critical.filter(c => athlete[c.key] && athlete[c.key] !== '').length
    const importantFilled = important.filter(c => athlete[c.key] && athlete[c.key] !== '').length

    const criticalPercent = Math.round((criticalFilled / critical.length) * 100)
    const importantPercent = Math.round((importantFilled / important.length) * 100)
    const overallPercent = Math.round(((criticalFilled + importantFilled) / (critical.length + important.length)) * 100)

    const missingCritical = critical.filter(c => !athlete[c.key] || athlete[c.key] === '').map(c => c.label)
    const missingImportant = important.filter(c => !athlete[c.key] || athlete[c.key] === '').map(c => c.label)

    return {
        criticalPercent,
        importantPercent,
        overallPercent,
        missingCritical,
        missingImportant,
        isComplete: criticalPercent === 100,
        isReady: criticalPercent === 100 && importantPercent >= 70
    }
}

// Get columns for a view
export function getColumnsForView(viewKey) {
    const view = SAVED_VIEWS[viewKey]
    if (!view || !view.columns) return COLUMNS
    return COLUMNS.filter(c => view.columns.includes(c.key))
}

// Get column by key
export function getColumn(key) {
    return COLUMNS.find(c => c.key === key)
}
