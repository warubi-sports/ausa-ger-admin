/**
 * FuPa Stats Scraper (Playwright)
 *
 * Backup scraper for when Firecrawl credits are exhausted.
 * Scrapes player stats directly from FuPa profile pages using Playwright.
 *
 * Features:
 * - Reads athletes from Supabase who have FuPa URLs but no stats
 * - Parses ALL seasons from FuPa (full career history)
 * - Adds is_pre_college flag based on placement_year_num
 * - Saves to athlete_season_stats table
 * - Handles cookie consent popup
 * - Rate limiting (2.5s between requests)
 *
 * Usage:
 *   node fupa-stats-scraper.js [--limit 10] [--headed] [--debug]
 *
 * Environment:
 *   SUPABASE_URL - Supabase project URL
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
  delayMs: 10000, // Rate limiting delay between pages (10s to avoid throttling)
  headless: !process.argv.includes('--headed'),
  debug: process.argv.includes('--debug'),
  dryRun: process.argv.includes('--dry-run'),
  force: process.argv.includes('--force'),
  idsFile: process.argv.find(arg => arg.startsWith('--ids-file='))?.split('=')[1] || null,
};

// Checkpoint file for resume support
const CHECKPOINT_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fupa-scrape-checkpoint.txt');

// Supabase config - load from .env or environment
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing SUPABASE_SERVICE_KEY environment variable');
  console.log('\nSet it with:');
  console.log('  export SUPABASE_SERVICE_KEY="your-service-role-key"');
  console.log('\nOr create a .env file in the scripts folder');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

/**
 * Parse season year from various formats
 * "24/25" -> 2025, "2024/25" -> 2025, "Landesliga 24/25" -> 2025
 */
function parseSeasonYear(text) {
  if (!text) return null;

  // Look for patterns like "24/25" or "2024/25"
  const slashMatch = text.match(/(\d{2,4})\/(\d{2})/);
  if (slashMatch) {
    let endYear = parseInt(slashMatch[2]);
    if (endYear < 100) endYear += 2000;
    return endYear;
  }

  // Look for just a year like "2024"
  const yearMatch = text.match(/20(\d{2})/);
  if (yearMatch) {
    return parseInt('20' + yearMatch[1]);
  }

  return null;
}

/**
 * Handle cookie consent popup
 */
async function handleCookieConsent(page) {
  try {
    await page.waitForTimeout(1000);

    // FuPa uses consentmanager.net
    const clicked = await page.evaluate(() => {
      // Try multiple selectors for accept button
      const selectors = [
        '.cmpboxbtnyes',
        '#cmpwelcomebtnyes a',
        '[data-cmp-action="accept"]',
        'button:has-text("Akzeptieren")',
        'a:has-text("Akzeptieren")'
      ];

      for (const sel of selectors) {
        const btn = document.querySelector(sel);
        if (btn) {
          btn.click();
          return true;
        }
      }
      return false;
    });

    if (clicked) {
      await page.waitForTimeout(1000);
      console.log('  ✓ Cookie consent handled');
    }
  } catch (e) {
    // Consent popup may not appear, that's fine
  }
}

/**
 * Extract stats from a FuPa player profile page
 *
 * FuPa's structure: Each season is a link to /team/... with stats in sibling elements
 * We target these links directly to avoid duplicate parsing from nested containers
 */
async function extractStats(page, url) {
  const stats = {
    playerName: null,
    position: null,
    seasons: []
  };

  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await handleCookieConsent(page);
    await page.waitForTimeout(1500);

    // Extract player name from page title or header
    stats.playerName = await page.evaluate(() => {
      const title = document.title || '';
      const nameMatch = title.match(/^([^-]+)/);
      return nameMatch ? nameMatch[1].trim() : null;
    });

    // Extract stats using FuPa's structured team links
    // Each season entry has: <a href="/team/...">Club League XX/XX</a> followed by stats
    const seasonData = await page.evaluate((debugMode) => {
      const results = [];
      const seen = new Set();
      const debugLogs = [];

      // Find all team links with season pattern
      const teamLinks = document.querySelectorAll('a[href*="/team/"]');

      for (const link of teamLinks) {
        const linkText = link.textContent || '';
        const seasonMatch = linkText.match(/(\d{2}\/\d{2})/);
        if (!seasonMatch) continue;

        // Get the ancestor container (4 levels up) that contains link + stats
        let container = link;
        for (let i = 0; i < 4; i++) {
          if (container.parentElement) container = container.parentElement;
        }

        const containerText = container.textContent || '';

        // Skip summary sections (contain "Bilanz:")
        if (containerText.includes('Bilanz:')) continue;

        // Split at season to get stats AFTER it (avoids "24/257Spiele" -> "257" bug)
        const parts = containerText.split(seasonMatch[1]);
        const afterSeason = parts[1] || '';

        // Stats immediately follow season: "7Spiele0Tore0Assists"
        const gamesMatch = afterSeason.match(/^(\d+)\s*Spiele/);
        const goalsMatch = afterSeason.match(/(\d+)\s*Tore/);
        const assistsMatch = afterSeason.match(/(\d+)\s*Assists/);

        if (!gamesMatch) continue;

        // Extract club and league from link's child divs
        let clubName = '';
        let leagueName = '';

        const childDivs = link.querySelectorAll('div');
        if (childDivs.length >= 2) {
          clubName = childDivs[0]?.textContent?.trim() || '';
          leagueName = childDivs[1]?.textContent?.trim() || '';
        }

        // Fallback: parse from link text when child divs didn't give us club/league
        if (!clubName || !leagueName) {
          const beforeSeason = linkText.split(/\d{2}\/\d{2}/)[0] || '';

          // Comprehensive German league patterns
          // Note: Order matters - more specific patterns first, then broader ones
          const leaguePatterns = [
            // Professional/Semi-pro leagues
            /(.*?)((?:1\.|2\.|3\.)\s*(?:Bundes)?liga[^]*)/i,          // 1. Bundesliga, 2. Bundesliga, 3. Liga
            /(.*?)((?:Bundes|Regional|Ober|Verbands)liga[^]*)/i,      // Bundesliga, Regionalliga, Oberliga, Verbandsliga

            // State-specific leagues (important: Bayernliga, Westfalenliga, etc.)
            /(.*?)((?:Bayern|Westfalen|Hessen|Niedersachsen|Rheinland|Mittelrhein|Niederrhein|Brandenburg|Sachsen|Thüringen|Hamburg|Bremen|Berlin|Schleswig-Holstein)liga[^]*)/i,

            // City-named leagues (Berlin-Liga, Bremen-Liga, etc.)
            /(.*?)((?:Berlin|Hamburg|München|Stuttgart|Frankfurt|Köln|Dresden|Leipzig|Bremen|Hannover|Nürnberg|Dortmund)-Liga[^]*)/i,

            // Recreational/Fun leagues
            /(.*?)(Bunte Liga[^]*)/i,

            // Regional/district leagues
            /(.*?)((?:Landes|Bezirks|Kreis|Staffel|Stadt|Gruppen)liga[^]*)/i,

            // Class-based leagues (Klasse)
            /(.*?)((?:Landes|Kreis|Bezirks|Verbands)klasse[^]*)/i,

            // District leagues with abbreviations (BZL = Bezirksliga, KL = Kreisliga, etc.)
            /(.*?)(BZL[^]*)/i,                                        // BZL Oberbayern Nord, etc.
            /(.*?)((?:\d+\.\s*)?KL[^]*)/i,                            // KL West, 1. KL, 2. KL, etc.
            /(.*?)((?:\d+\.\s*)?KK[^]*)/i,                            // KK = Kreisklasse, 1. KK, 2. KK
            /(.*?)(LL[^]*)/i,                                         // LL = Landesliga abbreviation
            /(.*?)(LK[^]*)/i,                                         // LK = Landesklasse abbreviation
            /(.*?)(BK[^]*)/i,                                         // BK = Bezirksklasse
            /(.*?)(GL[^]*)/i,                                         // GL = Gruppenliga

            // Youth leagues (A-Junioren, B-Junioren, U19, U17, etc.)
            /(.*?)((?:A|B|C|D)-Jun[^]*)/i,                            // A-Junioren OL, B-Jun.-LS, etc.
            /(.*?)(U\d{2}[^]*)/i,                                     // U19 Bundesliga, U17 Liga, etc.

            // Women's leagues
            /(.*?)((?:\d+\.\s*)?Frauen[^]*)/i,                        // 2. Frauen-Bundesliga, Frauen-Regionalliga

            // Special leagues (Swiss, Futsal, etc.)
            /(.*?)(Promotion League[^]*)/i,                           // Swiss Promotion League
            /(.*?)(Futsal[^]*)/i,                                     // Futsal leagues

            // Veterans/Old-timers leagues (Altherren, AK, Ü32, etc.)
            /(.*?)((?:AH|AK|Ü\d+)[^]*)/i,                             // AH = Altherren, AK = Altersklasse

            // Reserve/Recreation leagues
            /(.*?)(Reserve[^]*)/i,                                    // Reserve Eifel, etc.
            /(.*?)(Freizeitteam[^]*)/i,                               // Recreational teams
            /(.*?)(ohne Liga[^]*)/i,                                  // "Without league"

            // Other common abbreviations
            /(.*?)((?:OL|VL|VS|LS|KOL|BOL|BL|RL)[^]*)/i,              // OL = Oberliga, RL = Regionalliga, etc.
          ];

          for (const pattern of leaguePatterns) {
            const match = beforeSeason.match(pattern);
            if (match && match[1] && match[2]) {
              // Only update if we don't already have values
              if (!clubName) clubName = match[1].trim();
              if (!leagueName) leagueName = match[2].trim();
              break;
            }
          }

          // If still no club name, use the full text before season
          if (!clubName) clubName = beforeSeason.trim();
        }

        // Debug logging when league name is missing
        if (debugMode && !leagueName) {
          debugLogs.push({
            season: seasonMatch[1],
            linkText: linkText.substring(0, 150),
            childDivsCount: childDivs.length,
            childDivTexts: Array.from(childDivs).slice(0, 3).map(d => d.textContent?.trim().substring(0, 50))
          });
        }

        // Extract age group from team URL slug
        const teamUrl = link.href || '';
        const slug = teamUrl.split('/team/')[1] || '';
        // Age group is the segment before the season: ...-{ageGroup}-{optionalNum}-YYYY-YY
        // m=men, w=women, f=frauen, u=youth (u13, u15, u17, u19)
        const agMatch = slug.match(/(m\d+|w\d+|f\d+|u\d+)(?:-\d+)?-\d{4}-\d{2}$/);
        const ageGroup = agMatch ? agMatch[1] : null;
        const isYouth = ageGroup ? /^u\d+$/i.test(ageGroup) : null;

        // Strip German FA region suffixes that bleed into club names
        clubName = clubName.replace(/(NOFV|SFV|BFV|WFV|HFV|NFV|SHFV|FLB|FVN|SWFV|FVM|FVR|FVB|FLVW|FVW|FVS|FVH)-?\s*$/i, '').trim();
        // Strip youth team designators that bleed into club names (e.g. "Darmstadt 98A-Jun.-" -> "Darmstadt 98")
        clubName = clubName.replace(/\s*[ABCDE]-Jun\.?-?\s*$/i, '').trim();
        // Strip "U19", "U17" etc suffixes (e.g. "GundelfingenU19" -> "Gundelfingen")
        clubName = clubName.replace(/U\d{2}\s*$/i, '').trim();
        // Strip "Fr.-" suffix from women's team names (e.g. "FC Iserlohn IIFr.-" -> "FC Iserlohn II")
        clubName = clubName.replace(/Fr\.?-?\s*$/i, '').trim();

        // Dedupe by stats (prevents duplicates from nested containers)
        const key = seasonMatch[1] + '|' + gamesMatch[1] + '|' + (goalsMatch?.[1] || 0) + '|' + (assistsMatch?.[1] || 0);
        if (seen.has(key)) continue;
        seen.add(key);

        results.push({
          seasonText: seasonMatch[1],
          clubName: clubName || 'Unknown',
          // FIX: Don't store season year as league name - use null instead
          // This allows downstream code to properly identify missing league data
          leagueName: leagueName || null,
          gamesPlayed: parseInt(gamesMatch[1]) || 0,
          goals: goalsMatch ? parseInt(goalsMatch[1]) : 0,
          assists: assistsMatch ? parseInt(assistsMatch[1]) : 0,
          ageGroup: ageGroup,
          isYouth: isYouth,
          teamUrl: teamUrl
        });
      }

      return { results, debugLogs };
    }, CONFIG.debug);

    // Log debug info if any leagues were missing
    if (CONFIG.debug && seasonData.debugLogs?.length > 0) {
      console.log(`  ⚠️ ${seasonData.debugLogs.length} season(s) missing league name:`);
      seasonData.debugLogs.forEach(log => {
        console.log(`     Season ${log.season}: "${log.linkText}"`);
        console.log(`       Child divs: ${log.childDivsCount}, texts: ${JSON.stringify(log.childDivTexts)}`);
      });
    }

    const extractedSeasons = seasonData.results || seasonData;

    stats.seasons = extractedSeasons
      .map(s => ({
        ...s,
        seasonYear: parseSeasonYear(s.seasonText)
      }))
      .filter(s => s.seasonYear)
      .sort((a, b) => b.seasonYear - a.seasonYear);
      // No limit - capture FULL career history for pre-college ML training

    // Phase 2: Extract per-match minutes by expanding all season dropdowns
    // Click all MUI expand buttons inside season containers
    await page.evaluate(() => {
      const buttons = document.querySelectorAll('.MuiIconButton-root');
      buttons.forEach(btn => {
        const parent = btn.closest('.sc-v2incs-0');
        if (parent) btn.click();
      });
    });
    await page.waitForTimeout(2000); // Wait for match rows to render

    // Parse minutes from expanded match rows
    const minutesMap = await page.evaluate(() => {
      const teamLinks = document.querySelectorAll('a[href*="/team/"]');
      const result = {};

      for (const link of teamLinks) {
        const linkText = link.textContent || '';
        const seasonMatch = linkText.match(/(\d{2}\/\d{2})/);
        if (!seasonMatch) continue;

        // Walk up to season container (4 levels)
        let container = link;
        for (let i = 0; i < 4; i++) {
          if (container.parentElement) container = container.parentElement;
        }

        // Skip summary/bilanz sections
        if ((container.textContent || '').includes('Bilanz:')) continue;

        // Find the FIRST match group container (league matches only, not cup/friendlies)
        const matchGroups = container.querySelectorAll('.sc-1hqb2ll-0');
        if (matchGroups.length === 0) continue;

        const leagueGroup = matchGroups[0];
        const matchRows = leagueGroup.querySelectorAll('.sc-l5wuys-1');
        let totalMin = 0;
        for (const row of matchRows) {
          const m = (row.textContent || '').match(/(\d{1,3})'/);
          if (m) totalMin += parseInt(m[1]);
        }

        if (totalMin > 0) {
          // Use team URL as key to match with extracted seasons
          const teamUrl = link.href || '';
          result[teamUrl] = totalMin;
        }
      }
      return result;
    });

    // Merge minutes into extracted seasons
    stats.seasons.forEach(s => {
      if (s.teamUrl && minutesMap[s.teamUrl]) {
        s.minutesPlayed = minutesMap[s.teamUrl];
      }
    });

    // Debug: screenshot if enabled
    if (CONFIG.debug) {
      const debugDir = path.join(__dirname, 'debug');
      if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir);
      const safeName = url.split('/').pop();
      await page.screenshot({ path: path.join(debugDir, `stats-${safeName}.png`), fullPage: true });
    }

  } catch (error) {
    console.error(`  Error extracting stats: ${error.message}`);
  }

  return stats;
}

/**
 * Save stats to Supabase
 * @param {string} athleteId - Athlete UUID
 * @param {string} athleteName - For logging
 * @param {object} stats - Extracted stats with seasons array
 * @param {string} url - Source FuPa URL
 * @param {number|null} placementYear - Year athlete was placed (for is_pre_college flag)
 */
async function saveStats(athleteId, athleteName, stats, url, placementYear) {
  if (CONFIG.dryRun) {
    console.log(`  [DRY RUN] Would save ${stats.seasons.length} seasons for ${athleteName}`);
    return { success: true, dryRun: true };
  }

  try {
    // Delete existing season stats for this athlete
    const { error: deleteError } = await supabase
      .from('athlete_season_stats')
      .delete()
      .eq('athlete_id', athleteId);

    if (deleteError) {
      console.error(`  Delete error: ${deleteError.message}`);
    }

    // Insert new season stats (filter out Futsal + 0-GP registrations)
    const soccerSeasons = stats.seasons.filter(s => {
      const club = (s.clubName || '').toLowerCase();
      const league = (s.leagueName || '').toLowerCase();
      if (club.includes('futsal') || league.includes('futsal')) {
        console.log(`  Skipping Futsal: ${s.clubName} / ${s.leagueName}`);
        return false;
      }
      if (!s.gamesPlayed || s.gamesPlayed === 0) {
        console.log(`  Skipping 0 GP: ${s.clubName} / ${s.leagueName} (${s.seasonYear})`);
        return false;
      }
      return true;
    });

    if (soccerSeasons.length > 0) {
      const rows = soccerSeasons.map(s => {
        // Calculate is_pre_college based on placement year
        // If placement year is 2020, seasons 2020 and earlier are pre-college
        // (the fall semester starts in August, so the "20/21" season would be post-college)
        let isPreCollege = null;
        if (placementYear) {
          isPreCollege = s.seasonYear <= placementYear;
        }

        return {
          athlete_id: athleteId,
          season_year: s.seasonYear,
          club_name: s.clubName || 'Unknown',
          // FIX: Don't fall back to seasonText (which is "24/25")
          // Store null if league name couldn't be extracted
          league_name: s.leagueName || null,
          games_played: s.gamesPlayed || 0,
          goals: s.goals || 0,
          assists: s.assists || 0,
          minutes_played: s.minutesPlayed || 0,
          stats_url: url,
          is_pre_college: isPreCollege,
          age_group: s.ageGroup || null,
          is_youth: s.isYouth ?? null,
          team_url: s.teamUrl || null
        };
      });

      const { error: insertError } = await supabase
        .from('athlete_season_stats')
        .insert(rows);

      if (insertError) {
        console.error(`  Insert error: ${insertError.message}`);
        return { success: false, error: insertError.message };
      }
    }

    // Update athlete's last scraped timestamp
    const { error: updateError } = await supabase
      .from('athletes')
      .update({ stats_last_scraped_at: new Date().toISOString() })
      .eq('id', athleteId);

    if (updateError) {
      console.error(`  Update timestamp error: ${updateError.message}`);
    }

    return { success: true, seasonsInserted: stats.seasons.length };

  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Main function
 */
async function main() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  FuPa Stats Scraper (Playwright Backup)                  ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  console.log(`Config: limit=${CONFIG.limit || 'all'}, headless=${CONFIG.headless}, dryRun=${CONFIG.dryRun}, force=${CONFIG.force}\n`);

  // Fetch athletes who need stats scraped
  console.log('Fetching athletes from Supabase...');

  let query;

  // --ids-file: only scrape specific athlete IDs from a JSON file
  if (CONFIG.idsFile) {
    const idsRaw = fs.readFileSync(CONFIG.idsFile, 'utf-8');
    const ids = JSON.parse(idsRaw);
    console.log(`Loading ${ids.length} athlete IDs from ${CONFIG.idsFile}`);
    query = supabase
      .from('athletes')
      .select('id, first_name, last_name, home_statistics_url, placement_year_num')
      .in('id', ids)
      .order('last_name');
  } else {
    query = supabase
      .from('athletes')
      .select('id, first_name, last_name, home_statistics_url, placement_year_num')
      .like('home_statistics_url', '%fupa.net/player/%')
      .order('last_name');

    // --force: re-scrape all athletes (skip the stats_last_scraped_at IS NULL filter)
    if (!CONFIG.force) {
      query = query.is('stats_last_scraped_at', null);
    }
  }

  if (CONFIG.limit > 0) {
    query = query.limit(CONFIG.limit);
  }

  const { data: athletes, error } = await query;

  if (error) {
    console.error(`❌ Error fetching athletes: ${error.message}`);
    process.exit(1);
  }

  if (!athletes || athletes.length === 0) {
    console.log('✓ No athletes need stats scraped!');
    process.exit(0);
  }

  // Checkpoint/resume: skip already-processed athletes
  let checkpointId = null;
  if (fs.existsSync(CHECKPOINT_FILE)) {
    checkpointId = fs.readFileSync(CHECKPOINT_FILE, 'utf-8').trim();
    console.log(`Resuming from checkpoint: ${checkpointId}`);
  }

  // If resuming, skip athletes up to and including the checkpoint ID
  let startIdx = 0;
  if (checkpointId) {
    const idx = athletes.findIndex(a => a.id === checkpointId);
    if (idx >= 0) {
      startIdx = idx + 1;
      console.log(`Skipping ${startIdx} already-processed athletes`);
    }
  }

  console.log(`Found ${athletes.length} athletes to scrape (starting at #${startIdx + 1})\n`);

  // Launch browser
  const browser = await chromium.launch({ headless: CONFIG.headless });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
  });
  const page = await context.newPage();

  const results = [];
  const startTime = Date.now();

  for (let i = startIdx; i < athletes.length; i++) {
    const athlete = athletes[i];
    const name = `${athlete.first_name} ${athlete.last_name}`.replace(/\*/g, '');

    console.log(`[${i + 1}/${athletes.length}] ${name}`);
    console.log(`  URL: ${athlete.home_statistics_url}`);

    try {
      const stats = await extractStats(page, athlete.home_statistics_url);

      if (stats.seasons.length === 0) {
        console.log(`  ⚠️ No seasons found`);
        results.push({ athleteId: athlete.id, name, success: false, error: 'No seasons found' });
      } else {
        const saveResult = await saveStats(athlete.id, name, stats, athlete.home_statistics_url, athlete.placement_year_num);

        if (saveResult.success) {
          const preCollegeCount = athlete.placement_year_num
            ? stats.seasons.filter(s => s.seasonYear <= athlete.placement_year_num).length
            : 0;
          const placementInfo = athlete.placement_year_num
            ? ` (${preCollegeCount} pre-college, placed ${athlete.placement_year_num})`
            : '';
          console.log(`  ✅ Saved ${stats.seasons.length} seasons${placementInfo}`);
          stats.seasons.forEach(s => {
            const marker = athlete.placement_year_num && s.seasonYear <= athlete.placement_year_num ? '📚' : '🎓';
            const leagueInfo = s.leagueName ? ` (${s.leagueName})` : ' ⚠️ NO LEAGUE';
            const minInfo = s.minutesPlayed ? ` ${s.minutesPlayed}min` : '';
            console.log(`     ${marker} ${s.seasonYear}: ${s.clubName || '?'}${leagueInfo} - ${s.gamesPlayed}G ${s.goals}⚽ ${s.assists}🅰️${minInfo}`);
          });
        } else {
          console.log(`  ❌ Save failed: ${saveResult.error}`);
        }

        results.push({
          athleteId: athlete.id,
          name,
          success: saveResult.success,
          seasonsInserted: stats.seasons.length,
          seasons: stats.seasons
        });

        // Write checkpoint after successful save
        if (saveResult.success) {
          fs.writeFileSync(CHECKPOINT_FILE, athlete.id);
        }
      }
    } catch (err) {
      console.log(`  ❌ Error: ${err.message}`);
      results.push({ athleteId: athlete.id, name, success: false, error: err.message });
    }

    // Rate limiting
    if (i < athletes.length - 1) {
      await page.waitForTimeout(CONFIG.delayMs);
    }

    // Progress save every 10 athletes
    if ((i + 1) % 10 === 0) {
      const outputPath = path.join(__dirname, 'fupa-scrape-progress.json');
      fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
      console.log(`  (Progress saved: ${i + 1} athletes)\n`);
    }
  }

  await browser.close();

  // Clean up checkpoint file on successful completion
  if (fs.existsSync(CHECKPOINT_FILE)) {
    fs.unlinkSync(CHECKPOINT_FILE);
    console.log('Checkpoint file cleaned up (full run complete)');
  }

  // Save final results
  const outputPath = path.join(__dirname, 'fupa-scrape-results.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

  // Summary
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  const totalSeasons = results.reduce((sum, r) => sum + (r.seasonsInserted || 0), 0);

  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║  Summary                                                  ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log(`Total athletes: ${results.length} in ${elapsed}s`);
  console.log(`✅ Successful: ${successful}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📊 Seasons inserted: ${totalSeasons}`);
  console.log(`\nResults saved to: ${outputPath}`);
}

main().catch(console.error);
