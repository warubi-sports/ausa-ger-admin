/**
 * College Stats Scraper (Playwright)
 *
 * Scrapes player stats from US college athletics sites.
 * Supports SIDEARM Sports (D1/D2) and PrestoSports (NJCAA/NAIA) platforms.
 *
 * Features:
 * - Two modes: single URL per athlete OR multiple URLs (transfer support)
 * - Detects platform (SIDEARM vs PrestoSports)
 * - Parses career stats (all seasons from all schools)
 * - Saves to college_season_stats table with school_name per season
 * - Rate limiting (3s between requests)
 *
 * Usage:
 *   # Default: Read from athletes.college_statistics_url (one URL per athlete)
 *   node college-stats-scraper.js [--limit=10] [--headed] [--debug] [--dry-run]
 *
 *   # Transfer support: Read from athlete_college_urls table (multiple URLs per athlete)
 *   node college-stats-scraper.js --from-urls-table [--limit=10] [--force]
 *
 * Flags:
 *   --from-urls-table  Use athlete_college_urls table (supports transfers)
 *   --limit=N          Process only N URLs
 *   --force            Re-scrape even if recently scraped
 *   --headed           Show browser window
 *   --debug            Verbose logging
 *   --dry-run          Don't save to database
 *
 * Environment:
 *   SUPABASE_SERVICE_KEY - Service role key (for writes)
 */

import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const CONFIG = {
  limit: parseInt(process.argv.find(arg => arg.startsWith('--limit='))?.split('=')[1]) || 0,
  delayMs: 3000, // Rate limiting delay between pages
  headless: !process.argv.includes('--headed'),
  debug: process.argv.includes('--debug'),
  dryRun: process.argv.includes('--dry-run'),
  skipScraped: !process.argv.includes('--force'), // Skip already scraped
  fromUrlsTable: process.argv.includes('--from-urls-table'), // Use athlete_college_urls table
  pendingOnly: process.argv.includes('--pending-only'), // Only process pending URLs
};

// Supabase config
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing SUPABASE_SERVICE_KEY environment variable');
  console.log('\nSet it with:');
  console.log('  export SUPABASE_SERVICE_KEY="your-service-role-key"');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

/**
 * Detect platform from URL
 */
function detectPlatform(url) {
  if (!url) return 'unknown';

  // PrestoSports patterns (includes /bios/ and /players/ URL variants)
  if (url.includes('prestosports.com') ||
      url.includes('/bios/') ||
      url.match(/\/sports\/\w+\/\d{4}-\d{2}\//)) {
    return 'prestosports';
  }

  // PrestoSports /players/ variant (not /roster/ which is SIDEARM)
  if (url.match(/\/sports\/\w+\/.*\/players\//)) {
    return 'prestosports';
  }

  // SIDEARM patterns (most college athletics sites)
  if (url.includes('/roster/') && url.match(/\/\d+$/)) {
    return 'sidearm';
  }

  return 'sidearm'; // Default to SIDEARM as it's more common
}

/**
 * Parse season year from text
 * "2021" -> 2021, "2025-26" -> 2026, "Fall 2024" -> 2024
 */
function parseSeasonYear(text) {
  if (!text) return null;

  // Handle "2025-26" format
  const dashMatch = text.match(/(\d{4})-(\d{2})/);
  if (dashMatch) {
    return parseInt(dashMatch[1].slice(0, 2) + dashMatch[2]);
  }

  // Handle plain year "2021", "2022"
  const yearMatch = text.match(/^(20\d{2})$/);
  if (yearMatch) {
    return parseInt(yearMatch[1]);
  }

  // Handle "Fall 2024" or "Spring 2025"
  const seasonMatch = text.match(/(20\d{2})/);
  if (seasonMatch) {
    return parseInt(seasonMatch[1]);
  }

  return null;
}

/**
 * Extract stats from a SIDEARM stats table
 * Returns both individual seasons and career totals (if present)
 * @param {Page} page - Playwright page
 * @returns {Object} { seasons: [], careerTotals: null, hasData: boolean }
 */
async function extractSidearmTable(page) {
  return await page.evaluate(() => {
    const result = { seasons: [], careerTotals: null, hasData: false };
    const tables = document.querySelectorAll('table');

    for (const table of tables) {
      const caption = table.querySelector('caption')?.textContent?.trim() || '';
      // Look for scoring/career tables, or game-by-game with totals
      if (!caption.toLowerCase().includes('scoring') &&
          !caption.toLowerCase().includes('career') &&
          !caption.toLowerCase().includes('game')) {
        continue;
      }

      // Get headers
      const headerRow = table.querySelector('thead tr, tr:first-child');
      const headers = [];
      if (headerRow) {
        headerRow.querySelectorAll('th, td').forEach(cell => {
          headers.push(cell.textContent?.trim()?.toUpperCase() || '');
        });
      }

      // Map header indices
      const colMap = {};
      headers.forEach((h, i) => {
        if (h === 'SEASON' || h === 'YEAR') colMap.season = i;
        if (h === 'GP') colMap.gp = i;
        if (h === 'GS') colMap.gs = i;
        if (h === 'G') colMap.g = i;
        if (h === 'A') colMap.a = i;
        if (h === 'PTS') colMap.pts = i;
        if (h === 'SH') colMap.sh = i;
        if (h === 'SOG') colMap.sog = i;
        if (h === 'GW') colMap.gw = i;
        if (h === 'MIN') colMap.min = i;
        if (h === 'PK-ATT') colMap.pk = i;
        if (h === 'YC') colMap.yc = i;
        if (h === 'RC') colMap.rc = i;
        // Goalkeeper stats
        if (h === 'SV') colMap.sv = i;
        if (h === 'GA') colMap.ga = i;
        if (h === 'GAA') colMap.gaa = i;
        if (h === 'SO') colMap.so = i;
        if (h === 'SV%' || h === 'SVPCT') colMap.svpct = i;
      });

      if (colMap.gp === undefined) continue; // Need at least GP column

      // Get data rows - IMPORTANT: include tfoot for Totals row (SIDEARM puts totals in tfoot)
      const rows = table.querySelectorAll('tbody tr, tfoot tr, tr:not(:first-child)');
      rows.forEach(tr => {
        const cells = Array.from(tr.querySelectorAll('td, th')).map(c => c.textContent?.trim() || '');
        const firstCell = cells[0]?.toLowerCase() || '';

        // Skip completely empty rows
        if (!cells[0]) return;

        const gp = parseInt(cells[colMap.gp]) || 0;
        if (gp === 0) return; // No games played, skip

        const rowData = {
          seasonText: cells[colMap.season !== undefined ? colMap.season : 0],
          gamesPlayed: gp,
          gamesStarted: colMap.gs !== undefined ? parseInt(cells[colMap.gs]) || 0 : 0,
          goals: colMap.g !== undefined ? parseInt(cells[colMap.g]) || 0 : 0,
          assists: colMap.a !== undefined ? parseInt(cells[colMap.a]) || 0 : 0,
          points: colMap.pts !== undefined ? parseInt(cells[colMap.pts]) || 0 : 0,
          shots: colMap.sh !== undefined ? parseInt(cells[colMap.sh]) || 0 : 0,
          shotsOnGoal: colMap.sog !== undefined ? parseInt(cells[colMap.sog]) || 0 : 0,
          gameWinningGoals: colMap.gw !== undefined ? parseInt(cells[colMap.gw]) || 0 : 0,
          minutes: colMap.min !== undefined ? parseInt(cells[colMap.min]) || 0 : 0,
          yellowCards: colMap.yc !== undefined ? parseInt(cells[colMap.yc]) || 0 : 0,
          redCards: colMap.rc !== undefined ? parseInt(cells[colMap.rc]) || 0 : 0,
          // Goalkeeper
          saves: colMap.sv !== undefined ? parseInt(cells[colMap.sv]) || 0 : null,
          goalsAgainst: colMap.ga !== undefined ? parseInt(cells[colMap.ga]) || 0 : null,
          goalsAgainstAvg: colMap.gaa !== undefined ? parseFloat(cells[colMap.gaa]) || null : null,
          shutouts: colMap.so !== undefined ? parseInt(cells[colMap.so]) || 0 : null,
        };

        // Check if this is a totals/career row
        if (firstCell === 'total' || firstCell === 'totals' || firstCell === 'career') {
          rowData.seasonText = 'Career';
          result.careerTotals = rowData;
        } else {
          result.seasons.push(rowData);
        }

        result.hasData = true;
      });

      if (result.hasData) break; // Found stats, stop looking
    }

    return result;
  });
}

/**
 * Get available years from SIDEARM Season/Stats tab dropdown
 * Handles multiple SIDEARM variants:
 * - Hawaii Pacific style: a[aria-label="Load YYYY Season Stats"]
 * - UMass Lowell style: simple year links (2018, 2019) in stats section
 * @param {Page} page - Playwright page
 * @returns {string[]} Array of year labels like ["2024", "2025"]
 */
async function getSidearmAvailableYears(page) {
  return await page.evaluate(() => {
    const years = new Set();

    // Pattern 1: Hawaii Pacific style - aria-label based
    const ariaLinks = document.querySelectorAll('a[aria-label*="Season Stats"]');
    ariaLinks.forEach(link => {
      const match = link.getAttribute('aria-label')?.match(/Load (\d{4}) Season Stats/);
      if (match) years.add(match[1]);
    });

    // Pattern 2: UMass Lowell style - simple year links in stats section
    // Look for links that are just years (2018, 2019, etc.) within player stats area
    const statsSection = document.querySelector('.sidearm-roster-player-stats, [class*="player-stats"]');
    if (statsSection) {
      statsSection.querySelectorAll('a').forEach(link => {
        const text = link.textContent?.trim();
        if (text && /^20\d{2}$/.test(text)) {
          years.add(text);
        }
      });
    }

    // Pattern 3: Fallback - look for any year-like links in the page
    if (years.size === 0) {
      document.querySelectorAll('a, button').forEach(el => {
        const text = el.textContent?.trim();
        // Match years from 2015-2030
        if (text && /^20(1[5-9]|2[0-9]|30)$/.test(text)) {
          // Verify it's in a tab-like context
          const parent = el.closest('[role="tablist"], .tabs, [class*="dropdown"], [class*="stats"]');
          if (parent) {
            years.add(text);
          }
        }
      });
    }

    return Array.from(years).sort();
  });
}

/**
 * Click a year in the SIDEARM Season tab dropdown using JavaScript
 * CRITICAL: Direct clicks fail due to overlay interception, must use evaluate()
 * Handles multiple SIDEARM variants:
 * - Hawaii Pacific style: a[aria-label="Load YYYY Season Stats"]
 * - UMass Lowell style: simple year links (2018, 2019)
 * @param {Page} page - Playwright page
 * @param {string} year - Year to select (e.g., "2024")
 */
async function selectSidearmYear(page, year) {
  const clicked = await page.evaluate((yr) => {
    // PRIORITY 1: UMass Lowell style - simple year links in stats section
    // These are the visible year tabs that actually switch the table
    const statsSection = document.querySelector('.sidearm-roster-player-stats, [class*="player-stats"]');
    if (statsSection) {
      const links = statsSection.querySelectorAll('a');
      for (const l of links) {
        if (l.textContent?.trim() === yr) {
          l.click();
          return 'stats-section';
        }
      }
    }

    // PRIORITY 2: Hawaii Pacific style - aria-label based dropdown
    // Note: Only use if no stats section year links exist
    let link = document.querySelector(`a[aria-label="Load ${yr} Season Stats"]`);
    if (link) {
      link.click();
      return 'aria-label';
    }

    // PRIORITY 3: Fallback - any link with exact year text
    const allLinks = document.querySelectorAll('a, button');
    for (const l of allLinks) {
      if (l.textContent?.trim() === yr) {
        l.click();
        return 'fallback';
      }
    }

    return null;
  }, year);

  if (CONFIG.debug && clicked) console.log(`    Selected year ${year} via ${clicked}`);
  await page.waitForTimeout(1500); // Wait for table to update
}

/**
 * Click an element using JavaScript (bypasses viewport issues)
 * CRITICAL: Playwright's click() fails on elements outside viewport or behind overlays
 */
async function jsClick(page, element) {
  try {
    await page.evaluate(el => el.click(), element);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Extract stats from SIDEARM platform
 * Strategy:
 * 1. Click main Stats tab first (CRITICAL - stats not visible on Bio tab!)
 * 2. Try Career subtab (has all seasons in one table)
 * 3. If Career empty, check for direct stats on Stats tab
 * 4. Fallback to Season tab and iterate years
 * 5. Capture both individual seasons AND career totals
 */
async function extractSidearmStats(page, url) {
  const stats = [];
  let careerTotals = null;
  let extractionMethod = 'none';

  try {
    // Dismiss cookie banners/overlays AGAIN here (they sometimes appear after initial page load)
    await dismissOverlays(page);
    await page.waitForTimeout(500);

    // STEP 1: MUST click main Stats tab first (Bio tab is default, stats not visible!)
    let clickedMainTab = false;
    let isPlayerStatsVariant = false;

    // Priority 1: CSS selectors (most reliable - anchor links within the player profile section)
    const cssTabSelectors = [
      'a[href="#sidearm-roster-player-stats"]',  // UMass Lowell/Rivier style
      'button[data-toggle="tab"][data-target*="stats"]',
      'a[data-toggle="tab"][href*="stats"]',
      'a.nav-link[href*="#"][href*="stats"]',    // Only anchor links (#stats), not nav links
    ];

    for (const selector of cssTabSelectors) {
      try {
        const tab = await page.$(selector);
        if (tab && await tab.isVisible()) {
          // Use JavaScript click to avoid viewport issues
          await jsClick(page, tab);
          await page.waitForTimeout(1500);
          clickedMainTab = true;
          if (CONFIG.debug) console.log(`  Clicked main Stats tab: ${selector}`);
          break;
        }
      } catch (e) { /* selector didn't match */ }
    }

    // Priority 2: Text-based "Stats" tab locator
    // IMPORTANT: Exclude site-wide nav links (href with /sports/, /schedule, etc.)
    // Only match anchor tabs (#...) or buttons, not site navigation <a> tags
    if (!clickedMainTab) {
      try {
        // Look for Stats tabs that are anchor links (href starts with #) or buttons
        // Exclude links that navigate to other pages (contain path segments)
        const allStats = page.locator('button, a, [role="tab"]').filter({ hasText: /^Stats$/i });
        const count = await allStats.count();
        for (let i = 0; i < count; i++) {
          const el = await allStats.nth(i).elementHandle();
          if (!el) continue;
          const isVisible = await allStats.nth(i).isVisible();
          if (!isVisible) continue;
          // Check href - only use if it's an anchor (#...) or no href (button)
          const href = await el.getAttribute('href');
          if (href && !href.startsWith('#') && href.includes('/')) continue; // Skip nav links
          await jsClick(page, el);
          await page.waitForTimeout(1500);
          clickedMainTab = true;
          if (CONFIG.debug) console.log('  Clicked main Stats tab via text locator');
          break;
        }
      } catch (e) { /* locator didn't match */ }
    }

    // Priority 3: "Player Stats" tab (some SIDEARM sites use this instead)
    if (!clickedMainTab) {
      try {
        const playerStatsTab = page.locator('button, a, [role="tab"]').filter({ hasText: /^Player Stats$/i });
        if (await playerStatsTab.count() > 0 && await playerStatsTab.first().isVisible()) {
          const el = await playerStatsTab.first().elementHandle();
          await jsClick(page, el);
          await page.waitForTimeout(1500);
          clickedMainTab = true;
          isPlayerStatsVariant = true;
          if (CONFIG.debug) console.log('  Clicked "Player Stats" tab (SIDEARM variant)');
        }
      } catch (e) { /* locator didn't match */ }
    }

    if (!clickedMainTab) {
      if (CONFIG.debug) console.log('  WARNING: Could not find Stats tab - page may show Bio only');
    }

    // For "Player Stats" variant, stats table may be directly visible
    // Try extracting immediately before looking for subtabs
    if (isPlayerStatsVariant) {
      const directData = await extractSidearmTable(page);
      if (directData.hasData) {
        extractionMethod = 'player_stats_tab';
        if (CONFIG.debug) console.log(`  Player Stats tab: found ${directData.seasons.length} seasons directly`);

        for (const row of directData.seasons) {
          const seasonYear = parseSeasonYear(row.seasonText);
          if (seasonYear) {
            stats.push(formatStatRow(row, seasonYear));
          }
        }

        if (directData.careerTotals) {
          careerTotals = formatStatRow(directData.careerTotals, 'Career');
          if (CONFIG.debug) console.log(`  Career totals: ${careerTotals.games_played} GP, ${careerTotals.goals} G`);
        }

        // If we got data, we're done
        if (stats.length > 0) {
          stats.forEach(s => s._extractionMethod = extractionMethod);
          if (careerTotals) careerTotals._extractionMethod = extractionMethod;
          return { stats, careerTotals, extractionMethod };
        }
      }
    }

    // STEP 2: Try Career subtab first (use jsClick to avoid viewport issues)
    let clickedCareerTab = false;
    const careerCssSelectors = [
      'a[href="#sidearm-roster-player-career-stats"]',
      'button[data-toggle="tab"][data-target*="career"]',
      'a[data-toggle="tab"][href*="career"]',
      '[href*="career-stats"]',
    ];

    for (const selector of careerCssSelectors) {
      try {
        const tab = await page.$(selector);
        if (tab && await tab.isVisible()) {
          await jsClick(page, tab);
          await page.waitForTimeout(1000);
          clickedCareerTab = true;
          if (CONFIG.debug) console.log(`  Clicked Career tab: ${selector}`);
          break;
        }
      } catch (e) { /* selector didn't match */ }
    }

    if (!clickedCareerTab) {
      try {
        const careerTab = page.locator('button, a, [role="tab"]').filter({ hasText: /^Career$/i });
        if (await careerTab.count() > 0 && await careerTab.first().isVisible()) {
          const el = await careerTab.first().elementHandle();
          await jsClick(page, el);
          await page.waitForTimeout(1000);
          clickedCareerTab = true;
          if (CONFIG.debug) console.log('  Clicked Career tab via text locator');
        }
      } catch (e) { /* locator didn't match */ }
    }

    // STEP 3: Extract from Career tab
    if (clickedCareerTab) {
      const careerData = await extractSidearmTable(page);
      if (careerData.hasData) {
        extractionMethod = 'career_tab';
        if (CONFIG.debug) console.log(`  Career tab: found ${careerData.seasons.length} seasons`);

        // Add seasons from Career tab
        for (const row of careerData.seasons) {
          const seasonYear = parseSeasonYear(row.seasonText);
          if (seasonYear) {
            stats.push(formatStatRow(row, seasonYear));
          }
        }

        // Store career totals if found
        if (careerData.careerTotals) {
          careerTotals = formatStatRow(careerData.careerTotals, 'Career');
          if (CONFIG.debug) console.log(`  Career totals: ${careerTotals.games_played} GP, ${careerTotals.goals} G`);
        }
      }
    }

    // STEP 4: Check for stats directly on Stats tab (no subtabs)
    // Some SIDEARM sites show stats immediately after Stats tab click
    if (stats.length === 0 && clickedMainTab) {
      const directData = await extractSidearmTable(page);
      if (directData.hasData && directData.seasons.length > 0) {
        extractionMethod = 'stats_tab_direct';
        if (CONFIG.debug) console.log(`  Stats tab direct: found ${directData.seasons.length} seasons`);

        for (const row of directData.seasons) {
          const seasonYear = parseSeasonYear(row.seasonText);
          if (seasonYear) {
            stats.push(formatStatRow(row, seasonYear));
          }
        }

        if (directData.careerTotals) {
          careerTotals = formatStatRow(directData.careerTotals, 'Career');
          if (CONFIG.debug) console.log(`  Career totals: ${careerTotals.games_played} GP, ${careerTotals.goals} G`);
        }
      }
    }

    // STEP 5: Fallback - iterate years if no Career data
    // Some SIDEARM sites have years directly after clicking Stats (no Career/Season subtabs)
    if (stats.length === 0) {
      if (CONFIG.debug) console.log('  No Career data, checking for year selectors...');

      // First check if years are already available (UMass Lowell pattern)
      let availableYears = await getSidearmAvailableYears(page);
      if (CONFIG.debug && availableYears.length > 0) {
        console.log(`  Years found immediately: ${availableYears.join(', ')}`);
      }

      // If no years found, try clicking Season subtab first (Hawaii Pacific pattern)
      if (availableYears.length === 0) {
        if (CONFIG.debug) console.log('  No years visible, trying Season tab...');

        let clickedSeasonTab = false;
        try {
          const seasonTab = await page.$('a[href="#sidearm-roster-player-season-stats"]');
          if (seasonTab && await seasonTab.isVisible()) {
            await jsClick(page, seasonTab);
            await page.waitForTimeout(1000);
            clickedSeasonTab = true;
            if (CONFIG.debug) console.log('  Clicked Season tab');
          }
        } catch (e) { /* ignore */ }

        if (!clickedSeasonTab) {
          try {
            const seasonTab = page.locator('button, a, [role="tab"]').filter({ hasText: /^Season$/i });
            if (await seasonTab.count() > 0 && await seasonTab.first().isVisible()) {
              const el = await seasonTab.first().elementHandle();
              await jsClick(page, el);
              await page.waitForTimeout(1000);
              clickedSeasonTab = true;
              if (CONFIG.debug) console.log('  Clicked Season tab via text locator');
            }
          } catch (e) { /* ignore */ }
        }

        // Re-check for years after clicking Season tab
        if (clickedSeasonTab) {
          availableYears = await getSidearmAvailableYears(page);
          if (CONFIG.debug) console.log(`  Years after Season tab: ${availableYears.join(', ')}`);
        }
      }

      // If we have years, iterate through them
      if (availableYears.length > 0) {
        extractionMethod = 'year_iteration';

        for (const year of availableYears) {
          if (CONFIG.debug) console.log(`  Selecting year ${year}...`);
          await selectSidearmYear(page, year);

          // Extract the "Totals" row from game-by-game table
          const seasonData = await extractSidearmTable(page);
          if (seasonData.careerTotals) {
            // The "Totals" row is this season's totals
            const seasonStats = formatStatRow(seasonData.careerTotals, parseInt(year));
            stats.push(seasonStats);
            if (CONFIG.debug) console.log(`    ${year}: ${seasonStats.games_played} GP, ${seasonStats.goals} G, ${seasonStats.minutes_played} MIN`);
          }
        }

        // Calculate career totals by summing all seasons
        if (stats.length > 0) {
          careerTotals = calculateCareerTotals(stats);
          if (CONFIG.debug) console.log(`  Calculated career totals: ${careerTotals.games_played} GP, ${careerTotals.goals} G`);
        }
      }
    }

    // Store extraction method in stats for debugging
    stats.forEach(s => s._extractionMethod = extractionMethod);
    if (careerTotals) careerTotals._extractionMethod = extractionMethod;

  } catch (err) {
    if (CONFIG.debug) console.error('  SIDEARM extraction error:', err.message);
  }

  return { stats, careerTotals, extractionMethod };
}

/**
 * Format a raw stat row into the database schema format
 */
function formatStatRow(row, seasonYear) {
  return {
    season_year: seasonYear,
    games_played: row.gamesPlayed || 0,
    games_started: row.gamesStarted || 0,
    goals: row.goals ?? 0,
    assists: row.assists ?? 0,
    points: row.points ?? 0,
    shots: row.shots ?? 0,
    shots_on_goal: row.shotsOnGoal ?? 0,
    game_winning_goals: row.gameWinningGoals ?? 0,
    minutes_played: row.minutes ?? 0,
    yellow_cards: row.yellowCards || 0,
    red_cards: row.redCards || 0,
    saves: row.saves,
    goals_against: row.goalsAgainst,
    goals_against_avg: row.goalsAgainstAvg,
    shutouts: row.shutouts,
  };
}

/**
 * Calculate career totals by summing individual seasons
 */
function calculateCareerTotals(seasons) {
  const totals = {
    season_year: 'Career',
    games_played: 0,
    games_started: 0,
    goals: 0,
    assists: 0,
    points: 0,
    shots: 0,
    shots_on_goal: 0,
    game_winning_goals: 0,
    minutes_played: 0,
    yellow_cards: 0,
    red_cards: 0,
    saves: null,
    goals_against: null,
    goals_against_avg: null,
    shutouts: null,
  };

  let hasGkStats = false;

  for (const s of seasons) {
    totals.games_played += s.games_played || 0;
    totals.games_started += s.games_started || 0;
    totals.goals += s.goals || 0;
    totals.assists += s.assists || 0;
    totals.points += s.points || 0;
    totals.shots += s.shots || 0;
    totals.shots_on_goal += s.shots_on_goal || 0;
    totals.game_winning_goals += s.game_winning_goals || 0;
    totals.minutes_played += s.minutes_played || 0;
    totals.yellow_cards += s.yellow_cards || 0;
    totals.red_cards += s.red_cards || 0;

    // Goalkeeper stats
    if (s.saves !== null) {
      hasGkStats = true;
      totals.saves = (totals.saves || 0) + s.saves;
      totals.goals_against = (totals.goals_against || 0) + (s.goals_against || 0);
      totals.shutouts = (totals.shutouts || 0) + (s.shutouts || 0);
    }
  }

  // Recalculate GAA for career
  if (hasGkStats && totals.minutes_played > 0) {
    totals.goals_against_avg = ((totals.goals_against || 0) * 90) / totals.minutes_played;
  }

  return totals;
}

/**
 * Extract stats from PrestoSports platform
 * Returns same format as extractSidearmStats for consistency
 */
async function extractPrestoStats(page, url) {
  const stats = [];
  let careerTotals = null;

  try {
    const tableData = await page.evaluate(() => {
      const results = { seasons: [], careerTotals: null };
      const tables = document.querySelectorAll('table');

      // Score all candidate tables - pick the one with the most counting-stat columns
      const countingStatHeaders = ['g', 'a', 'pts', 'sh', 'sog', 'gw', 'min', 'sv', 'ga', 'gaa', 'so'];
      const rateHeaders = ['gpg', 'a/g', 'pts/g', 'sh/g', 'sog/g', 'sh%', 'sog%'];
      let bestTable = null;
      let bestScore = -1;
      let bestHeaders = [];

      for (const table of tables) {
        const headerRow = table.querySelector('tr:first-child, thead tr');
        const headers = [];
        if (headerRow) {
          headerRow.querySelectorAll('th, td').forEach(cell => {
            headers.push(cell.textContent?.trim()?.toLowerCase() || '');
          });
        }

        const hasSeasonCol = headers[0] === '' || headers[0] === 'season' || headers[0] === 'year';
        const hasGpCol = headers.includes('gp');
        if (!hasSeasonCol || !hasGpCol) continue;

        // Score: count how many counting-stat columns this table has
        const statCount = countingStatHeaders.filter(h => headers.includes(h)).length;
        // Penalize tables with rate columns (per-game averages, not counting stats)
        const hasRates = rateHeaders.some(h => headers.includes(h));
        const score = hasRates ? statCount - 5 : statCount;

        if (score > bestScore) {
          bestScore = score;
          bestTable = table;
          bestHeaders = headers;
        }
      }

      if (!bestTable) return results;

      const headers = bestHeaders;

      {
        // Map columns
        const colMap = { season: 0 };
        headers.forEach((h, i) => {
          if (h === 'gp') colMap.gp = i;
          if (h === 'gs') colMap.gs = i;
          if (h === 'g') colMap.g = i;
          if (h === 'a') colMap.a = i;
          if (h === 'pts') colMap.pts = i;
          if (h === 'sh') colMap.sh = i;
          if (h === 'sog') colMap.sog = i;
          if (h === 'gw') colMap.gw = i;
          if (h === 'min') colMap.min = i;
          // GK
          if (h === 'sv') colMap.sv = i;
          if (h === 'ga') colMap.ga = i;
          if (h === 'gaa') colMap.gaa = i;
          if (h === 'so') colMap.so = i;
        });

        // Get data rows
        bestTable.querySelectorAll('tr').forEach(tr => {
          const cells = Array.from(tr.querySelectorAll('td, th')).map(c => c.textContent?.trim() || '');
          const firstCell = cells[0]?.toLowerCase() || '';

          // Skip header rows, empty rows
          if (firstCell === 'event' || firstCell === 'location' ||
              firstCell === 'conference' || firstCell === '' ||
              !cells[0]?.match(/\d/)) {
            return;
          }

          const gp = colMap.gp !== undefined ? parseInt(cells[colMap.gp]) || 0 : 0;
          if (gp === 0) return;

          const rowData = {
            seasonText: cells[0],
            gamesPlayed: gp,
            gamesStarted: colMap.gs !== undefined ? parseInt(cells[colMap.gs]) || 0 : 0,
            goals: colMap.g !== undefined ? parseInt(cells[colMap.g]) || 0 : null,
            assists: colMap.a !== undefined ? parseInt(cells[colMap.a]) || 0 : null,
            points: colMap.pts !== undefined ? parseInt(cells[colMap.pts]) || 0 : null,
            shots: colMap.sh !== undefined ? parseInt(cells[colMap.sh]) || 0 : null,
            shotsOnGoal: colMap.sog !== undefined ? parseInt(cells[colMap.sog]) || 0 : null,
            gameWinningGoals: colMap.gw !== undefined ? parseInt(cells[colMap.gw]) || 0 : null,
            minutes: colMap.min !== undefined ? parseInt(cells[colMap.min]) || 0 : null,
            saves: colMap.sv !== undefined ? parseInt(cells[colMap.sv]) || 0 : null,
            goalsAgainst: colMap.ga !== undefined ? parseInt(cells[colMap.ga]) || 0 : null,
            goalsAgainstAvg: colMap.gaa !== undefined ? parseFloat(cells[colMap.gaa]) || null : null,
            shutouts: colMap.so !== undefined ? parseInt(cells[colMap.so]) || 0 : null,
          };

          // Check if this is a totals/career row
          if (firstCell === 'total' || firstCell === 'totals' || firstCell === 'career') {
            rowData.seasonText = 'Career';
            results.careerTotals = rowData;
          } else {
            results.seasons.push(rowData);
          }
        });

      } // end block scope

      return results;
    });

    // Parse season years
    for (const row of tableData.seasons) {
      const seasonYear = parseSeasonYear(row.seasonText);
      if (seasonYear) {
        stats.push(formatStatRow(row, seasonYear));
      }
    }

    // Capture career totals
    if (tableData.careerTotals) {
      careerTotals = formatStatRow(tableData.careerTotals, 'Career');
    }

  } catch (err) {
    if (CONFIG.debug) console.error('  PrestoSports extraction error:', err.message);
  }

  return { stats, careerTotals, extractionMethod: 'prestosports' };
}

/**
 * Verify athlete name matches page content
 * Prevents scraping wrong person when URL redirects
 * @param {Page} page - Playwright page
 * @param {string} expectedName - Expected athlete name (e.g., "John Smith")
 * @returns {Object} { matches: boolean, pageName: string, confidence: string }
 */
async function verifyAthleteName(page, expectedName) {
  if (!expectedName) return { matches: true, pageName: null, confidence: 'skipped' };

  const pageName = await page.evaluate(() => {
    // Try common SIDEARM/PrestoSports name selectors
    const selectors = [
      'h1.sidearm-roster-player-name',
      'h2.sidearm-roster-player-name',
      '.sidearm-roster-player-name',
      'h1[class*="player-name"]',
      'h2[class*="player-name"]',
      '.player-info h1',
      '.player-info h2',
      '.bio-info h1',
      '.bio-info h2',
      'article h1',
      'main h1',
      'h1',
    ];

    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) {
        const text = el.textContent?.trim();
        // Filter out generic headings
        if (text && text.length > 2 && text.length < 100 &&
            !text.toLowerCase().includes('roster') &&
            !text.toLowerCase().includes('athletics') &&
            !text.toLowerCase().includes('page not found')) {
          return text;
        }
      }
    }
    return null;
  });

  if (!pageName) {
    return { matches: true, pageName: null, confidence: 'no_name_found' };
  }

  // Normalize names for comparison
  const normalize = (name) => name.toLowerCase()
    .replace(/[^a-z\s]/g, '')  // Remove non-letters
    .replace(/\s+/g, ' ')       // Normalize spaces
    .trim();

  const expectedNorm = normalize(expectedName);
  const pageNorm = normalize(pageName);

  // Check for exact match or partial match (first/last name)
  const expectedParts = expectedNorm.split(' ').filter(p => p.length > 1);
  const pageParts = pageNorm.split(' ').filter(p => p.length > 1);

  // Exact match
  if (expectedNorm === pageNorm) {
    return { matches: true, pageName, confidence: 'exact' };
  }

  // Check if all expected name parts appear in page name
  const allPartsMatch = expectedParts.every(part =>
    pageParts.some(ppart => ppart.includes(part) || part.includes(ppart))
  );

  if (allPartsMatch && expectedParts.length >= 2) {
    return { matches: true, pageName, confidence: 'partial' };
  }

  // Check if first AND last name match (handles middle names)
  if (expectedParts.length >= 2 && pageParts.length >= 2) {
    const firstMatch = expectedParts[0] === pageParts[0];
    const lastMatch = expectedParts[expectedParts.length - 1] === pageParts[pageParts.length - 1];
    if (firstMatch && lastMatch) {
      return { matches: true, pageName, confidence: 'first_last' };
    }
  }

  return { matches: false, pageName, confidence: 'mismatch' };
}

/**
 * Detect if page is a 404 or error page
 * @param {Page} page - Playwright page
 * @returns {Object} { is404: boolean, isError: boolean, reason: string }
 */
async function detectPageError(page) {
  const result = await page.evaluate(() => {
    const pageText = document.body?.innerText?.toLowerCase() || '';
    const title = document.title?.toLowerCase() || '';

    // Check for 404 indicators
    const is404 =
      title.includes('404') ||
      title.includes('not found') ||
      title.includes('page not found') ||
      pageText.includes('page not found') ||
      pageText.includes('404 error') ||
      pageText.includes('this page doesn\'t exist') ||
      pageText.includes('the page you are looking for') ||
      document.querySelector('h1')?.textContent?.toLowerCase().includes('404');

    // Check for generic error page
    const isError =
      title.includes('error') ||
      pageText.includes('something went wrong') ||
      pageText.includes('an error occurred');

    return { is404, isError };
  });

  if (result.is404) {
    return { is404: true, isError: false, reason: '404_page_not_found' };
  }
  if (result.isError) {
    return { is404: false, isError: true, reason: 'error_page' };
  }
  return { is404: false, isError: false, reason: null };
}

/**
 * Update URL status in athlete_college_urls table
 * @param {string} urlId - ID from athlete_college_urls table
 * @param {string} status - Status: 'active', '404', 'redirect_wrong_person', 'stale'
 * @param {string} failureReason - Detailed reason for non-active status
 */
async function updateUrlStatus(urlId, status, failureReason = null) {
  if (!urlId || CONFIG.dryRun) {
    if (CONFIG.dryRun && urlId) {
      console.log(`  [DRY RUN] Would update URL status: ${status}`);
    }
    return;
  }

  try {
    await supabase
      .from('athlete_college_urls')
      .update({
        url_status: status,
        failure_reason: failureReason,
        last_checked_at: new Date().toISOString(),
      })
      .eq('id', urlId);
  } catch (err) {
    console.error(`  Failed to update URL status: ${err.message}`);
  }
}

/**
 * Dismiss cookie consent dialogs and other overlays that block interactions
 * CRITICAL: Must be called after page load, before clicking any tabs
 */
async function dismissOverlays(page) {
  try {
    // Press Escape to dismiss any modal/overlay
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    // Try common cookie consent dismiss patterns
    const dismissSelectors = [
      // SIDEARM-specific consent modal close button
      '.sidearm-consent-modal button[aria-label*="close" i]',
      '.sidearm-consent-modal .close',
      '[class*="consent"] button[class*="close"]',
      '[class*="consent"] .close',
      // Generic modal close buttons
      'button[aria-label*="close" i]',
      'button[aria-label="Close"]',
      'button[class*="close"]:not([class*="menu"])',
      '.modal .close',
      '.modal-close',
      // Cookie acceptance
      'button[aria-label*="dismiss" i]',
      'button[aria-label*="accept" i]',
      '.cookie-banner button',
      '#onetrust-accept-btn-handler',
      '.onetrust-close-btn-handler',
      'button:has-text("Accept")',
      'button:has-text("I Accept")',
      'button:has-text("Close")',
      'button:has-text("Got it")',
      'button:has-text("OK")',
    ];

    for (const selector of dismissSelectors) {
      try {
        const btn = await page.$(selector);
        if (btn && await btn.isVisible()) {
          await btn.click();
          await page.waitForTimeout(300);
          if (CONFIG.debug) console.log(`  Dismissed overlay: ${selector}`);
          break;
        }
      } catch (e) { /* ignore */ }
    }

    // Press Escape again in case a cookie dialog triggered
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

  } catch (err) {
    if (CONFIG.debug) console.log(`  Overlay dismiss error (non-fatal): ${err.message}`);
  }
}

/**
 * Scrape stats for a single athlete
 * Returns structured result with stats, career totals, and failure info
 * @param {Page} page - Playwright page
 * @param {Object} athlete - Athlete object with college_statistics_url
 * @param {string} expectedName - Expected athlete name for validation
 * @param {string|null} urlId - Optional ID from athlete_college_urls table
 */
async function scrapeAthlete(page, athlete, expectedName = null, urlId = null) {
  const url = athlete.college_statistics_url;
  const platform = detectPlatform(url);

  if (CONFIG.debug) console.log(`  Platform: ${platform}`);

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    // CHECK 1: Detect 404 or error pages
    const pageError = await detectPageError(page);
    if (pageError.is404 || pageError.isError) {
      if (CONFIG.debug) console.log(`  Page error detected: ${pageError.reason}`);

      // Mark URL as broken in database
      await updateUrlStatus(urlId, '404', pageError.reason);

      return {
        success: false,
        platform,
        seasons: [],
        careerTotals: null,
        extractionMethod: 'none',
        failureReason: pageError.reason,
        error: pageError.is404 ? 'Page not found (404)' : 'Error page detected'
      };
    }

    // CHECK 2: Verify athlete name matches page content
    if (expectedName) {
      const nameCheck = await verifyAthleteName(page, expectedName);
      if (!nameCheck.matches) {
        if (CONFIG.debug) {
          console.log(`  ⚠️ Name mismatch! Expected: "${expectedName}", Found: "${nameCheck.pageName}"`);
        }

        // Mark URL as redirecting to wrong person
        await updateUrlStatus(urlId, 'redirect_wrong_person',
          `Expected: ${expectedName}, Found: ${nameCheck.pageName}`);

        return {
          success: false,
          platform,
          seasons: [],
          careerTotals: null,
          extractionMethod: 'none',
          failureReason: 'name_mismatch',
          error: `Wrong athlete: expected "${expectedName}", found "${nameCheck.pageName}"`
        };
      } else if (CONFIG.debug && nameCheck.pageName) {
        console.log(`  Name verified: "${nameCheck.pageName}" (${nameCheck.confidence})`);
      }
    }

    // CRITICAL: Dismiss any cookie dialogs or overlays first
    await dismissOverlays(page);

    // Extract based on platform
    let result;
    if (platform === 'prestosports') {
      result = await extractPrestoStats(page, url);
    } else {
      result = await extractSidearmStats(page, url);
    }

    const { stats, careerTotals, extractionMethod } = result;

    // Determine failure reason if no stats found
    let failureReason = null;
    if (stats.length === 0) {
      if (extractionMethod === 'none') {
        failureReason = 'no_stats_tab_found';
        if (CONFIG.debug) {
          // Take a screenshot for debugging
          const debugPath = `debug-${Date.now()}.png`;
          try {
            await page.screenshot({ path: debugPath, fullPage: true });
            console.log(`  Debug screenshot saved: ${debugPath}`);
          } catch (e) { /* ignore */ }
          console.log('  FAILURE: Could not find Stats tab or any career/season data');
          console.log(`  URL: ${url}`);
        }
      } else if (extractionMethod === 'career_tab') {
        failureReason = 'career_tab_empty';
        if (CONFIG.debug) console.log('  FAILURE: Career tab found but table was empty');
      } else {
        failureReason = 'parse_error';
        if (CONFIG.debug) console.log('  FAILURE: Stats tab found but could not parse table');
      }
    }

    return {
      success: stats.length > 0,
      platform,
      seasons: stats,
      careerTotals,
      extractionMethod,
      failureReason,
      error: stats.length === 0 ? 'No stats found' : null
    };

  } catch (err) {
    // Determine failure reason from error
    let failureReason = 'other';
    if (err.message.includes('timeout') || err.message.includes('Timeout')) {
      failureReason = 'timeout';
    } else if (err.message.includes('Navigation') || err.message.includes('net::')) {
      failureReason = 'navigation_error';
    }

    return {
      success: false,
      platform,
      seasons: [],
      careerTotals: null,
      extractionMethod: 'none',
      failureReason,
      error: err.message
    };
  }
}

/**
 * Log a scrape failure to the scrape_failures table for manual review
 */
async function logScrapeFailure(athleteId, url, schoolName, platform, failureReason, errorMessage, collegeUrlId = null) {
  if (CONFIG.dryRun) {
    console.log(`  [DRY RUN] Would log failure: ${failureReason}`);
    return;
  }

  try {
    const { error } = await supabase.from('scrape_failures').insert({
      athlete_id: athleteId,
      college_url_id: collegeUrlId,
      stats_url: url,
      school_name: schoolName,
      platform,
      failure_reason: failureReason,
      error_message: errorMessage,
      review_status: 'pending',
    });

    if (error) {
      // Table might not exist yet - just log to console
      if (error.code === '42P01') {
        console.log('  (scrape_failures table not created yet - run migration 012)');
      } else {
        console.error(`  Failed to log failure: ${error.message}`);
      }
    }
  } catch (err) {
    console.error(`  Failed to log failure: ${err.message}`);
  }
}

/**
 * Aggregate duplicate seasons (e.g., spring 2021 + fall 2021 both show as "2021")
 * Sums stats when multiple entries exist for the same season_year
 */
function aggregateSeasons(stats) {
  const byYear = new Map();

  for (const s of stats) {
    if (!byYear.has(s.season_year)) {
      byYear.set(s.season_year, { ...s });
    } else {
      // Aggregate by summing stats
      const existing = byYear.get(s.season_year);
      existing.games_played = (existing.games_played || 0) + (s.games_played || 0);
      existing.games_started = (existing.games_started || 0) + (s.games_started || 0);
      existing.goals = (existing.goals || 0) + (s.goals || 0);
      existing.assists = (existing.assists || 0) + (s.assists || 0);
      existing.points = (existing.points || 0) + (s.points || 0);
      existing.shots = (existing.shots || 0) + (s.shots || 0);
      existing.shots_on_goal = (existing.shots_on_goal || 0) + (s.shots_on_goal || 0);
      existing.game_winning_goals = (existing.game_winning_goals || 0) + (s.game_winning_goals || 0);
      existing.minutes_played = (existing.minutes_played || 0) + (s.minutes_played || 0);
      // GK stats
      if (s.saves !== null) existing.saves = (existing.saves || 0) + s.saves;
      if (s.goals_against !== null) existing.goals_against = (existing.goals_against || 0) + s.goals_against;
      if (s.shutouts !== null) existing.shutouts = (existing.shutouts || 0) + s.shutouts;
      // GAA is recalculated from combined data
      existing.goals_against_avg = null;
    }
  }

  return Array.from(byYear.values());
}

/**
 * Save stats to Supabase
 * @param {string} athleteId - Athlete UUID
 * @param {string} url - Stats URL
 * @param {Array} stats - Array of season stats
 * @param {string} schoolName - School name
 * @param {string} division - Division (NCAA D1, D2, etc.)
 * @param {string|null} collegeUrlId - Optional ID from athlete_college_urls table
 */
async function saveStats(athleteId, url, stats, schoolName, division, collegeUrlId = null) {
  if (CONFIG.dryRun) {
    console.log(`  [DRY RUN] Would save ${stats.length} seasons`);
    return true;
  }

  try {
    // Aggregate duplicate seasons (e.g., spring/fall 2021)
    const aggregatedStats = aggregateSeasons(stats);

    // Delete existing stats for this athlete/URL
    await supabase
      .from('college_season_stats')
      .delete()
      .eq('athlete_id', athleteId)
      .eq('stats_url', url);

    // Insert aggregated stats
    const rows = aggregatedStats.map(s => ({
      athlete_id: athleteId,
      college_url_id: collegeUrlId, // Link to athlete_college_urls if available
      season_year: s.season_year,
      school_name: schoolName,
      division: division,
      games_played: s.games_played,
      games_started: s.games_started,
      goals: s.goals,
      assists: s.assists,
      points: s.points,
      shots: s.shots,
      shots_on_goal: s.shots_on_goal,
      game_winning_goals: s.game_winning_goals,
      minutes_played: s.minutes_played,
      saves: s.saves,
      goals_against: s.goals_against,
      goals_against_avg: s.goals_against_avg,
      shutouts: s.shutouts,
      stats_url: url,
      scrape_method: 'playwright',
      scraped_at: new Date().toISOString(),
    }));

    const { error } = await supabase.from('college_season_stats').insert(rows);
    if (error) throw error;

    // Update athlete's scrape timestamp
    await supabase
      .from('athletes')
      .update({ college_stats_scraped_at: new Date().toISOString() })
      .eq('id', athleteId);

    // Update the URL record's updated_at timestamp if using URLs table
    if (collegeUrlId) {
      await supabase
        .from('athlete_college_urls')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', collegeUrlId);
    }

    return true;
  } catch (err) {
    console.error(`  Save error: ${err.message}`);
    return false;
  }
}

/**
 * Extract school name and division from university_committed field
 */
function parseUniversity(universityCommitted) {
  if (!universityCommitted) return { school: 'Unknown', division: null };

  let school = universityCommitted.trim();
  let division = null;

  // Extract division
  if (/\bD1\b|NCAA\s*D(ivision)?\s*1/i.test(school)) division = 'NCAA D1';
  else if (/\bD2\b|NCAA\s*D(ivision)?\s*2/i.test(school)) division = 'NCAA D2';
  else if (/\bD3\b|NCAA\s*D(ivision)?\s*3/i.test(school)) division = 'NCAA D3';
  else if (/\bNAIA\b/i.test(school)) division = 'NAIA';
  else if (/\bNJCAA\b|\bJuCo\b/i.test(school)) division = 'NJCAA';

  // Clean up school name
  school = school
    .replace(/\s*\(100%\)\s*/g, '')
    .replace(/\s*(NCAA\s*)?(D(ivision)?\s*)?[123]\s*/gi, '')
    .replace(/\s*NAIA\s*/gi, '')
    .replace(/\s*NJCAA\s*/gi, '')
    .replace(/\s*JuCo\s*/gi, '')
    .trim();

  return { school, division };
}

/**
 * Main function - supports two modes:
 * 1. Default: Read from athletes.college_statistics_url (one URL per athlete)
 * 2. --from-urls-table: Read from athlete_college_urls (multiple URLs per athlete, supports transfers)
 */
async function main() {
  console.log('College Stats Scraper');
  console.log('=====================');
  console.log(`Mode: ${CONFIG.dryRun ? 'DRY RUN' : 'LIVE'}`);
  console.log(`Source: ${CONFIG.fromUrlsTable ? 'athlete_college_urls table' : 'athletes.college_statistics_url'}`);
  console.log(`Headless: ${CONFIG.headless}`);
  console.log(`Limit: ${CONFIG.limit || 'none'}`);
  console.log('');

  let urlsToScrape = [];

  if (CONFIG.fromUrlsTable) {
    // MODE 2: Read from athlete_college_urls table (supports transfers with multiple URLs per athlete)
    let query = supabase
      .from('athlete_college_urls')
      .select(`
        id,
        athlete_id,
        school_name,
        division,
        stats_url,
        url_status,
        updated_at,
        athletes!inner(id, first_name, last_name, college_stats_scraped_at)
      `)
      .not('stats_url', 'is', null)
      .neq('stats_url', '');

    // Filter by URL status
    if (CONFIG.pendingOnly) {
      query = query.eq('url_status', 'transfer_new');
    } else if (CONFIG.skipScraped) {
      query = query.or('url_status.is.null,url_status.eq.active,url_status.eq.pending');
    }

    // Order: NULL status first (new/pending URLs), then by created_at desc (newest first)
    query = query.order('url_status', { ascending: true, nullsFirst: true })
      .order('created_at', { ascending: false });

    const { data: urls, error } = await query;

    if (error) {
      console.error('Failed to fetch URLs:', error.message);
      process.exit(1);
    }

    // Transform to scrape format
    urlsToScrape = urls.map(u => ({
      urlId: u.id,
      athleteId: u.athlete_id,
      athleteName: `${u.athletes.first_name} ${u.athletes.last_name}`,
      url: u.stats_url,
      schoolName: u.school_name,
      division: u.division,
      lastScraped: u.athletes.college_stats_scraped_at,
    }));

    // Skip recently scraped (within 7 days) unless --force
    if (CONFIG.skipScraped) {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      urlsToScrape = urlsToScrape.filter(u => !u.lastScraped || u.lastScraped < sevenDaysAgo);
    }

    console.log(`Found ${urlsToScrape.length} URLs to scrape from athlete_college_urls\n`);

  } else {
    // MODE 1: Read from athletes.college_statistics_url (original behavior)
    let query = supabase
      .from('athletes')
      .select('id, first_name, last_name, college_statistics_url, university_committed, college_stats_scraped_at')
      .not('college_statistics_url', 'is', null)
      .neq('college_statistics_url', '');

    if (CONFIG.skipScraped) {
      query = query.is('college_stats_scraped_at', null);
    }

    const { data: athletes, error } = await query;

    if (error) {
      console.error('Failed to fetch athletes:', error.message);
      process.exit(1);
    }

    // Transform to scrape format
    urlsToScrape = athletes.map(a => {
      const { school, division } = parseUniversity(a.university_committed);
      return {
        urlId: null,
        athleteId: a.id,
        athleteName: `${a.first_name} ${a.last_name}`,
        url: a.college_statistics_url,
        schoolName: school,
        division: division,
        lastScraped: a.college_stats_scraped_at,
      };
    });

    console.log(`Found ${urlsToScrape.length} athletes to process\n`);
  }

  if (urlsToScrape.length === 0) {
    console.log('No URLs need scraping. Use --force to re-scrape.');
    return;
  }

  // Apply limit
  if (CONFIG.limit > 0) {
    urlsToScrape = urlsToScrape.slice(0, CONFIG.limit);
  }

  // Launch browser
  const browser = await chromium.launch({
    headless: CONFIG.headless,
    args: ['--disable-blink-features=AutomationControlled']
  });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  // Stats tracking
  const results = {
    success: 0,
    noStats: 0,
    error: 0,
    broken404: 0,       // 404 pages
    nameMismatch: 0,    // Wrong athlete on page
    totalSeasons: 0,
    urlsProcessed: 0
  };

  // Progress file for resuming
  const progressFile = path.join(__dirname, 'college-scraper-progress.json');

  for (let i = 0; i < urlsToScrape.length; i++) {
    const item = urlsToScrape[i];

    console.log(`[${i + 1}/${urlsToScrape.length}] ${item.athleteName} @ ${item.schoolName}`);
    console.log(`  URL: ${item.url}`);

    // Create fake athlete object for scrapeAthlete
    const fakeAthlete = { college_statistics_url: item.url };
    const result = await scrapeAthlete(page, fakeAthlete, item.athleteName, item.urlId);

    if (result.success) {
      console.log(`  ✅ Found ${result.seasons.length} season(s) [${result.platform}/${result.extractionMethod}]`);
      result.seasons.forEach(s => {
        console.log(`     ${s.season_year}: ${s.games_played} GP, ${s.goals} G, ${s.assists} A, ${s.minutes_played} MIN`);
      });

      // Log career totals if available
      if (result.careerTotals) {
        const ct = result.careerTotals;
        console.log(`     Career: ${ct.games_played} GP, ${ct.goals} G, ${ct.assists} A, ${ct.minutes_played} MIN`);
      }

      const saved = await saveStats(
        item.athleteId,
        item.url,
        result.seasons,
        item.schoolName,
        item.division,
        item.urlId // Pass college_url_id for linking
      );

      if (saved) {
        results.success++;
        results.totalSeasons += result.seasons.length;

        // Mark URL as active/working
        await updateUrlStatus(item.urlId, 'active', null);
      } else {
        results.error++;
      }
    } else if (result.failureReason === '404_page_not_found' || result.failureReason === 'error_page') {
      console.log(`  🔴 Page not found (404) - URL is broken`);
      results.broken404++;

      // Log failure for manual review
      await logScrapeFailure(
        item.athleteId,
        item.url,
        item.schoolName,
        result.platform,
        result.failureReason,
        result.error,
        item.urlId
      );
    } else if (result.failureReason === 'name_mismatch') {
      console.log(`  🟠 Name mismatch - URL redirected to wrong person`);
      results.nameMismatch++;

      // Log failure for manual review
      await logScrapeFailure(
        item.athleteId,
        item.url,
        item.schoolName,
        result.platform,
        result.failureReason,
        result.error,
        item.urlId
      );
    } else if (result.error === 'No stats found') {
      console.log(`  ⚠️ No stats found [${result.platform}/${result.extractionMethod}] - ${result.failureReason}`);
      results.noStats++;

      // Log failure for manual review
      await logScrapeFailure(
        item.athleteId,
        item.url,
        item.schoolName,
        result.platform,
        result.failureReason,
        result.error,
        item.urlId
      );
    } else {
      console.log(`  ❌ Error: ${result.error} [${result.failureReason}]`);
      results.error++;

      // Log failure for manual review
      await logScrapeFailure(
        item.athleteId,
        item.url,
        item.schoolName,
        result.platform,
        result.failureReason,
        result.error,
        item.urlId
      );
    }

    results.urlsProcessed++;

    // Rate limiting
    if (i < urlsToScrape.length - 1) {
      await page.waitForTimeout(CONFIG.delayMs);
    }

    // Save progress every 10 URLs
    if ((i + 1) % 10 === 0) {
      fs.writeFileSync(progressFile, JSON.stringify({
        processed: i + 1,
        total: urlsToScrape.length,
        results,
        timestamp: new Date().toISOString()
      }, null, 2));
      console.log(`  (Progress saved: ${i + 1} URLs)\n`);
    }
  }

  await browser.close();

  // Summary
  console.log('\n=====================');
  console.log('Summary');
  console.log('=====================');
  console.log(`✅ Success: ${results.success} URLs, ${results.totalSeasons} seasons`);
  console.log(`⚠️ No stats: ${results.noStats}`);
  console.log(`🔴 Broken (404): ${results.broken404}`);
  console.log(`🟠 Wrong person: ${results.nameMismatch}`);
  console.log(`❌ Other errors: ${results.error}`);
  console.log(`Total URLs processed: ${results.urlsProcessed}`);

  // Show breakdown of URL statuses
  if (results.broken404 > 0 || results.nameMismatch > 0) {
    console.log('\n📊 URL Health:');
    console.log(`   Active: ${results.success}`);
    console.log(`   Stale/Broken: ${results.broken404 + results.nameMismatch}`);
    console.log('   → Run with --force to re-check broken URLs');
  }

  // Cleanup progress file
  if (fs.existsSync(progressFile)) {
    fs.unlinkSync(progressFile);
  }
}

main().catch(console.error);
