/**
 * German League Classifier
 *
 * Classifies German football leagues by category (Youth/Adult) and tier (1-8).
 * Pure function - no side effects, deterministic output.
 */

/**
 * Age group patterns for youth detection
 * Maps regex patterns to age group labels
 */
const AGE_PATTERNS = [
    { pattern: /\bU\s*19\b|A[- ]?Junioren|A[- ]?Jugend/i, ageGroup: 'U19' },
    { pattern: /\bU\s*18\b/i, ageGroup: 'U18' },
    { pattern: /\bU\s*17\b|B[- ]?Junioren|B[- ]?Jugend/i, ageGroup: 'U17' },
    { pattern: /\bU\s*16\b|C[- ]?Junioren|C[- ]?Jugend/i, ageGroup: 'U16' },
    { pattern: /\bU\s*15\b|D[- ]?Junioren|D[- ]?Jugend/i, ageGroup: 'U15' },
]

/**
 * Adult league tier mappings
 * Order matters - check most specific patterns first
 */
const ADULT_TIERS = [
    // Tier 1 - Bundesliga
    { pattern: /\b1\.\s*Bundesliga\b|^Bundesliga$/i, tier: 1 },

    // Tier 2 - 2. Bundesliga
    { pattern: /\b2\.\s*Bundesliga\b/i, tier: 2 },

    // Tier 3 - 3. Liga
    { pattern: /\b3\.\s*Liga\b|Dritte\s*Liga/i, tier: 3 },

    // Tier 4 - Regionalliga (all regions)
    { pattern: /Regionalliga/i, tier: 4 },

    // Tier 5 - Oberliga, state upper leagues
    { pattern: /Oberliga|Bayernliga|Hessenliga|Verbandsliga(?!\s*(?:Junioren|U))/i, tier: 5 },

    // Tier 6 - Landesliga
    { pattern: /Landesliga|Verbandsliga|Mittelrheinliga/i, tier: 6 },

    // Tier 7 - Bezirksliga
    { pattern: /Bezirksliga|Bezirksoberliga/i, tier: 7 },

    // Tier 8+ - Kreisliga and below
    { pattern: /Kreisliga|Kreisklasse|Kreisoberliga|Stadtliga/i, tier: 8 },
]

/**
 * Youth league tier mappings
 * Youth pyramid is typically 4 tiers deep
 */
const YOUTH_TIERS = [
    // Tier 1 - Bundesliga, DFB-Nachwuchsliga
    { pattern: /Bundesliga|DFB[- ]?Nachwuchsliga|DFB[- ]?Junioren/i, tier: 1 },

    // Tier 2 - Regionalliga
    { pattern: /Regionalliga/i, tier: 2 },

    // Tier 3 - Verbandsliga, Landesliga
    { pattern: /Verbandsliga|Landesliga|Oberliga/i, tier: 3 },

    // Tier 4 - Bezirksliga and below
    { pattern: /Bezirksliga|Kreisliga|Bezirksoberliga/i, tier: 4 },
]

/**
 * Tier labels for display
 */
const TIER_LABELS = {
    1: '1st Division',
    2: '2nd Division',
    3: '3rd Division',
    4: '4th Division',
    5: '5th Division',
    6: '6th Division',
    7: '7th Division',
    8: '8th Division',
}

/**
 * Normalize German characters for matching
 * @param {string} text - Input text
 * @returns {string} - Normalized text
 */
function normalizeGerman(text) {
    if (!text) return ''
    return text
        .replace(/ä/gi, 'a')
        .replace(/ö/gi, 'o')
        .replace(/ü/gi, 'u')
        .replace(/ß/gi, 'ss')
}

/**
 * Detect age group from level category string
 * @param {string} levelCategory - Raw level category from scraping
 * @returns {{ isYouth: boolean, ageGroup: string }}
 */
function detectAgeGroup(levelCategory) {
    const normalized = normalizeGerman(levelCategory)

    for (const { pattern, ageGroup } of AGE_PATTERNS) {
        if (pattern.test(levelCategory) || pattern.test(normalized)) {
            return { isYouth: true, ageGroup }
        }
    }

    return { isYouth: false, ageGroup: 'Adult' }
}

/**
 * Detect tier from level category string
 * @param {string} levelCategory - Raw level category
 * @param {boolean} isYouth - Whether this is a youth league
 * @returns {number|null} - Tier number (1-8) or null if unknown
 */
function detectTier(levelCategory, isYouth) {
    const normalized = normalizeGerman(levelCategory)
    const tiers = isYouth ? YOUTH_TIERS : ADULT_TIERS

    for (const { pattern, tier } of tiers) {
        if (pattern.test(levelCategory) || pattern.test(normalized)) {
            return tier
        }
    }

    return null
}

/**
 * Classify a German football league
 *
 * @param {string} levelCategory - Raw level category string from scraping
 *                                 Examples: "U19 Bundesliga", "Regionalliga Nord", "Oberliga"
 * @returns {{
 *   category: 'Youth' | 'Adult',
 *   ageGroup: 'U15' | 'U16' | 'U17' | 'U18' | 'U19' | 'Adult',
 *   tier: number | null,
 *   tierLabel: string | null,
 *   raw: string
 * }}
 */
export function classifyGermanLeague(levelCategory) {
    if (!levelCategory || typeof levelCategory !== 'string') {
        return {
            category: 'Adult',
            ageGroup: 'Adult',
            tier: null,
            tierLabel: null,
            raw: levelCategory || ''
        }
    }

    const { isYouth, ageGroup } = detectAgeGroup(levelCategory)
    const tier = detectTier(levelCategory, isYouth)

    return {
        category: isYouth ? 'Youth' : 'Adult',
        ageGroup,
        tier,
        tierLabel: tier ? TIER_LABELS[tier] : null,
        raw: levelCategory
    }
}

/**
 * Get short display label for tier
 * @param {number|null} tier
 * @returns {string}
 */
export function getTierShortLabel(tier) {
    if (!tier) return '—'
    return `T${tier}`
}

/**
 * Get CSS class for tier badge
 * @param {number|null} tier
 * @returns {string}
 */
export function getTierClass(tier) {
    if (!tier) return 'tier-unknown'
    if (tier === 1) return 'tier-1'
    if (tier === 2) return 'tier-2'
    if (tier === 3) return 'tier-3'
    return 'tier-lower'
}

/**
 * Get CSS class for category badge
 * @param {string} category - 'Youth' or 'Adult'
 * @returns {string}
 */
export function getCategoryClass(category) {
    return category === 'Youth' ? 'category-youth' : 'category-adult'
}
