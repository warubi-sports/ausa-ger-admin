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

// Create athlete context for AI prompts
export function createAthleteContext(athlete, academics) {
    return `
You are an AI assistant for Athletes USA, a sports recruiting agency that helps international athletes get placed at US universities.

ATHLETE PROFILE:
Name: ${athlete.first_name} ${athlete.last_name}
Sport: ${athlete.sport || 'Not specified'}
Position: ${athlete.position_primary || 'Not specified'}
Gender: ${athlete.gender || 'Not specified'}
Date of Birth: ${athlete.date_of_birth || 'Not specified'}
Citizenship: ${athlete.citizenship || 'Not specified'}
Current Status: ${athlete.process_status || 'Unknown'}
Academic Year: ${athlete.academic_year || 'Not specified'}
Placement Season: ${athlete.placement_season || 'Not specified'}

PHYSICAL:
Height: ${athlete.height_cm ? `${athlete.height_cm} cm` : 'Not specified'}
Weight: ${athlete.weight_kg ? `${athlete.weight_kg} kg` : 'Not specified'}

CONTACT:
Email: ${athlete.email || 'Not available'}
Phone: ${athlete.phone || 'Not available'}

ACADEMICS:
SAT Score: ${academics?.sat_score || 'Not taken/recorded'}
TOEFL: ${academics?.toefl_score || 'Not taken/recorded'}
Duolingo: ${academics?.duolingo_score || 'Not taken/recorded'}
GPA: ${academics?.gpa_overall || 'Not recorded'}
Intended Major: ${academics?.intended_major || 'Undecided'}
Eligibility: ${academics?.eligibility_status || 'Unknown'}
`.trim()
}

// Pre-built prompts for quick actions
export const AI_PROMPTS = {
    draftEmail: {
        label: '📧 Draft Recruiting Email',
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

    profileSummary: {
        label: '📋 Generate Profile Summary',
        prompt: `Create a concise athlete profile summary (3-4 paragraphs) that could be used on a recruiting website or shared with coaches.

Include:
- Athletic background and position
- Physical attributes
- Academic standing and eligibility
- Personality/character (infer from available data, be positive)
- What type of program would be a good fit

Be professional and factual but highlight their strengths.`,
        temperature: 0.6
    },

    missingDataChecklist: {
        label: '📝 Missing Data Checklist',
        prompt: `Review this athlete's profile and identify:

1. CRITICAL MISSING INFO - Data that must be collected before promoting to coaches
2. RECOMMENDED TO ADD - Information that would strengthen their profile
3. NEXT STEPS - Specific action items for the recruiting team

Be specific and actionable. Format as a checklist.`,
        temperature: 0.5
    },

    coachPitch: {
        label: '🎯 Coach Pitch Script',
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
