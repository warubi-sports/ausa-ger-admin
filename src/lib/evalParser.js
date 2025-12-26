/**
 * Eval Parser Service
 *
 * Extracts structured data from free-text evaluation notes.
 * Handles various formats: "SAT: 1220", "GPA: 3.9", "Major: Psychology"
 */

/**
 * Parse SAT score from text
 * Handles: "SAT: 1220", "SAT 1220", "SAT:1220", "SAT: tbd"
 */
function parseSAT(text) {
    if (!text) return null

    // Look for SAT followed by a number
    const patterns = [
        /SAT[:\s]+(\d{3,4})/i,
        /SAT\/ACT[:\s]+(\d{3,4})/i,
    ]

    for (const pattern of patterns) {
        const match = text.match(pattern)
        if (match) {
            const score = parseInt(match[1])
            if (score >= 400 && score <= 1600) {
                return score
            }
        }
    }

    return null
}

/**
 * Parse TOEFL score from text
 * Handles: "TOEFL: 95", "TOEFL 100", "TOEFL: tbd"
 */
function parseTOEFL(text) {
    if (!text) return null

    const patterns = [
        /TOEFL[:\s]+(\d{2,3})/i,
        /TOEFL[:\s]+iBT[:\s]*(\d{2,3})/i,
    ]

    for (const pattern of patterns) {
        const match = text.match(pattern)
        if (match) {
            const score = parseInt(match[1])
            if (score >= 0 && score <= 120) {
                return score
            }
        }
    }

    return null
}

/**
 * Parse GPA from text
 * Handles: "GPA: 3.9", "GPA 3.5", "GPA: approx. 4.0", "US GPA: 3.8"
 */
function parseGPA(text) {
    if (!text) return null

    const patterns = [
        /(?:US\s+)?GPA[:\s]+(?:approx\.?\s*)?(\d+[.,]\d+)/i,
        /(?:US\s+)?GPA[:\s]+(\d+[.,]\d+)/i,
    ]

    for (const pattern of patterns) {
        const match = text.match(pattern)
        if (match) {
            const gpa = parseFloat(match[1].replace(',', '.'))
            if (gpa >= 0 && gpa <= 4.0) {
                return gpa
            }
        }
    }

    return null
}

/**
 * Parse Major/Field of Study from text
 * Handles: "Major: Psychology", "Major: Business/Finance", "nutrition major"
 */
function parseMajor(text) {
    if (!text) return null

    const patterns = [
        /Major[:\s]+([^\n\r,]+)/i,           // "Major: Psychology"
        /Field of Study[:\s]+([^\n\r,]+)/i,  // "Field of Study: Business"
        /Intended Major[:\s]+([^\n\r,]+)/i,  // "Intended Major: Engineering"
        /(\w+(?:\s+\w+)?)\s+major\b/i,       // "nutrition major", "business admin major"
    ]

    for (const pattern of patterns) {
        const match = text.match(pattern)
        if (match) {
            let major = match[1].trim()
            // Clean up common suffixes and noise
            major = major.replace(/Budget.*/i, '').trim()
            major = major.replace(/\s*,\s*$/, '')
            major = major.replace(/^\s*(a|an|the)\s+/i, '') // Remove articles

            // Skip non-major words
            const skipWords = ['tbd', 'open', 'undecided', 'will', 'do', 'has', 'no', 'very', 'probably']
            if (major && !skipWords.includes(major.toLowerCase())) {
                return major.slice(0, 200) // Limit length
            }
        }
    }

    return null
}

/**
 * Parse Budget from text
 * Handles: "Budget: 10k", "Budget: 15000", "budget ~8k", "budget 8k"
 */
function parseBudget(text) {
    if (!text) return null

    // Match budget followed by optional ~, $, and a number with optional k suffix
    // Patterns ordered from most specific to least specific
    const patterns = [
        /budget[:\s]+~?\s*\$?(\d+)[kK]/i,      // "budget: 10k", "budget ~8k", "budget $10k"
        /budget[:\s]+~?\s*\$?([\d,]+)/i,       // "budget: 15000", "budget $15,000"
        /budget\s+~?\s*\$?(\d+)[kK]/i,         // "budget 8k" (no colon)
        /budget\s+~?\s*\$?([\d,]+)(?:\s|,|$)/i, // "budget 15000," (no colon, followed by space/comma/end)
    ]

    for (const pattern of patterns) {
        const match = text.match(pattern)
        if (match) {
            let value = match[1].replace(/,/g, '')
            let budget = parseInt(value)

            // Check if the matched text had a "k" suffix
            const fullMatch = match[0]
            if (/\d+[kK]/i.test(fullMatch)) {
                budget = budget * 1000
            }

            if (budget > 0 && budget <= 100000) {
                return budget
            }
        }
    }

    return null
}

/**
 * Parse Height from text
 * Handles: "5'8", "5'8\"", "5`8", "175cm", "175 cm"
 */
function parseHeight(text) {
    if (!text) return null

    // Feet and inches format
    const ftInMatch = text.match(/(\d)[''`](\d{1,2})/i)
    if (ftInMatch) {
        const feet = parseInt(ftInMatch[1])
        const inches = parseInt(ftInMatch[2])
        if (feet >= 4 && feet <= 7 && inches >= 0 && inches <= 11) {
            return Math.round(feet * 30.48 + inches * 2.54)
        }
    }

    // CM format
    const cmMatch = text.match(/(\d{3})\s*cm/i)
    if (cmMatch) {
        const cm = parseInt(cmMatch[1])
        if (cm >= 140 && cm <= 220) {
            return cm
        }
    }

    return null
}

/**
 * Parse all structured data from eval notes
 * Returns object with extracted values (null for fields not found)
 */
export function parseEvalNotes(evalText, notesText = '') {
    const combined = `${evalText || ''}\n${notesText || ''}`

    const extracted = {
        sat_score: parseSAT(combined),
        toefl_score: parseTOEFL(combined),
        gpa_overall: parseGPA(combined),
        intended_major: parseMajor(combined),
        budget_min: parseBudget(combined),
        height_cm: parseHeight(combined),
    }

    // Filter out null values
    const result = {}
    let foundCount = 0

    for (const [key, value] of Object.entries(extracted)) {
        if (value !== null) {
            result[key] = value
            foundCount++
        }
    }

    return {
        extracted: result,
        foundCount,
        source: combined.slice(0, 500) // Preview of source text
    }
}

/**
 * Get human-readable summary of what was extracted
 */
export function getExtractionSummary(result) {
    const { extracted, foundCount } = result

    if (foundCount === 0) {
        return 'No structured data found in eval notes'
    }

    const items = []
    if (extracted.sat_score) items.push(`SAT: ${extracted.sat_score}`)
    if (extracted.toefl_score) items.push(`TOEFL: ${extracted.toefl_score}`)
    if (extracted.gpa_overall) items.push(`GPA: ${extracted.gpa_overall}`)
    if (extracted.intended_major) items.push(`Major: ${extracted.intended_major}`)
    if (extracted.budget_min) items.push(`Budget: $${extracted.budget_min.toLocaleString()}`)
    if (extracted.height_cm) items.push(`Height: ${extracted.height_cm}cm`)

    return `Found ${foundCount} field${foundCount > 1 ? 's' : ''}: ${items.join(', ')}`
}

/**
 * Check if athlete already has the extracted values
 * Returns fields that would be updated (not already set)
 */
export function getUpdatableFields(athlete, extracted) {
    const updates = {}

    for (const [key, value] of Object.entries(extracted)) {
        const currentValue = athlete[key]

        // Only update if current value is empty/null
        if (currentValue === null || currentValue === undefined || currentValue === '') {
            updates[key] = value
        }
    }

    return updates
}

/**
 * Field labels for display
 */
export const FIELD_LABELS = {
    sat_score: 'SAT Score',
    toefl_score: 'TOEFL Score',
    gpa_overall: 'GPA',
    intended_major: 'Intended Major',
    budget_min: 'Budget',
    height_cm: 'Height',
}

/**
 * Bulk parse all athletes with eval notes
 * Returns list of athletes with extractable data
 */
export function bulkParseAthletes(athletes) {
    const results = []

    for (const athlete of athletes) {
        // Skip if no eval_notes
        if (!athlete.eval_notes && !athlete.notes) continue

        const parseResult = parseEvalNotes(athlete.eval_notes, athlete.notes)

        // Skip if nothing found
        if (parseResult.foundCount === 0) continue

        // Get only fields that would update (not already set)
        const updatable = getUpdatableFields(athlete, parseResult.extracted)

        // Skip if all fields already have values
        if (Object.keys(updatable).length === 0) continue

        results.push({
            id: athlete.id,
            athlete_id: athlete.athlete_id,
            name: `${athlete.first_name} ${athlete.last_name}`,
            extracted: parseResult.extracted,
            updatable,
            updatableCount: Object.keys(updatable).length,
            sourcePreview: parseResult.source.slice(0, 100)
        })
    }

    return results
}

/**
 * Get summary stats for bulk parse results
 */
export function getBulkParseSummary(results) {
    const totalAthletes = results.length
    const fieldCounts = {
        sat_score: 0,
        toefl_score: 0,
        gpa_overall: 0,
        intended_major: 0,
        budget_min: 0,
        height_cm: 0,
    }

    for (const r of results) {
        for (const field of Object.keys(r.updatable)) {
            if (field in fieldCounts) {
                fieldCounts[field]++
            }
        }
    }

    return {
        totalAthletes,
        fieldCounts,
        totalFields: Object.values(fieldCounts).reduce((a, b) => a + b, 0)
    }
}
