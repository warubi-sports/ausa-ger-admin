/**
 * Stats Scraping Service
 * Uses Firecrawl API with LLM extraction for reliable data parsing
 */

const FIRECRAWL_API_KEY = import.meta.env.VITE_FIRECRAWL_API_KEY;
const FIRECRAWL_API_URL = 'https://api.firecrawl.dev/v1/scrape';

/**
 * Detect the source type from a URL
 */
export function detectSource(url) {
    if (!url) return 'other';
    const lowerUrl = url.toLowerCase();

    if (lowerUrl.includes('fupa.net')) return 'fupa';
    if (lowerUrl.includes('transfermarkt')) return 'transfermarkt';

    // US college athletics sites (Sidearm Sports platform)
    if (lowerUrl.match(/go\w+\.com|athletics\.com|sidearmsports|scarletknights|lipscombsports/i)) {
        return 'college';
    }

    return 'other';
}

/**
 * Check if Firecrawl API key is configured
 */
export function hasFirecrawlKey() {
    return !!FIRECRAWL_API_KEY;
}

/**
 * Core Firecrawl scraping helper - handles API call, error handling, response parsing
 * @param {string} url - URL to scrape
 * @param {string} prompt - LLM extraction prompt
 * @param {object} schema - JSON schema for structured extraction
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
async function scrapeWithFirecrawl(url, prompt, schema) {
    if (!FIRECRAWL_API_KEY) {
        return {
            success: false,
            error: 'Firecrawl API key not configured. Add VITE_FIRECRAWL_API_KEY to .env file.'
        };
    }

    try {
        const response = await fetch(FIRECRAWL_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${FIRECRAWL_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                url,
                formats: ['extract'],
                extract: { prompt, schema },
                timeout: 30000
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Firecrawl API error: ${response.status} - ${errorText}`);
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error || 'Scraping failed');
        }

        return { success: true, data: result.data?.extract };
    } catch (error) {
        console.error('Firecrawl scrape error:', error);
        return { success: false, error: error.message || 'Unknown error occurred' };
    }
}

// Schema for home country stats extraction
const HOME_STATS_SCHEMA = {
    type: 'object',
    properties: {
        playerName: { type: 'string' },
        position: { type: 'string' },
        birthDate: { type: 'string' },
        seasons: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    seasonYear: { type: 'string' },
                    clubName: { type: 'string' },
                    levelCategory: { type: 'string' },
                    tierDivision: { type: 'string' },
                    gamesTotal: { type: 'integer' },
                    gamesPlayed: { type: 'integer' },
                    minutesPlayed: { type: 'integer' },
                    goals: { type: 'integer' },
                    assists: { type: 'integer' },
                    saves: { type: 'integer' },
                    cleanSheets: { type: 'integer' }
                }
            }
        }
    }
};

const HOME_STATS_PROMPT = `Extract the player's career statistics from this page.
For each season in their career, extract:
- Season/year
- Club/team name
- League level or category (e.g., "U19 Bundesliga", "Regionalliga")
- Tier/division number
- Total games in roster
- Games actually played (appearances)
- Minutes played
- Goals scored
- Assists

Also extract:
- Player name
- Position
- Birth date if shown

Return the most recent 4 seasons, ordered from newest to oldest.
If goalkeeper, also note saves and clean sheets if available.`;

/**
 * Scrape home country stats (e.g., from FuPa)
 * Returns structured season data for 4 seasons
 */
export async function scrapeHomeStats(url) {
    const result = await scrapeWithFirecrawl(url, HOME_STATS_PROMPT, HOME_STATS_SCHEMA);

    if (!result.success) return result;

    const extractedData = result.data;
    if (!extractedData?.seasons?.length) {
        return {
            success: false,
            error: 'No season stats found on this page. Make sure the URL points to a player profile with career statistics.'
        };
    }

    return {
        success: true,
        data: {
            source: 'fupa',
            url,
            playerName: extractedData.playerName,
            position: extractedData.position,
            birthDate: extractedData.birthDate,
            seasons: extractedData.seasons.slice(0, 4),
            scrapedAt: new Date().toISOString()
        }
    };
}

// Schema for college stats extraction
const COLLEGE_STATS_SCHEMA = {
    type: 'object',
    properties: {
        playerName: { type: 'string' },
        jerseyNumber: { type: 'integer' },
        position: { type: 'string' },
        height: { type: 'string' },
        weight: { type: 'string' },
        classYear: { type: 'string' },
        hometown: { type: 'string' },
        highSchool: { type: 'string' },
        university: { type: 'string' },
        conference: { type: 'string' },
        division: { type: 'string' },
        seasons: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    year: { type: 'string' },
                    gamesPlayed: { type: 'integer' },
                    gamesStarted: { type: 'integer' },
                    goals: { type: 'integer' },
                    assists: { type: 'integer' },
                    points: { type: 'integer' },
                    shots: { type: 'integer' },
                    minutesPlayed: { type: 'integer' },
                    saves: { type: 'integer' },
                    goalsAgainst: { type: 'integer' },
                    cleanSheets: { type: 'integer' },
                    savePercentage: { type: 'number' }
                }
            }
        }
    }
};

const COLLEGE_STATS_PROMPT = `Extract the college athlete's profile and career statistics.

Extract:
- Player name
- Jersey number
- Position
- Height and weight
- Class year (Freshman/Sophomore/Junior/Senior/Graduate)
- Hometown and high school
- University name
- Conference
- Division (D1, D2, D3, NAIA, NJCAA)

For each season/year in college, extract:
- Year (Freshman, Sophomore, etc.)
- Games played (GP)
- Games started (GS)
- Goals
- Assists
- Points
- Shots
- Minutes played

For goalkeepers also extract:
- Saves
- Goals against
- Clean sheets/shutouts
- Save percentage

Return all available seasons from freshman through senior/5th year.`;

/**
 * Scrape college stats (e.g., from Sidearm Sports sites)
 * Returns structured data for up to 5 college years
 */
export async function scrapeCollegeStats(url) {
    const result = await scrapeWithFirecrawl(url, COLLEGE_STATS_PROMPT, COLLEGE_STATS_SCHEMA);

    if (!result.success) return result;

    const extractedData = result.data;
    if (!extractedData) {
        return {
            success: false,
            error: 'Could not extract player data from this page.'
        };
    }

    return {
        success: true,
        data: {
            source: 'college',
            url,
            playerName: extractedData.playerName,
            jerseyNumber: extractedData.jerseyNumber,
            position: extractedData.position,
            height: extractedData.height,
            weight: extractedData.weight,
            classYear: extractedData.classYear,
            hometown: extractedData.hometown,
            highSchool: extractedData.highSchool,
            university: extractedData.university,
            conference: extractedData.conference,
            division: extractedData.division,
            seasons: (extractedData.seasons || []).slice(0, 5),
            scrapedAt: new Date().toISOString()
        }
    };
}

/**
 * Main scrape function - auto-detects source and calls appropriate scraper
 */
export async function scrapePlayerUrl(url) {
    const source = detectSource(url);

    if (source === 'fupa' || source === 'transfermarkt') {
        return scrapeHomeStats(url);
    } else if (source === 'college') {
        return scrapeCollegeStats(url);
    } else {
        // Try home stats as fallback
        return scrapeHomeStats(url);
    }
}

/**
 * Generate summary text from seasons data
 */
export function generateStatsSummary(seasons, type = 'home') {
    if (!seasons || seasons.length === 0) return '';

    const totalGames = seasons.reduce((sum, s) => sum + (s.gamesPlayed || s.gamesTotal || 0), 0);
    const totalGoals = seasons.reduce((sum, s) => sum + (s.goals || 0), 0);
    const totalAssists = seasons.reduce((sum, s) => sum + (s.assists || 0), 0);

    if (type === 'college') {
        const totalStarts = seasons.reduce((sum, s) => sum + (s.gamesStarted || 0), 0);
        return `${seasons.length} seasons: ${totalGames} GP, ${totalStarts} GS, ${totalGoals} G, ${totalAssists} A`;
    }

    return `${seasons.length} seasons: ${totalGames} games, ${totalGoals} goals, ${totalAssists} assists`;
}
