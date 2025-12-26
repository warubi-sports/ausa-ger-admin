/**
 * Athlete Context Builder
 *
 * Creates structured context from athlete data for AI prompts.
 * Formats athlete profile, stats, and academics into a consistent format.
 */

/**
 * Build home country stats summary from athlete columns
 */
function buildHomeStatsSummary(athlete) {
    const stats = []
    for (let i = 1; i <= 4; i++) {
        const club = athlete[`home_season_${i}_club_name`]
        if (club) {
            const level = athlete[`home_season_${i}_level_category`] || ''
            const games = athlete[`home_season_${i}_games_played`] || '?'
            const goals = athlete[`home_season_${i}_goals`] || '0'
            const assists = athlete[`home_season_${i}_assists`] || '0'
            stats.push(`Season ${i}: ${club} (${level}) - ${games} games, ${goals}G/${assists}A`)
        }
    }
    return stats
}

/**
 * Build US college stats summary from athlete columns
 */
function buildCollegeStatsSummary(athlete) {
    const stats = []
    const yearLabels = ['Freshman', 'Sophomore', 'Junior', 'Senior', '5th Year']
    for (let i = 1; i <= 5; i++) {
        const club = athlete[`college_year_${i}_club`]
        if (club) {
            const div = athlete[`college_year_${i}_division`] || ''
            const games = athlete[`college_year_${i}_games`] || '?'
            const goals = athlete[`college_year_${i}_goals`] || '0'
            const assists = athlete[`college_year_${i}_assists`] || '0'
            stats.push(`${yearLabels[i - 1]}: ${club} (${div}) - ${games} games, ${goals}G/${assists}A`)
        }
    }
    return stats
}

/**
 * Create comprehensive athlete context for AI prompts
 * Includes full career data, academics, and media links
 *
 * @param {object} athlete - Athlete record from database
 * @param {object} academics - Optional separate academics object
 * @returns {string} - Formatted context string
 */
export function createAthleteContext(athlete, academics) {
    const homeStats = buildHomeStatsSummary(athlete)
    const collegeStats = buildCollegeStatsSummary(athlete)

    return `
You are an AI assistant for Athletes USA, a sports recruiting agency that helps international athletes get placed at US universities.

ATHLETE PROFILE:
Name: ${athlete.first_name} ${athlete.last_name}
Sport: ${athlete.sport || 'Not specified'}
Position: ${athlete.position_primary || 'Not specified'}
Secondary Position: ${athlete.position_secondary || 'None'}
Gender: ${athlete.gender || 'Not specified'}
Date of Birth: ${athlete.date_of_birth || 'Not specified'}
Citizenship: ${athlete.citizenship || 'Not specified'}
Current Status: ${athlete.process_status || 'Unknown'}
Academic Year: ${athlete.academic_year || 'Not specified'}
Placement Season: ${athlete.placement_season || 'Not specified'}
Transfer Status: ${athlete.transfer_status || 'New recruit'}

PHYSICAL:
Height: ${athlete.height_cm ? `${athlete.height_cm} cm` : 'Not specified'}
Strong Foot: ${athlete.strong_foot || 'Not specified'}

EVALUATION SCORES (out of 10):
Athletic Score: ${athlete.athletic_score || 'Not rated'}
Academic Score: ${athlete.academic_score || 'Not rated'}
Physical Score: ${athlete.physical_score || 'Not rated'}
Responsiveness: ${athlete.responsive_score || 'Not rated'}

DIVISION PREDICTIONS:
NCAA D1: ${athlete.pred_ncaa_d1 || 'Not assessed'}
NCAA D2: ${athlete.pred_ncaa_d2 || 'Not assessed'}
NCAA D3: ${athlete.pred_ncaa_d3 || 'Not assessed'}
NAIA: ${athlete.pred_naia || 'Not assessed'}
NJCAA: ${athlete.pred_njcaa || 'Not assessed'}

HOME COUNTRY CAREER:${homeStats.length > 0 ? '\n' + homeStats.join('\n') : ' No data recorded'}
Home Stats URL: ${athlete.home_statistics_url || 'None'}

US COLLEGE CAREER:${collegeStats.length > 0 ? '\n' + collegeStats.join('\n') : ' No college history yet'}

ACADEMICS:
SAT Score: ${academics?.sat_score || athlete.sat_score || 'Not taken/recorded'}
TOEFL: ${academics?.toefl_score || athlete.toefl_score || 'Not taken/recorded'}
Duolingo: ${academics?.duolingo_score || athlete.duolingo_score || 'Not taken/recorded'}
GPA: ${academics?.gpa_overall || athlete.gpa_overall || 'Not recorded'}
Intended Major: ${academics?.intended_major || athlete.intended_major || 'Undecided'}
Eligibility: ${academics?.eligibility_status || 'Unknown'}

MEDIA:
Highlight Video: ${athlete.highlight_video_url || 'None'}
Profile URL: ${athlete.ausa_profile_url || athlete.profile_url || 'None'}

BUDGET:
Minimum: ${athlete.budget_min ? '$' + athlete.budget_min.toLocaleString() : 'Not specified'}
Maximum: ${athlete.budget_max ? '$' + athlete.budget_max.toLocaleString() : 'Not specified'}
`.trim()
}
