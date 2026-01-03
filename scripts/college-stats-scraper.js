/**
 * College Stats Scraper (Playwright)
 *
 * Scrapes player stats from US college athletics sites.
 * Supports SIDEARM Sports (D1/D2) and PrestoSports (NJCAA/NAIA) platforms.
 *
 * Features:
 * - Reads athletes from Supabase who have college_statistics_url
 * - Detects platform (SIDEARM vs PrestoSports)
 * - Parses career stats (all seasons)
 * - Saves to college_season_stats table
 * - Rate limiting (3s between requests)
 *
 * Usage:
 *   node college-stats-scraper.js [--limit=10] [--headed] [--debug] [--dry-run]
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

  // PrestoSports patterns
  if (url.includes('prestosports.com') ||
      url.includes('/bios/') ||
      url.match(/\/sports\/\w+\/\d{4}-\d{2}\//)) {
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
 * Extract stats from SIDEARM platform
 * Handles nested tab navigation: some sites have Stats tab → Career subtab
 */
async function extractSidearmStats(page, url) {
  const stats = [];

  try {
    // STEP 1: Try main Stats tab using Playwright locators for text matching
    let clickedMainTab = false;

    // Try CSS selectors first
    const cssTabSelectors = [
      'button[data-toggle="tab"][data-target*="stats"]',
      'a[data-toggle="tab"][href*="stats"]',
    ];

    for (const selector of cssTabSelectors) {
      try {
        const tab = await page.$(selector);
        if (tab) {
          const isVisible = await tab.isVisible();
          if (isVisible) {
            await tab.click();
            await page.waitForTimeout(1500);
            clickedMainTab = true;
            if (CONFIG.debug) console.log(`  Clicked main Stats tab: ${selector}`);
            break;
          }
        }
      } catch (e) { /* selector didn't match */ }
    }

    // Try text-based locators if CSS didn't work
    if (!clickedMainTab) {
      try {
        const statsTab = page.locator('button, a, [role="tab"]').filter({ hasText: /^Stats$/i });
        if (await statsTab.count() > 0 && await statsTab.first().isVisible()) {
          await statsTab.first().click();
          await page.waitForTimeout(1500);
          clickedMainTab = true;
          if (CONFIG.debug) console.log('  Clicked main Stats tab via text locator');
        }
      } catch (e) { /* locator didn't match */ }
    }

    // STEP 2: Try Career subtab - CSS selectors first
    let clickedCareerTab = false;
    const careerCssSelectors = [
      'a[href="#sidearm-roster-player-career-stats"]',
      'button[data-toggle="tab"][data-target*="career"]',
      'a[data-toggle="tab"][href*="career"]',
      '[href*="career-stats"]',
      '[href*="player-stats"]',
    ];

    for (const selector of careerCssSelectors) {
      try {
        const tab = await page.$(selector);
        if (tab) {
          const isVisible = await tab.isVisible();
          if (isVisible) {
            await tab.click();
            await page.waitForTimeout(1000);
            clickedCareerTab = true;
            if (CONFIG.debug) console.log(`  Clicked Career tab: ${selector}`);
            break;
          }
        }
      } catch (e) { /* selector didn't match */ }
    }

    // Try text-based Career locator if CSS didn't work
    if (!clickedCareerTab) {
      try {
        const careerTab = page.locator('button, a, [role="tab"]').filter({ hasText: /^Career$/i });
        if (await careerTab.count() > 0 && await careerTab.first().isVisible()) {
          await careerTab.first().click();
          await page.waitForTimeout(1000);
          clickedCareerTab = true;
          if (CONFIG.debug) console.log('  Clicked Career tab via text locator');
        }
      } catch (e) { /* locator didn't match */ }
    }

    // STEP 3: Fallback - try Season tab
    if (!clickedCareerTab) {
      const seasonTab = await page.$('a[href="#sidearm-roster-player-season-stats"]');
      if (seasonTab) {
        try {
          const isVisible = await seasonTab.isVisible();
          if (isVisible) {
            await seasonTab.click();
            await page.waitForTimeout(1000);
          }
        } catch (e) { /* ignore */ }
      }
    }

    // Extract from Scoring Statistics table
    const tableData = await page.evaluate(() => {
      const results = [];
      const tables = document.querySelectorAll('table');

      for (const table of tables) {
        const caption = table.querySelector('caption')?.textContent?.trim() || '';
        if (!caption.toLowerCase().includes('scoring') && !caption.toLowerCase().includes('career')) {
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
          // Goalkeeper stats
          if (h === 'SV') colMap.sv = i;
          if (h === 'GA') colMap.ga = i;
          if (h === 'GAA') colMap.gaa = i;
          if (h === 'SO') colMap.so = i;
          if (h === 'SV%' || h === 'SVPCT') colMap.svpct = i;
        });

        // Get data rows
        const rows = table.querySelectorAll('tbody tr, tr:not(:first-child)');
        rows.forEach(tr => {
          const cells = Array.from(tr.querySelectorAll('td, th')).map(c => c.textContent?.trim() || '');

          // Skip header/total rows
          const firstCell = cells[0]?.toLowerCase() || '';
          if (firstCell === 'total' || firstCell === 'totals' || firstCell === 'career' || !cells[0]) {
            return;
          }

          // Must have season and some stats
          if (colMap.season === undefined || colMap.gp === undefined) return;

          const seasonText = cells[colMap.season];
          const gp = parseInt(cells[colMap.gp]) || 0;

          if (!seasonText || gp === 0) return;

          results.push({
            seasonText,
            gamesPlayed: gp,
            gamesStarted: colMap.gs !== undefined ? parseInt(cells[colMap.gs]) || 0 : 0,
            goals: colMap.g !== undefined ? parseInt(cells[colMap.g]) || 0 : 0,
            assists: colMap.a !== undefined ? parseInt(cells[colMap.a]) || 0 : 0,
            points: colMap.pts !== undefined ? parseInt(cells[colMap.pts]) || 0 : 0,
            shots: colMap.sh !== undefined ? parseInt(cells[colMap.sh]) || 0 : 0,
            shotsOnGoal: colMap.sog !== undefined ? parseInt(cells[colMap.sog]) || 0 : 0,
            gameWinningGoals: colMap.gw !== undefined ? parseInt(cells[colMap.gw]) || 0 : 0,
            minutes: colMap.min !== undefined ? parseInt(cells[colMap.min]) || 0 : 0,
            // Goalkeeper
            saves: colMap.sv !== undefined ? parseInt(cells[colMap.sv]) || 0 : null,
            goalsAgainst: colMap.ga !== undefined ? parseInt(cells[colMap.ga]) || 0 : null,
            goalsAgainstAvg: colMap.gaa !== undefined ? parseFloat(cells[colMap.gaa]) || null : null,
            shutouts: colMap.so !== undefined ? parseInt(cells[colMap.so]) || 0 : null,
          });
        });

        if (results.length > 0) break; // Found stats, stop looking
      }

      return results;
    });

    // Parse season years
    for (const row of tableData) {
      const seasonYear = parseSeasonYear(row.seasonText);
      if (seasonYear) {
        stats.push({
          season_year: seasonYear,
          games_played: row.gamesPlayed,
          games_started: row.gamesStarted,
          goals: row.goals,
          assists: row.assists,
          points: row.points,
          shots: row.shots,
          shots_on_goal: row.shotsOnGoal,
          game_winning_goals: row.gameWinningGoals,
          minutes_played: row.minutes,
          saves: row.saves,
          goals_against: row.goalsAgainst,
          goals_against_avg: row.goalsAgainstAvg,
          shutouts: row.shutouts,
        });
      }
    }

  } catch (err) {
    if (CONFIG.debug) console.error('  SIDEARM extraction error:', err.message);
  }

  return stats;
}

/**
 * Extract stats from PrestoSports platform
 */
async function extractPrestoStats(page, url) {
  const stats = [];

  try {
    const tableData = await page.evaluate(() => {
      const results = [];
      const tables = document.querySelectorAll('table');

      for (const table of tables) {
        const headerRow = table.querySelector('tr:first-child, thead tr');
        const headers = [];
        if (headerRow) {
          headerRow.querySelectorAll('th, td').forEach(cell => {
            headers.push(cell.textContent?.trim()?.toLowerCase() || '');
          });
        }

        // Look for career stats table (has season year in first column)
        const hasSeasonCol = headers[0] === '' || headers[0] === 'season' || headers[0] === 'year';
        const hasGpCol = headers.includes('gp');

        if (!hasSeasonCol || !hasGpCol) continue;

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
        table.querySelectorAll('tr').forEach(tr => {
          const cells = Array.from(tr.querySelectorAll('td, th')).map(c => c.textContent?.trim() || '');

          // Skip header/total rows
          const firstCell = cells[0]?.toLowerCase() || '';
          if (firstCell === 'total' || firstCell === 'totals' || firstCell === 'event' ||
              firstCell === 'location' || firstCell === 'conference' || firstCell === '' ||
              !cells[0]?.match(/\d/)) {
            return;
          }

          const gp = colMap.gp !== undefined ? parseInt(cells[colMap.gp]) || 0 : 0;
          if (gp === 0) return;

          results.push({
            seasonText: cells[0],
            gamesPlayed: gp,
            gamesStarted: colMap.gs !== undefined ? parseInt(cells[colMap.gs]) || 0 : 0,
            goals: colMap.g !== undefined ? parseInt(cells[colMap.g]) || 0 : 0,
            assists: colMap.a !== undefined ? parseInt(cells[colMap.a]) || 0 : 0,
            points: colMap.pts !== undefined ? parseInt(cells[colMap.pts]) || 0 : 0,
            shots: colMap.sh !== undefined ? parseInt(cells[colMap.sh]) || 0 : 0,
            shotsOnGoal: colMap.sog !== undefined ? parseInt(cells[colMap.sog]) || 0 : 0,
            gameWinningGoals: colMap.gw !== undefined ? parseInt(cells[colMap.gw]) || 0 : 0,
            minutes: colMap.min !== undefined ? parseInt(cells[colMap.min]) || 0 : 0,
            saves: colMap.sv !== undefined ? parseInt(cells[colMap.sv]) || 0 : null,
            goalsAgainst: colMap.ga !== undefined ? parseInt(cells[colMap.ga]) || 0 : null,
            goalsAgainstAvg: colMap.gaa !== undefined ? parseFloat(cells[colMap.gaa]) || null : null,
            shutouts: colMap.so !== undefined ? parseInt(cells[colMap.so]) || 0 : null,
          });
        });

        if (results.length > 0) break;
      }

      return results;
    });

    // Parse season years
    for (const row of tableData) {
      const seasonYear = parseSeasonYear(row.seasonText);
      if (seasonYear) {
        stats.push({
          season_year: seasonYear,
          games_played: row.gamesPlayed,
          games_started: row.gamesStarted,
          goals: row.goals,
          assists: row.assists,
          points: row.points,
          shots: row.shots,
          shots_on_goal: row.shotsOnGoal,
          game_winning_goals: row.gameWinningGoals,
          minutes_played: row.minutes,
          saves: row.saves,
          goals_against: row.goalsAgainst,
          goals_against_avg: row.goalsAgainstAvg,
          shutouts: row.shutouts,
        });
      }
    }

  } catch (err) {
    if (CONFIG.debug) console.error('  PrestoSports extraction error:', err.message);
  }

  return stats;
}

/**
 * Scrape stats for a single athlete
 */
async function scrapeAthlete(page, athlete) {
  const url = athlete.college_statistics_url;
  const platform = detectPlatform(url);

  if (CONFIG.debug) console.log(`  Platform: ${platform}`);

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    // Extract based on platform
    let stats = [];
    if (platform === 'prestosports') {
      stats = await extractPrestoStats(page, url);
    } else {
      stats = await extractSidearmStats(page, url);
    }

    return {
      success: stats.length > 0,
      platform,
      seasons: stats,
      error: stats.length === 0 ? 'No stats found' : null
    };

  } catch (err) {
    return {
      success: false,
      platform,
      seasons: [],
      error: err.message
    };
  }
}

/**
 * Save stats to Supabase
 */
async function saveStats(athleteId, url, stats, schoolName, division) {
  if (CONFIG.dryRun) {
    console.log(`  [DRY RUN] Would save ${stats.length} seasons`);
    return true;
  }

  try {
    // Delete existing stats for this athlete/URL
    await supabase
      .from('college_season_stats')
      .delete()
      .eq('athlete_id', athleteId)
      .eq('stats_url', url);

    // Insert new stats
    const rows = stats.map(s => ({
      athlete_id: athleteId,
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
 * Main function
 */
async function main() {
  console.log('College Stats Scraper');
  console.log('=====================');
  console.log(`Mode: ${CONFIG.dryRun ? 'DRY RUN' : 'LIVE'}`);
  console.log(`Headless: ${CONFIG.headless}`);
  console.log(`Limit: ${CONFIG.limit || 'none'}`);
  console.log('');

  // Fetch athletes with college URLs
  let query = supabase
    .from('athletes')
    .select('id, first_name, last_name, college_statistics_url, university_committed, college_stats_scraped_at')
    .not('college_statistics_url', 'is', null)
    .neq('college_statistics_url', '');

  if (CONFIG.skipScraped) {
    query = query.is('college_stats_scraped_at', null);
  }

  if (CONFIG.limit > 0) {
    query = query.limit(CONFIG.limit);
  }

  const { data: athletes, error } = await query;

  if (error) {
    console.error('Failed to fetch athletes:', error.message);
    process.exit(1);
  }

  console.log(`Found ${athletes.length} athletes to process\n`);

  if (athletes.length === 0) {
    console.log('No athletes need scraping. Use --force to re-scrape.');
    return;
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
    totalSeasons: 0
  };

  // Progress file for resuming
  const progressFile = path.join(__dirname, 'college-scraper-progress.json');

  for (let i = 0; i < athletes.length; i++) {
    const athlete = athletes[i];
    const name = `${athlete.first_name} ${athlete.last_name}`;
    const { school, division } = parseUniversity(athlete.university_committed);

    console.log(`[${i + 1}/${athletes.length}] ${name} @ ${school}`);
    console.log(`  URL: ${athlete.college_statistics_url}`);

    const result = await scrapeAthlete(page, athlete);

    if (result.success) {
      console.log(`  ✅ Found ${result.seasons.length} season(s) [${result.platform}]`);
      result.seasons.forEach(s => {
        console.log(`     ${s.season_year}: ${s.games_played} GP, ${s.goals} G, ${s.assists} A, ${s.minutes_played} MIN`);
      });

      const saved = await saveStats(
        athlete.id,
        athlete.college_statistics_url,
        result.seasons,
        school,
        division
      );

      if (saved) {
        results.success++;
        results.totalSeasons += result.seasons.length;
      } else {
        results.error++;
      }
    } else if (result.error === 'No stats found') {
      console.log(`  ⚠️ No stats found [${result.platform}]`);
      results.noStats++;
    } else {
      console.log(`  ❌ Error: ${result.error}`);
      results.error++;
    }

    // Rate limiting
    if (i < athletes.length - 1) {
      await page.waitForTimeout(CONFIG.delayMs);
    }

    // Save progress every 10 athletes
    if ((i + 1) % 10 === 0) {
      fs.writeFileSync(progressFile, JSON.stringify({
        processed: i + 1,
        total: athletes.length,
        results,
        timestamp: new Date().toISOString()
      }, null, 2));
    }
  }

  await browser.close();

  // Summary
  console.log('\n=====================');
  console.log('Summary');
  console.log('=====================');
  console.log(`✅ Success: ${results.success} athletes, ${results.totalSeasons} seasons`);
  console.log(`⚠️ No stats: ${results.noStats}`);
  console.log(`❌ Errors: ${results.error}`);
  console.log(`Total: ${athletes.length}`);

  // Cleanup progress file
  if (fs.existsSync(progressFile)) {
    fs.unlinkSync(progressFile);
  }
}

main().catch(console.error);
