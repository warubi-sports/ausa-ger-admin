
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
      You are a world-class sports scout and recruitment analyst for US College Sports.
      Analyze the following athlete profile for a college coach.

      Athlete: ${athlete.fullName}
      Sport: ${athlete.sport}
      Position: ${athlete.position.primary}
      Cohort: ${athlete.cohort}

      Scores (Scale 0-10):
      - Athletic: ${athlete.scores.athletic} (Algorithm)
      - Academic: ${athlete.scores.academic} (Algorithm)
      - Eye Test: ${athlete.scores.eyeTest} (Scout Grade)
      - Scout Notes: ${athlete.scores.notes}

      History:
      ${JSON.stringify(athlete.history)}

      Eligibility Status: ${athlete.eligibility.status} (${athlete.eligibility.notes})

      Please provide a concise but impactful summary covering:
      1. **The "Pitch"**: Why this athlete is a great fit (highlight strengths).
      2. **Areas for Improvement**: What specific stats or academic areas need work.
      3. **Comparison**: How they compare to a typical D1 vs D2 recruit based on this data.

      Format the response in clean HTML using <h4>, <ul>, <li>, and <p> tags for easy rendering. Keep it professional and encouraging but realistic.
    `;

    const response = await callGemini(prompt, 'Athlete Analysis', { temperature: 0.7 });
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
        Act as a concise College Sports Scout.
        Compare these two athletes for a coach.

        Athlete A: ${a.fullName}
        - Pos: ${a.position.primary}
        - Athletic Score: ${a.scores.athletic}/10
        - Academic GPA: ${a.academic.gpa}
        - Budget Needed: ${a.budget.min}
        - Style/Notes: ${a.scores.notes}

        Athlete B: ${b.fullName}
        - Pos: ${b.position.primary}
        - Athletic Score: ${b.scores.athletic}/10
        - Academic GPA: ${b.academic.gpa}
        - Budget Needed: ${b.budget.min}
        - Style/Notes: ${b.scores.notes}

        Provide a 2-sentence trade-off summary.
        Format: "Choose **[A]** if you need [Strength]. Choose **[B]** if you prefer [Strength]."
        Focus on the biggest differentiator (e.g. Budget vs Talent, or Academics vs Speed).
        Do not use introduction text.
    `;

    const response = await callGemini(prompt, 'Athlete Comparison', { temperature: 0.7 });
    return response || "Comparison unavailable.";
  } catch (e) {
    return "Comparison unavailable.";
  }
};

export const generateLegacyPitch = async (target: Athlete, alumni: Athlete): Promise<string> => {
  try {
    const prompt = `
        Write a 1-paragraph "Sales Pitch" for a college coach about a new recruit, comparing them to a successful alumni.

        Candidate: ${target.fullName} (${target.cohort})
        - Height: ${target.heightCm}cm
        - Athletic Score: ${target.scores.athletic}
        - Best Trait: ${target.ai.strengths[0] || 'Potential'}

        Alumni Match: ${alumni.fullName} (Placed at ${alumni.commitment?.university})
        - Height: ${alumni.heightCm}cm
        - Athletic Score: ${alumni.scores.athletic}
        - Success: Placed in ${alumni.placement.year}

        Goal: Convince the coach that ${target.firstName} is the "next ${alumni.lastName}".
        Tone: Objective, data-driven, exciting.
        Keep it under 60 words.
    `;

    const response = await callGemini(prompt, 'Legacy Pitch Generator', { temperature: 0.7 });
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
