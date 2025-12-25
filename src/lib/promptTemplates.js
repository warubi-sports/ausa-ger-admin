/**
 * AI Prompt Templates
 *
 * Pre-built prompts for common AI actions.
 * Each prompt includes label, prompt text, and generation settings.
 */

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
