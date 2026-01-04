
import { callGemini } from '../../lib/geminiClient';
import { Athlete, CoachRequestFilters } from './types';

// Helper to parse JSON from AI response text
function parseJsonFromText(text: string): any {
  try {
    // Try direct parse first
    return JSON.parse(text);
  } catch {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1].trim());
    }
    // Try to find JSON object/array in response
    const objectMatch = text.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      return JSON.parse(objectMatch[0]);
    }
    throw new Error('No valid JSON found in response');
  }
}

export const generateAthleteAnalysis = async (athlete: Athlete): Promise<string> => {
  try {
    const prompt = `
You are a senior college athletics placement consultant with 15+ years of experience evaluating international student-athletes for NCAA, NAIA, and NJCAA programs. You've placed hundreds of athletes and know exactly what coaches look for.

ATHLETE PROFILE:
Name: ${athlete.fullName}
Sport: ${athlete.sport}
Position: ${athlete.position.primary}${athlete.position.secondary ? ` (Secondary: ${athlete.position.secondary})` : ''}
Recruitment Year: ${athlete.cohort}

EVALUATION SCORES (0-10 scale):
- Athletic Score: ${athlete.scores.athletic || 'Not evaluated'} (algorithm-based)
- Academic Score: ${athlete.scores.academic || 'Not evaluated'} (algorithm-based)
- Eye Test: ${athlete.scores.eyeTest || 'Not rated'} (scout assessment)
${athlete.scores.notes ? `- Scout Notes: ${athlete.scores.notes}` : ''}

PLAYING HISTORY:
${athlete.history ? JSON.stringify(athlete.history) : 'No history available'}

ELIGIBILITY: ${athlete.eligibility.status || 'Unknown'}${athlete.eligibility.notes ? ` - ${athlete.eligibility.notes}` : ''}

Provide a professional assessment that a placement consultant would share with their team. Be direct and honest - coaches appreciate straight talk.

FORMAT YOUR RESPONSE WITH THESE EXACT SECTIONS:

<h4>Quick Take</h4>
<p>[2-3 sentences max. What's the headline? Is this athlete placement-ready or needs work? What type of program fits them?]</p>

<h4>Division Fit</h4>
<ul>
<li><strong>Best fit:</strong> [D1/D2/D3/NAIA/NJCAA and why in 10 words or less]</li>
<li><strong>Stretch goal:</strong> [Higher division possibility, if any, and what's needed]</li>
</ul>

<h4>Selling Points</h4>
<ul>
<li>[Top strength coaches will notice - be specific]</li>
<li>[Second strength - athletic, academic, or character-based]</li>
<li>[Third strength if applicable]</li>
</ul>

<h4>Gaps to Address</h4>
<ul>
<li>[Most critical gap for placement - be specific about what's missing]</li>
<li>[Secondary gap if significant]</li>
</ul>

<h4>Next Steps</h4>
<p>[1-2 actionable items: what does this athlete need to do or what do we need to collect to improve their placement chances?]</p>

RULES:
- Be concise - coaches skim, they don't read essays
- Never use emojis or exclamation marks
- Be realistic - overpromising hurts everyone
- If data is missing, say so directly
- Focus on placement viability, not potential
    `;

    const response = await callGemini(prompt, 'Athlete Analysis', { temperature: 0.5 });
    return response || "Analysis could not be generated at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "<p class='text-red-400'>Error generating AI analysis. Please check your API key or try again later.</p>";
  }
};

export const generateImprovementPlan = async (feedbackInput: string, _imageBase64?: string): Promise<string> => {
  try {
    // Note: Image support not available via Edge Function - text only
    const prompt = `
    You are a Senior Product Manager helping to improve an Athlete Management App (ScoutVision Pro).
    A user just submitted this feedback: "${feedbackInput}"

    Provide a structured implementation plan:
    1. **Context Analysis**: Briefly acknowledge what part of the app this refers to.
    2. **Proposed Solution**: Technical and design approach to solve it.
    3. **Impact**: Priority level (High/Medium/Low).

    Keep it concise and actionable for developers.
    `;

    const response = await callGemini(prompt, 'Product Feedback Analysis', { temperature: 0.7 });
    return response || "Plan could not be generated.";
  } catch (e) {
    console.error("Feedback Gen Error", e);
    return "Error analyzing feedback.";
  }
};

export const parseAthleteFromText = async (text: string): Promise<Partial<Athlete>> => {
  try {
    const prompt = `
        Extract athlete data from the following text and return a JSON object.
        Only return the JSON object, no code fences or extra text.
        If a field is not found, leave it undefined or null.

        Fields to extract:
        - firstName, lastName
        - sport (Soccer, Golf, etc - infer if possible)
        - gender (Male, Female)
        - dob (YYYY-MM-DD format, estimate year if age is given)
        - citizenship
        - email
        - heightCm, weightKg
        - position: { primary, secondary }
        - academic: { gpa, sat, toefl, major }
        - budget: { min, max }
        - links: { pipedrive, profile } (Extract full URLs if present)

        Text to parse:
        "${text}"
    `;

    const response = await callGemini(prompt, 'Athlete Data Extraction', { temperature: 0.3 });
    if (response) {
      return parseJsonFromText(response);
    }
    return {};
  } catch (e) {
    console.error("Parsing error", e);
    return {};
  }
};

export const parseCoachCriteria = async (text: string): Promise<CoachRequestFilters | null> => {
  try {
    const prompt = `
        You are an expert sports scout assistant.
        A user (scout) has pasted a "Coach Request" or typed a search query.
        Your job is to extract strict filtering criteria and preferences to find the best matching athletes.

        Context:
        - Cohorts: "2025", "2026", "Historic".
        - Sports: Soccer, Golf, Tennis, Track.
        - Positions: Map fuzzy terms to standard ones (e.g. "keeper" -> "GK", "No 6" -> "CDM", "Center Half" -> "CB").
        - Heights: Convert feet/inches to CM (e.g. "6'2" -> 188).
        - Budget: Convert to number (e.g. "20k" -> 20000). "Full ride" means budget 0.
        - Strong Foot: "Left", "Right", or "Both".
        - Levels: Detect requested levels like "D1", "D2", "NAIA", "High Academic".

        Input Text: "${text}"

        Return a JSON object with:
        - sport (string, inferred)
        - gender (Male/Female, inferred)
        - position (string, standard abbr)
        - cohort ("2025" | "2026" | "Historic")
        - minHeight (number in cm)
        - maxBudget (number in USD, use 0 if they want full scholarship)
        - minGpa (number)
        - minAthleticScore (number 0-10, infer quality. 'Top player' = 8+, 'Good' = 6+)
        - strongFoot ('Left' | 'Right' | 'Both')
        - targetLevels (Array of strings: ['d1', 'd2', 'naia', 'njcaa'])
        - citizenship (string, e.g. "Germany", "UK")
        - summary (A short 5-word summary, e.g. "2026 Left-footed CB, <20k")

        Only return the JSON. No Markdown.
    `;

    const response = await callGemini(prompt, 'Coach Search Parser', { temperature: 0.3 });
    if (response) {
      return parseJsonFromText(response);
    }
    return null;
  } catch (e) {
    console.error("Coach Request Parse Error", e);
    return null;
  }
};

export const rewritePitch = async (currentPitch: string, tone: 'Exciting' | 'Professional' | 'Academic-Focus'): Promise<string> => {
  try {
    const prompt = `
You are a senior college athletics placement consultant with 15+ years of experience placing international student-athletes at NCAA, NAIA, and NJCAA programs. You understand that coaches receive hundreds of emails daily and have limited time.

Rewrite this athlete introduction email for a college coach.

CURRENT EMAIL:
"${currentPitch}"

TARGET TONE: ${tone}

CRITICAL RULES:
- Keep ALL stats exactly as provided (Height, GPA, SAT, TOEFL, etc.)
- Never use emojis or excessive punctuation
- Maximum 150 words for the body
- Use a clear, scannable format coaches can read in 30 seconds
- Sound like a credible placement professional, not a salesperson

TONE-SPECIFIC GUIDELINES:

If 'Professional':
- Lead with the most relevant athletic credential
- Present facts without embellishment
- Use structure: Quick intro → Key athletic facts → Academics → Clear next step
- Tone: Confident but not pushy. You're presenting an opportunity, not begging.
- Example opening: "I'd like to introduce [Name], a [position] from [country] who may fit your program's needs."

If 'Exciting':
- Lead with what makes this athlete special or unique
- Highlight upside and potential without hyperbole
- Use action verbs but stay professional (no "HUGE" or "amazing")
- Tone: Enthusiastic expert sharing a genuine find
- Example opening: "[Name] is the type of [position] that doesn't come along often—[specific standout quality]."

If 'Academic-Focus':
- Lead with academic credentials (GPA, SAT, intended major)
- Position athlete as a scholar-athlete fit for academically rigorous programs
- Emphasize eligibility and classroom readiness
- Tone: Thoughtful, emphasizing the whole student-athlete
- Example opening: "For programs that prioritize academic excellence, [Name] presents a compelling profile: [GPA]/[SAT] with a focus in [Major]."

OUTPUT FORMAT:
Subject: [Concise, informative subject line - no clickbait]

[Email body - professional greeting, 2-3 short paragraphs, clear sign-off]

Do not include any preamble or explanation. Output only the email.
    `;
    const response = await callGemini(prompt, 'Pitch Rewriter', { temperature: 0.6 });
    return response || currentPitch;
  } catch (e) {
    return currentPitch;
  }
};

export const generateComparisonSummary = async (a: Athlete, b: Athlete): Promise<string> => {
  try {
    const prompt = `
You are a senior college athletics placement consultant advising your team on two athletes for the same roster spot.

ATHLETE A: ${a.fullName}
- Position: ${a.position.primary}${a.position.secondary ? ` / ${a.position.secondary}` : ''}
- Athletic Score: ${a.scores.athletic || 'Not rated'}/10
- Academic: GPA ${a.academic.gpa || 'N/A'}${a.academic.sat ? `, SAT ${a.academic.sat}` : ''}
- Budget: $${a.budget.min?.toLocaleString() || '?'}${a.budget.max ? ` - $${a.budget.max.toLocaleString()}` : ''}
- Scout Notes: ${a.scores.notes || 'None'}

ATHLETE B: ${b.fullName}
- Position: ${b.position.primary}${b.position.secondary ? ` / ${b.position.secondary}` : ''}
- Athletic Score: ${b.scores.athletic || 'Not rated'}/10
- Academic: GPA ${b.academic.gpa || 'N/A'}${b.academic.sat ? `, SAT ${b.academic.sat}` : ''}
- Budget: $${b.budget.min?.toLocaleString() || '?'}${b.budget.max ? ` - $${b.budget.max.toLocaleString()}` : ''}
- Scout Notes: ${b.scores.notes || 'None'}

Provide a direct 2-sentence comparison that helps a coach decide.

FORMAT (use exactly):
Choose <strong>${a.firstName}</strong> if [specific strength or scenario]. Choose <strong>${b.firstName}</strong> if [specific strength or scenario].

RULES:
- Focus on the single biggest differentiator (budget vs talent, academics vs athleticism, etc.)
- Be specific - avoid vague terms like "better" or "stronger"
- No introduction, no emojis, no fluff
- If data is missing for meaningful comparison, say so directly
    `;

    const response = await callGemini(prompt, 'Athlete Comparison', { temperature: 0.5 });
    return response || "Comparison unavailable.";
  } catch (e) {
    return "Comparison unavailable.";
  }
};

export const generateLegacyPitch = async (target: Athlete, alumni: Athlete): Promise<string> => {
  try {
    const prompt = `
You are a senior college athletics placement consultant crafting a comparison pitch for a coach. Your agency previously placed a similar athlete at their program - now you're presenting their potential successor.

NEW CANDIDATE: ${target.fullName} (${target.cohort})
- Position: ${target.position.primary}
- Height: ${target.heightCm ? `${target.heightCm}cm` : 'Not recorded'}
- Athletic Score: ${target.scores.athletic || 'Not rated'}/10
- Key Strength: ${target.ai?.strengths?.[0] || 'High potential'}

SUCCESSFUL PLACEMENT: ${alumni.fullName}
- Placed at: ${alumni.commitment?.university || 'Unknown program'}
- Placement Year: ${alumni.placement?.year || 'Previous cycle'}
- Height: ${alumni.heightCm ? `${alumni.heightCm}cm` : 'N/A'}
- Athletic Score: ${alumni.scores.athletic || 'N/A'}/10

Write a 2-3 sentence pitch that connects the new candidate to the successful placement. This is for internal use - help the placement team see the comparison angle.

FORMAT:
A single paragraph that: (1) references the past success, (2) draws a specific parallel, (3) suggests why this candidate could replicate that success.

RULES:
- Maximum 60 words
- Be specific about the similarity (height, position, playing style, etc.)
- Professional tone - no hype words like "amazing" or "incredible"
- If the comparison is weak (missing data), acknowledge it honestly
- No emojis
    `;

    const response = await callGemini(prompt, 'Legacy Pitch Generator', { temperature: 0.5 });
    return response || "";
  } catch (e) {
    return "";
  }
};

export const parseAthleteUpdate = async (currentData: Athlete, inputLog: string): Promise<{
  updates: Partial<Athlete>;
  summaryNote: string;
  detectedChanges: { field: string; oldVal: any; newVal: any }[];
}> => {
  try {
    const prompt = `
        You are a Data Entry AI for a sports agency.
        Compare the current athlete data with the "New Scout Log".
        Extract ANY concrete data changes (GPA, Height, SAT, Position, Status, etc) into a JSON patch object.
        Also generate a concise "Summary Note" of the interaction to save in the activity log.

        Current Data:
        - GPA: ${currentData.academic.gpa}
        - SAT: ${currentData.academic.sat}
        - Height: ${currentData.heightCm}
        - Weight: ${currentData.weightKg}
        - Status: ${currentData.status}
        - Budget: ${currentData.budget.min} - ${currentData.budget.max}

        New Scout Log:
        "${inputLog}"

        Return JSON format:
        {
            "updates": { ...nested fields to update... },
            "summaryNote": "Brief summary of the log (e.g. 'Updated GPA to 3.5 and noted interest in Florida schools')",
            "detectedChanges": [ { "field": "academic.gpa", "oldVal": 3.2, "newVal": 3.5 }, ... ]
        }

        Rules:
        - Only include "updates" if the value actually changed or is new.
        - If no data changed, "updates" should be empty.
        - "summaryNote" should always be generated.
        - Handle nested fields like "academic.gpa" or "budget.min" correctly in the JSON structure.
    `;

    const response = await callGemini(prompt, 'Scout Log Parser', { temperature: 0.3 });
    if (response) {
      return parseJsonFromText(response);
    }
    throw new Error("Empty response");
  } catch (e) {
    console.error("Log Parse Error", e);
    return { updates: {}, summaryNote: inputLog, detectedChanges: [] };
  }
};
