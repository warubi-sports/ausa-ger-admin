/**
 * Athlete Export Utilities
 * Shared profile generation for CoachExport and BulkExport components
 */

/**
 * Extract structured data from an athlete record
 * @param {object} athlete - Athlete database record
 * @returns {object} Structured athlete data for formatting
 */
export function extractAthleteData(athlete) {
    // Basic info
    const name = `${athlete.first_name} ${athlete.last_name}`
    const position = athlete.position_primary || 'N/A'
    const sport = athlete.sport || 'Soccer'
    const height = athlete.height_cm ? `${athlete.height_cm}cm` : 'N/A'
    const citizenship = athlete.citizenship_1 || athlete.citizenship || 'N/A'
    const foot = athlete.strong_foot || 'N/A'

    // Scores
    const scores = {
        athletic: athlete.athletic_score ? `${athlete.athletic_score}/10` : null,
        academic: athlete.academic_score ? `${athlete.academic_score}/10` : null,
    }

    // Division predictions
    const divisionPredictions = []
    if (athlete.pred_ncaa_d1) divisionPredictions.push(`D1: ${athlete.pred_ncaa_d1}`)
    if (athlete.pred_ncaa_d2) divisionPredictions.push(`D2: ${athlete.pred_ncaa_d2}`)
    if (athlete.pred_ncaa_d3) divisionPredictions.push(`D3: ${athlete.pred_ncaa_d3}`)
    if (athlete.pred_naia) divisionPredictions.push(`NAIA: ${athlete.pred_naia}`)

    // Academics
    const academic = {
        sat: athlete.sat_score || null,
        toefl: athlete.toefl_score || null,
        gpa: athlete.gpa_overall || null,
        major: athlete.intended_major || null,
        eligibility: athlete.eligibility_status || null,
    }

    // Home career (4 seasons)
    const homeCareer = []
    for (let i = 1; i <= 4; i++) {
        const club = athlete[`home_season_${i}_club_name`]
        if (club) {
            homeCareer.push({
                season: i,
                club,
                level: athlete[`home_season_${i}_level_category`] || '',
                goals: athlete[`home_season_${i}_goals`] || '0',
                assists: athlete[`home_season_${i}_assists`] || '0',
                games: athlete[`home_season_${i}_games`] || '',
            })
        }
    }

    // College career (5 years)
    const yearLabels = ['Freshman', 'Sophomore', 'Junior', 'Senior', '5th Year']
    const collegeCareer = []
    for (let i = 1; i <= 5; i++) {
        const club = athlete[`college_year_${i}_club`]
        if (club) {
            collegeCareer.push({
                year: i,
                label: yearLabels[i - 1],
                club,
                division: athlete[`college_year_${i}_division`] || '',
                goals: athlete[`college_year_${i}_goals`] || '0',
                assists: athlete[`college_year_${i}_assists`] || '0',
                games: athlete[`college_year_${i}_games`] || '',
                url: athlete[`college_year_${i}_url`] || null,
            })
        }
    }

    // Links
    const links = {
        video: athlete.highlight_video_url || null,
        profile: athlete.ausa_profile_url || athlete.profile_url || null,
        homeStats: athlete.home_statistics_url || null,
    }

    // Placement info
    const placement = {
        status: athlete.transfer_status || null,
        season: athlete.placement_season_primary || athlete.placement_season || null,
    }

    return {
        name,
        position,
        sport,
        height,
        citizenship,
        foot,
        scores,
        divisionPredictions,
        academic,
        homeCareer,
        collegeCareer,
        links,
        placement,
        evalText: athlete.eval_ai_text || null,
    }
}

/**
 * Format athlete data as plain text profile
 * @param {object} data - Extracted athlete data from extractAthleteData()
 * @returns {string} Formatted text profile
 */
export function formatAsText(data) {
    const lines = [
        `═══════════════════════════════════════════════════════════════`,
        `                    ATHLETE PROFILE: ${data.name.toUpperCase()}`,
        `═══════════════════════════════════════════════════════════════`,
        ``,
        `📋 BASIC INFORMATION`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `Sport:        ${data.sport}`,
        `Position:     ${data.position}`,
        `Height:       ${data.height}`,
        `Strong Foot:  ${data.foot}`,
        `Citizenship:  ${data.citizenship}`,
    ]

    // Scores section
    if (data.scores.athletic || data.scores.academic) {
        lines.push(``)
        lines.push(`⭐ EVALUATION SCORES`)
        lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
        if (data.scores.athletic) lines.push(`Athletic:     ${data.scores.athletic}`)
        if (data.scores.academic) lines.push(`Academic:     ${data.scores.academic}`)
        if (data.divisionPredictions.length > 0) {
            lines.push(``)
            lines.push(`Division Fit: ${data.divisionPredictions.join(' | ')}`)
        }
    }

    // Academics section
    lines.push(``)
    lines.push(`🎓 ACADEMICS`)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    lines.push(`SAT Score:    ${data.academic.sat || 'N/A'}`)
    lines.push(`TOEFL:        ${data.academic.toefl || 'N/A'}`)
    lines.push(`GPA:          ${data.academic.gpa || 'N/A'}`)
    lines.push(`Major:        ${data.academic.major || 'Undeclared'}`)
    lines.push(`Eligibility:  ${data.academic.eligibility || 'Pending review'}`)

    // Home career
    lines.push(``)
    lines.push(`🏠 HOME COUNTRY CAREER`)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    if (data.homeCareer.length > 0) {
        data.homeCareer.forEach(s => {
            lines.push(`• ${s.club} (${s.level}) - ${s.goals}G/${s.assists}A`)
        })
    } else {
        lines.push(`No home career data recorded`)
    }

    // College career
    if (data.collegeCareer.length > 0) {
        lines.push(``)
        lines.push(`🇺🇸 US COLLEGE CAREER`)
        lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
        data.collegeCareer.forEach(s => {
            lines.push(`• ${s.label}: ${s.club} (${s.division}) - ${s.goals}G/${s.assists}A`)
        })
    }

    // Links
    lines.push(``)
    lines.push(`🎥 MEDIA & LINKS`)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    const linkLines = []
    if (data.links.video) linkLines.push(`Highlight Video: ${data.links.video}`)
    if (data.links.profile) linkLines.push(`Profile: ${data.links.profile}`)
    if (data.links.homeStats) linkLines.push(`Home Stats: ${data.links.homeStats}`)
    lines.push(linkLines.length > 0 ? linkLines.join('\n') : 'No media links available')

    // AI Evaluation (if present)
    if (data.evalText) {
        lines.push(``)
        lines.push(`📝 EVALUATION`)
        lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
        lines.push(data.evalText)
    }

    lines.push(``)
    lines.push(`═══════════════════════════════════════════════════════════════`)
    lines.push(`Generated by Athletes USA • ${new Date().toLocaleDateString()}`)
    lines.push(`═══════════════════════════════════════════════════════════════`)

    return lines.join('\n')
}

/**
 * Format athlete data as email template
 * @param {object} data - Extracted athlete data from extractAthleteData()
 * @returns {string} Formatted email template
 */
export function formatAsEmail(data) {
    const lines = [
        `Subject: ${data.sport} Prospect - ${data.name} (${data.position})`,
        ``,
        `Dear Coach,`,
        ``,
        `I'd like to introduce you to ${data.name}, a talented ${data.position} from ${data.citizenship}.`,
        ``,
        `PLAYER PROFILE`,
        `━━━━━━━━━━━━━━`,
        `• Name: ${data.name}`,
        `• Position: ${data.position}`,
        `• Height: ${data.height}`,
        `• Citizenship: ${data.citizenship}`,
    ]

    // Scores
    if (data.scores.athletic || data.scores.academic) {
        lines.push(``)
        lines.push(`EVALUATION SCORES`)
        if (data.scores.athletic) lines.push(`• Athletic: ${data.scores.athletic}`)
        if (data.scores.academic) lines.push(`• Academic: ${data.scores.academic}`)
    }

    // Academics
    const acadItems = []
    if (data.academic.sat) acadItems.push(`SAT: ${data.academic.sat}`)
    if (data.academic.toefl) acadItems.push(`TOEFL: ${data.academic.toefl}`)
    if (data.academic.gpa) acadItems.push(`GPA: ${data.academic.gpa}`)
    if (data.academic.major) acadItems.push(`Major: ${data.academic.major}`)

    if (acadItems.length > 0) {
        lines.push(``)
        lines.push(`ACADEMIC PROFILE`)
        acadItems.forEach(a => lines.push(`• ${a}`))
    }

    // College history
    if (data.collegeCareer.length > 0) {
        lines.push(``)
        lines.push(`COLLEGE HISTORY`)
        data.collegeCareer.forEach(s => {
            let entry = `• Year ${s.year}: ${s.club} ${s.division ? `(${s.division})` : ''} - ${s.games || '?'}GP, ${s.goals}G, ${s.assists}A`
            if (s.url) entry += ` [Stats: ${s.url}]`
            lines.push(entry)
        })
    }

    // Links
    lines.push(``)
    lines.push(`MEDIA & LINKS`)
    lines.push(`━━━━━━━━━━━━━━`)
    const linkLines = []
    if (data.links.video) linkLines.push(`Highlight Video: ${data.links.video}`)
    if (data.links.profile) linkLines.push(`Profile: ${data.links.profile}`)
    if (data.links.homeStats) linkLines.push(`Stats: ${data.links.homeStats}`)
    lines.push(linkLines.length > 0 ? linkLines.join('\n') : 'No links available')

    lines.push(``)
    lines.push(`Please let me know if you'd like more information or would like to set up a call.`)
    lines.push(``)
    lines.push(`Best regards,`)
    lines.push(`Athletes USA Team`)

    return lines.join('\n')
}

/**
 * Generate athlete profile in specified format
 * @param {object} athlete - Athlete database record
 * @param {'text' | 'email'} format - Output format
 * @returns {string} Formatted profile content
 */
export function generateAthleteProfile(athlete, format = 'text') {
    const data = extractAthleteData(athlete)

    switch (format) {
        case 'email':
            return formatAsEmail(data)
        case 'text':
        default:
            return formatAsText(data)
    }
}
