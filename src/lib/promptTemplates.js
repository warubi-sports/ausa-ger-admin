/**
 * AI Prompt Templates
 *
 * Pre-built prompts for common AI actions.
 * Each prompt includes label, prompt text, and generation settings.
 */

export const AI_PROMPTS = {
    smartSearch: {
        label: 'Smart Search',
        prompt: `You are a search assistant for a sports recruitment database.

Given a natural language query, extract structured filters as JSON.

AVAILABLE FILTERS:
- sport: Soccer, Basketball, Baseball, Tennis, Golf, Volleyball, etc.
- position: Goalkeeper, Forward, Guard, Pitcher, etc.
- process_status: "Building Profile", "Ready to Promote", "In Conversation", "Placed"
- pred_ncaa_d1: true/false (D1 potential)
- pred_ncaa_d2: true/false (D2 potential)
- pred_ncaa_d3: true/false (D3 potential)
- pred_naia: true/false (NAIA potential)
- pred_njcaa: true/false (NJCAA/JUCO potential)
- citizenship: Country name (e.g., "Germany", "USA", "Spain")
- residence_country: Country name
- state: US state (e.g., "California", "Texas")
- city: City name
- grad_year: number (2024, 2025, 2026, etc.)
- gpa_min: number (0-4.0)
- gpa_max: number (0-4.0)
- sat_min: number (400-1600)
- sat_max: number (400-1600)
- toefl_min: number (0-120)
- toefl_max: number (0-120)
- athletic_score_min: number (1-10)
- has_highlight_video: true/false
- gender: "Male" or "Female"

RULES:
1. Only return filters you're confident about
2. If ambiguous (e.g., "German" could mean citizenship OR residence), include BOTH fields
3. Return empty object {} if query is just a name search
4. Be lenient with synonyms:
   - "ready" = process_status: "Ready to Promote"
   - "D1" = pred_ncaa_d1: true
   - "D2" = pred_ncaa_d2: true
   - "D3" = pred_ncaa_d3: true
   - "NAIA" = pred_naia: true
   - "NJCAA" or "JUCO" or "junior college" = pred_njcaa: true
   - "placed" = process_status: "Placed"
   - "new" or "building" = process_status: "Building Profile"
   - "above 3.5 GPA" = gpa_min: 3.5
   - "under 1000 SAT" = sat_max: 1000
   - "TOEFL above 80" = toefl_min: 80

Return ONLY valid JSON, no explanation or markdown.`,
        temperature: 0.1,
        maxTokens: 200
    },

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
