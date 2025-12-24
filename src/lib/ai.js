// AI Service for Gemini API calls
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY

export async function callGemini(prompt, context, options = {}) {
    if (!API_KEY) {
        throw new Error('No Gemini API key configured')
    }

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: `${context}\n\n${prompt}` }]
                }],
                generationConfig: {
                    maxOutputTokens: options.maxTokens || 800,
                    temperature: options.temperature || 0.7
                }
            })
        }
    )

    const data = await response.json()

    if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        return data.candidates[0].content.parts[0].text
    }

    throw new Error('No response from Gemini')
}

// Create athlete context for AI prompts - includes full career data
export function createAthleteContext(athlete, academics) {
    // Build home stats summary
    const homeStats = []
    for (let i = 1; i <= 4; i++) {
        const club = athlete[`home_season_${i}_club_name`]
        if (club) {
            const level = athlete[`home_season_${i}_level_category`] || ''
            const games = athlete[`home_season_${i}_games_played`] || '?'
            const goals = athlete[`home_season_${i}_goals`] || '0'
            const assists = athlete[`home_season_${i}_assists`] || '0'
            homeStats.push(`Season ${i}: ${club} (${level}) - ${games} games, ${goals}G/${assists}A`)
        }
    }

    // Build college stats summary
    const collegeStats = []
    const yearLabels = ['Freshman', 'Sophomore', 'Junior', 'Senior', '5th Year']
    for (let i = 1; i <= 5; i++) {
        const club = athlete[`college_year_${i}_club`]
        if (club) {
            const div = athlete[`college_year_${i}_division`] || ''
            const games = athlete[`college_year_${i}_games`] || '?'
            const goals = athlete[`college_year_${i}_goals`] || '0'
            const assists = athlete[`college_year_${i}_assists`] || '0'
            collegeStats.push(`${yearLabels[i - 1]}: ${club} (${div}) - ${games} games, ${goals}G/${assists}A`)
        }
    }

    return `
You are an AI assistant for Athletes USA, a sports recruiting agency that helps international athletes get placed at US universities.

ATHLETE PROFILE:
Name: ${athlete.first_name} ${athlete.last_name}
Sport: ${athlete.sport || 'Not specified'}
Position: ${athlete.position_primary || 'Not specified'}
Secondary Position: ${athlete.position_secondary || 'None'}
Gender: ${athlete.gender || 'Not specified'}
Date of Birth: ${athlete.date_of_birth || 'Not specified'}
Citizenship: ${athlete.citizenship_1 || athlete.citizenship || 'Not specified'}
Current Status: ${athlete.process_status || 'Unknown'}
Academic Year: ${athlete.academic_year || 'Not specified'}
Placement Season: ${athlete.placement_season_primary || athlete.placement_season || 'Not specified'}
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
Self-reported: ${athlete.budget_self_reported || 'Not specified'}
`.trim()
}

// Pre-built prompts for quick actions
export const AI_PROMPTS = {
    evaluateCoach: {
        label: '⭐ Coach Evaluation',
        prompt: `Write a professional athlete evaluation that would be shared with college coaches.

TONE: Professional, recruiting-focused, highlight strengths

FORMAT (use these exact headers):
## Athletic Assessment
[2-3 sentences on playing style, strengths, technical abilities based on position and stats]

## Career Progression
[1-2 sentences on their development trajectory based on home/college stats]

## Academic Readiness
[1-2 sentences on test scores, GPA, eligibility]

## Division Fit
[Recommend best division fit: NCAA D1, D2, D3, NAIA, or NJCAA with brief reasoning]

## Summary
[1 compelling sentence that sells this athlete]

Keep it factual but positive. Total length: 150-200 words.`,
        temperature: 0.6,
        isEval: true
    },

    evaluateInternal: {
        label: '🔒 Internal Evaluation',
        prompt: `Write an honest internal evaluation for the recruiting team (NOT to be shared with coaches).

TONE: Honest, analytical, identify gaps and concerns

FORMAT (use these exact headers):
## Strengths
[What makes this athlete stand out? Be specific.]

## Concerns & Gaps
[What are the weaknesses? Missing data? Red flags?]

## Academic Risk
[Any concerns about eligibility, test scores, GPA?]

## Realistic Division Placement
[Based on honest assessment, where can they actually get placed?]

## Action Items
[What does the team need to do next for this athlete?]

Be honest and direct. This is for internal use only. Total length: 150-200 words.`,
        temperature: 0.5,
        isEval: true
    },

    draftEmail: {
        label: '📧 Email',
        prompt: `Write a professional, personalized recruiting email to send to US college coaches about this athlete. 
        
Include:
- A compelling subject line at the top
- Brief introduction of the athlete
- Key athletic highlights and achievements
- Academic standing (if good)
- Why they'd be a good fit for a college program
- Professional closing

Keep it concise (under 200 words) and make it feel personalized, not generic.`,
        temperature: 0.7
    },

    missingDataChecklist: {
        label: '📝 Checklist',
        prompt: `Review this athlete's profile and identify:

1. CRITICAL MISSING INFO - Data that must be collected before promoting to coaches
2. RECOMMENDED TO ADD - Information that would strengthen their profile
3. NEXT STEPS - Specific action items for the recruiting team

Be specific and actionable. Format as a checklist.`,
        temperature: 0.5
    },

    coachPitch: {
        label: '🎯 Pitch',
        prompt: `Write a short phone/video call pitch script (30-60 seconds when spoken) for presenting this athlete to a college coach.

Include:
- Strong opening hook
- Key selling points
- Academic eligibility summary
- Call to action

Make it conversational and enthusiastic but professional.`,
        temperature: 0.7
    }
}

export function hasApiKey() {
    return !!API_KEY
}

// ========================================
// RISK FLAGS - Automatic Early Warning System
// ========================================

/**
 * Calculate days since last update
 */
function daysSinceUpdate(athlete) {
    if (!athlete.updated_at) return Infinity
    const updated = new Date(athlete.updated_at)
    const now = new Date()
    return Math.floor((now - updated) / (1000 * 60 * 60 * 24))
}

/**
 * Check if athlete is in active pipeline stages
 */
function isActiveStatus(status) {
    const activeStatuses = [
        'new',
        'building profile',
        'ready to promote',
        'in conversation',
        'offer received'
    ]
    return activeStatuses.includes(status?.toLowerCase())
}

/**
 * Calculate risk flags for an athlete
 * Returns array of { type, severity, message } objects
 */
export function calculateRiskFlags(athlete) {
    const flags = []
    const status = athlete.process_status?.toLowerCase()

    // 1. STALE - No updates in 14+ days while in active status
    if (isActiveStatus(status)) {
        const days = daysSinceUpdate(athlete)
        if (days >= 21) {
            flags.push({
                type: 'stale',
                severity: 'danger',
                message: `No updates for ${days} days`
            })
        } else if (days >= 14) {
            flags.push({
                type: 'stale',
                severity: 'warning',
                message: `No updates for ${days} days`
            })
        }
    }

    // 2. INCOMPLETE - Missing critical fields for current stage
    if (status === 'ready to promote' || status === 'in conversation') {
        const missingCritical = []
        if (!athlete.highlight_video_url) missingCritical.push('video')
        if (!athlete.sat_score && !athlete.duolingo_score && !athlete.toefl_score) {
            missingCritical.push('test scores')
        }
        if (!athlete.athletic_score) missingCritical.push('athletic rating')
        if (missingCritical.length > 0) {
            flags.push({
                type: 'incomplete',
                severity: 'warning',
                message: `Missing: ${missingCritical.join(', ')}`
            })
        }
    }

    // 3. ACADEMIC RISK - Low scores for target division
    const satScore = parseInt(athlete.sat_score) || 0
    const targetD1 = athlete.pred_ncaa_d1 === 'Yes' || athlete.pred_ncaa_d1 === 'Maybe'
    if (targetD1 && satScore > 0 && satScore < 1000) {
        flags.push({
            type: 'academic',
            severity: 'warning',
            message: 'SAT below D1 threshold'
        })
    }
    if (satScore > 0 && satScore < 800) {
        flags.push({
            type: 'academic',
            severity: 'danger',
            message: 'SAT very low - eligibility risk'
        })
    }

    // 4. NO VIDEO - Critical for promotion
    if ((status === 'building profile' || status === 'ready to promote') && !athlete.highlight_video_url) {
        flags.push({
            type: 'video',
            severity: 'warning',
            message: 'No highlight video'
        })
    }

    // 5. RESPONSIVE CONCERN - Low responsiveness score
    if (athlete.responsive_score && athlete.responsive_score < 4) {
        flags.push({
            type: 'unresponsive',
            severity: 'warning',
            message: 'Low responsiveness'
        })
    }

    return flags
}

/**
 * Get the highest severity flag for an athlete
 */
export function getHighestSeverityFlag(athlete) {
    const flags = calculateRiskFlags(athlete)
    if (flags.length === 0) return null

    const dangerFlag = flags.find(f => f.severity === 'danger')
    if (dangerFlag) return dangerFlag

    return flags.find(f => f.severity === 'warning') || flags[0]
}

// ========================================
// INSIGHTS - AI-powered roster intelligence
// ========================================

/**
 * Generate roster insights (no API call - computed locally)
 */
export function generateRosterInsights(athletes) {
    const insights = []
    const now = new Date()

    // 1. Stale profiles count
    const staleCount = athletes.filter(a => {
        const days = daysSinceUpdate(a)
        return isActiveStatus(a.process_status) && days >= 14
    }).length
    if (staleCount > 0) {
        insights.push({
            type: 'stale',
            priority: 'high',
            message: `${staleCount} athlete${staleCount > 1 ? 's' : ''} need${staleCount === 1 ? 's' : ''} attention - no updates in 14+ days`,
            filter: { stale: true }
        })
    }

    // 2. Ready but not promoted
    const readyCount = athletes.filter(a =>
        a.process_status?.toLowerCase() === 'ready to promote'
    ).length
    if (readyCount > 0) {
        insights.push({
            type: 'ready',
            priority: 'medium',
            message: `${readyCount} athlete${readyCount > 1 ? 's' : ''} ready to promote to coaches`,
            filter: { status: 'ready to promote' }
        })
    }

    // 3. D1 candidates in early stages
    const d1InProgress = athletes.filter(a => {
        const status = a.process_status?.toLowerCase()
        return (a.pred_ncaa_d1 === 'Yes' || a.athletic_score >= 8) &&
            (status === 'new' || status === 'building profile')
    }).length
    if (d1InProgress > 0) {
        insights.push({
            type: 'd1',
            priority: 'medium',
            message: `${d1InProgress} potential D1 candidate${d1InProgress > 1 ? 's' : ''} still in early pipeline`,
            filter: { division: 'D1', early: true }
        })
    }

    // 4. Missing videos
    const noVideoCount = athletes.filter(a => {
        const status = a.process_status?.toLowerCase()
        return !a.highlight_video_url &&
            (status === 'building profile' || status === 'ready to promote')
    }).length
    if (noVideoCount > 0) {
        insights.push({
            type: 'video',
            priority: 'medium',
            message: `${noVideoCount} athlete${noVideoCount > 1 ? 's' : ''} missing highlight video`,
            filter: { noVideo: true }
        })
    }

    // 5. Academic concerns
    const academicRisk = athletes.filter(a => {
        const sat = parseInt(a.sat_score) || 0
        return sat > 0 && sat < 900
    }).length
    if (academicRisk > 0) {
        insights.push({
            type: 'academic',
            priority: 'high',
            message: `${academicRisk} athlete${academicRisk > 1 ? 's' : ''} with academic eligibility concerns`,
            filter: { academicRisk: true }
        })
    }

    // 6. Total in active pipeline
    const activeCount = athletes.filter(a => isActiveStatus(a.process_status)).length
    if (activeCount > 0) {
        insights.push({
            type: 'active',
            priority: 'low',
            message: `${activeCount} active athlete${activeCount > 1 ? 's' : ''} in pipeline`,
            filter: { active: true }
        })
    }

    // Sort by priority
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    return insights.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
}
