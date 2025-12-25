/**
 * Stats Scraper
 *
 * High-level scraping functions for home country and college stats.
 * Auto-detects source type and routes to appropriate scraper.
 */
import { detectSource, scrapeViaEdgeFunction } from './scrapeClient'

/**
 * Scrape home country stats (e.g., from FuPa, Transfermarkt)
 * Returns structured season data for up to 4 seasons
 * @param {string} url - Player profile URL
 */
export async function scrapeHomeStats(url) {
    return scrapeViaEdgeFunction(url, 'home')
}

/**
 * Scrape college stats (e.g., from Sidearm Sports sites)
 * Returns structured data for up to 5 college years
 * @param {string} url - Player profile URL
 */
export async function scrapeCollegeStats(url) {
    return scrapeViaEdgeFunction(url, 'college')
}

/**
 * Main scrape function - auto-detects source and calls appropriate scraper
 * @param {string} url - Player profile URL
 */
export async function scrapePlayerUrl(url) {
    const source = detectSource(url)

    if (source === 'fupa' || source === 'transfermarkt') {
        return scrapeHomeStats(url)
    } else if (source === 'college') {
        return scrapeCollegeStats(url)
    } else {
        // Try home stats as fallback
        return scrapeHomeStats(url)
    }
}
