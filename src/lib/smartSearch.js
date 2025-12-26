/**
 * Smart Search - AI-powered natural language query parsing
 *
 * Converts natural language queries like "D1 soccer players from Germany"
 * into structured filters for the DataGrid.
 */
import { callGemini, hasApiKey } from './geminiClient'
import { AI_PROMPTS } from './promptTemplates'

// Keywords that indicate a smart query (not just a name search)
const SMART_KEYWORDS = [
    // Division/level
    'd1', 'd2', 'd3', 'division', 'naia', 'njcaa', 'ncaa',
    // Status
    'ready', 'promote', 'placed', 'building', 'conversation',
    // Location
    'from', 'german', 'american', 'spanish', 'french', 'brazilian',
    // Sports
    'soccer', 'basketball', 'baseball', 'tennis', 'golf', 'volleyball',
    // Academic
    'gpa', 'sat', 'toefl', 'academic', 'eligib',
    // Class year
    'class of', '2024', '2025', '2026', '2027',
    // Comparisons
    'above', 'below', 'over', 'under', 'greater', 'less', 'minimum', 'at least',
    // Attributes
    'athletic', 'score', 'video', 'highlight', 'photo',
    // Gender
    'male', 'female', 'men', 'women'
]

/**
 * Detect if a query is a smart query or just a name search
 */
export function isSmartQuery(query) {
    if (!query || typeof query !== 'string') return false

    const lower = query.toLowerCase().trim()
    const words = lower.split(/\s+/)

    // Single word is likely a name search
    if (words.length < 2) return false

    // Check if any smart keywords are present
    return SMART_KEYWORDS.some(kw => lower.includes(kw))
}

/**
 * Parse a natural language query into structured filters using AI
 */
export async function parseSmartQuery(query) {
    // Check if it's a smart query first
    if (!isSmartQuery(query)) {
        return { isSmartQuery: false, filters: {}, chips: [] }
    }

    // Check if API key is available
    if (!hasApiKey()) {
        return { isSmartQuery: false, filters: {}, chips: [] }
    }

    try {
        const result = await callGemini(
            AI_PROMPTS.smartSearch.prompt,
            `Query: "${query}"`,
            {
                temperature: AI_PROMPTS.smartSearch.temperature,
                maxTokens: AI_PROMPTS.smartSearch.maxTokens
            }
        )

        // Parse JSON from response
        const jsonMatch = result.match(/\{[\s\S]*\}/)
        if (!jsonMatch) {
            return { isSmartQuery: true, filters: {}, chips: [] }
        }

        const filters = JSON.parse(jsonMatch[0])
        const chips = filtersToChips(filters)

        return { isSmartQuery: true, filters, chips }
    } catch (err) {
        console.error('Smart search parse failed:', err)
        return { isSmartQuery: false, filters: {}, chips: [] }
    }
}

/**
 * Convert filter object to display chips
 */
const FILTER_LABELS = {
    pred_ncaa_d1: 'D1',
    pred_ncaa_d2: 'D2',
    pred_ncaa_d3: 'D3',
    pred_naia: 'NAIA',
    pred_njcaa: 'NJCAA',
    process_status: 'Status',
    sport: 'Sport',
    position: 'Position',
    citizenship: 'Citizenship',
    residence_country: 'Residence',
    state: 'State',
    city: 'City',
    grad_year: 'Class',
    gpa_min: 'GPA >=',
    gpa_max: 'GPA <=',
    sat_min: 'SAT >=',
    sat_max: 'SAT <=',
    toefl_min: 'TOEFL >=',
    toefl_max: 'TOEFL <=',
    athletic_score_min: 'Athletic >=',
    has_highlight_video: 'Video',
    gender: 'Gender'
}

export function filtersToChips(filters) {
    if (!filters || typeof filters !== 'object') return []

    return Object.entries(filters)
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([key, value]) => {
            const label = FILTER_LABELS[key] || key.replace(/_/g, ' ')
            let displayValue = value

            // Format boolean values
            if (value === true) displayValue = 'Yes'
            if (value === false) displayValue = 'No'

            // Format division predictions (D1/D2/D3/NAIA/NJCAA) to not show "Yes"
            if ((key.startsWith('pred_ncaa_d') || key === 'pred_naia' || key === 'pred_njcaa') && value === true) {
                return { key, label, value: '', display: label }
            }

            return {
                key,
                label,
                value: displayValue,
                display: `${label}: ${displayValue}`
            }
        })
}

/**
 * Remove a filter by key and return new filters + chips
 */
export function removeFilter(filters, keyToRemove) {
    const newFilters = { ...filters }
    delete newFilters[keyToRemove]
    return {
        filters: newFilters,
        chips: filtersToChips(newFilters)
    }
}
