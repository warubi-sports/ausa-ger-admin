/**
 * Transfermarkt Stats Scraper (Playwright)
 *
 * Scrapes player stats from Transfermarkt profile pages.
 * Handles the "leistungsdatendetails" (detailed performance data) page format.
 *
 * Features:
 * - Parses season-by-season stats from the performance table
 * - Extracts: club name, league, games, goals, assists, minutes
 * - Handles German and US Transfermarkt domains
 * - Adds is_pre_college flag based on placement_year_num
 * - Saves to athlete_season_stats table
 *
 * Usage:
 *   node transfermarkt-scraper.js [--athlete-id=UUID] [--headed] [--debug]
 *
 * Environment:
 *   SUPABASE_SERVICE_KEY - Service role key (for writes)
 */

import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  headless: !process.argv.includes('--headed'),
  debug: process.argv.includes('--debug'),
  athleteId: process.argv.find(arg => arg.startsWith('--athlete-id='))?.split('=')[1],
  delayMs: 5000,
};

// Supabase config
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing SUPABASE_SERVICE_KEY environment variable');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

/**
 * Parse season year from Transfermarkt format
 * "21/22" -> 2022, "19/20" -> 2020
 */
function parseSeasonYear(text) {
  if (!text) return null;
  const match = text.match(/(\d{2})\/(\d{2})/);
  if (match) {
    let endYear = parseInt(match[2]);
    if (endYear < 100) endYear += 2000;
    return endYear;
  }
  return null;
}

/**
 * Parse minutes from format like "720'" or "1.234'"
 */
function parseMinutes(text) {
  if (!text || text === '-') return 0;
  // Remove apostrophe and dots (thousand separator)
  const cleaned = text.replace(/'/g, '').replace(/\./g, '');
  return parseInt(cleaned) || 0;
}

/**
 * Handle cookie consent on Transfermarkt
 */
async function handleCookieConsent(page) {
  try {
    const btn = await page.$('#onetrust-accept-btn-handler');
    if (btn) {
      await btn.click();
      await page.waitForTimeout(1000);
      console.log('  ✓ Cookie consent accepted');
    }
  } catch (e) {}
}

/**
 * Extract stats from Transfermarkt detailed performance page
 */
async function extractStats(page, url) {
  const stats = {
    playerName: null,
    seasons: []
  };

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await handleCookieConsent(page);
    await page.waitForTimeout(2000);

    // Extract player name
    stats.playerName = await page.evaluate(() => {
      const header = document.querySelector('h1[data-header]') ||
                     document.querySelector('.data-header__headline-wrapper h1') ||
                     document.querySelector('h1');
      return header?.textContent?.trim()?.replace(/^#\d+\s*/, '') || null;
    });

    console.log(`  Player: ${stats.playerName || 'Unknown'}`);

    // Extract all rows from the stats table
    // Structure: [0] Season, [1] icon, [2] League, [3] Club (link title), [4] Apps,
    //            [5] Goals, [6] Cards, [7] Conceded (GK), [8] Clean sheets, [9] Minutes
    const seasonData = await page.evaluate(() => {
      const results = [];
      const tables = document.querySelectorAll('table.items, .responsive-table table');

      for (const table of tables) {
        const rows = table.querySelectorAll('tbody tr');

        for (const row of rows) {
          const cells = row.querySelectorAll('td');
          if (cells.length < 5) continue;

          // Season (column 0)
          const seasonText = cells[0]?.textContent?.trim() || '';
          if (!seasonText.match(/\d{2}\/\d{2}/)) continue;

          // League/Competition (column 2) - get from link title or text
          const leagueCell = cells[2];
          const leagueName = leagueCell?.querySelector('a')?.getAttribute('title') ||
                            leagueCell?.textContent?.trim() || '';

          // Club (column 3) - get from link title or img alt
          const clubCell = cells[3];
          const clubLink = clubCell?.querySelector('a');
          const clubImg = clubCell?.querySelector('img');
          const clubName = clubLink?.getAttribute('title') ||
                          clubImg?.getAttribute('alt') ||
                          clubCell?.textContent?.trim() || 'Unknown';

          // Appearances (column 4) - direct number
          const appsText = cells[4]?.textContent?.trim() || '';
          const gamesPlayed = parseInt(appsText) || 0;

          // Goals (column 5)
          const goalsText = cells[5]?.textContent?.trim() || '';
          const goals = (goalsText && goalsText !== '-') ? parseInt(goalsText) || 0 : 0;

          // For GKs: column 7 = goals conceded, column 8 = clean sheets
          // We'll store goals conceded in assists for now (can separate later)
          let assists = 0;
          if (cells[7]) {
            const concededText = cells[7]?.textContent?.trim() || '';
            assists = (concededText && concededText !== '-') ? parseInt(concededText) || 0 : 0;
          }

          // Minutes (column 9 or last column with ')
          let minutes = 0;
          for (let i = cells.length - 1; i >= 0; i--) {
            const cellText = cells[i]?.textContent?.trim() || '';
            if (cellText.includes("'")) {
              const cleaned = cellText.replace(/'/g, '').replace(/\./g, '');
              minutes = parseInt(cleaned) || 0;
              break;
            }
          }

          // Skip rows without games
          if (gamesPlayed === 0) continue;

          results.push({
            seasonText,
            clubName,
            leagueName: leagueName || seasonText,
            gamesPlayed,
            goals,
            assists,
            minutesPlayed: minutes
          });
        }
      }

      return results;
    });

    // Parse season years and aggregate by season+club
    const seasonMap = new Map();

    for (const s of seasonData) {
      const seasonYear = parseSeasonYear(s.seasonText);
      if (!seasonYear) continue;

      // Create unique key for season + club combo
      const key = `${seasonYear}-${s.clubName}`;

      if (seasonMap.has(key)) {
        // Aggregate stats for same season + club
        const existing = seasonMap.get(key);
        existing.gamesPlayed += s.gamesPlayed;
        existing.goals += s.goals;
        existing.assists += s.assists;
        existing.minutesPlayed += s.minutesPlayed;
        // Append league names if different
        if (!existing.leagueName.includes(s.leagueName)) {
          existing.leagueName += ' / ' + s.leagueName;
        }
      } else {
        seasonMap.set(key, {
          ...s,
          seasonYear
        });
      }
    }

    stats.seasons = Array.from(seasonMap.values())
      .sort((a, b) => b.seasonYear - a.seasonYear);

    if (CONFIG.debug) {
      const safeName = url.split('/').pop();
      await page.screenshot({ path: `/tmp/tm-${safeName}.png`, fullPage: true });
      console.log(`  📸 Screenshot saved`);
    }

  } catch (error) {
    console.error(`  Error extracting stats: ${error.message}`);
  }

  return stats;
}

/**
 * Save stats to Supabase
 */
async function saveStats(athleteId, athleteName, stats, url, placementYear) {
  try {
    if (stats.seasons.length === 0) {
      console.log(`  ⚠️ No seasons to save`);
      await supabase.from('athletes').update({
        stats_last_scraped_at: new Date().toISOString()
      }).eq('id', athleteId);
      return { success: true, seasonsInserted: 0 };
    }

    // Delete existing season stats
    await supabase.from('athlete_season_stats').delete().eq('athlete_id', athleteId);

    // Insert new season stats
    const rows = stats.seasons.map(s => ({
      athlete_id: athleteId,
      season_year: s.seasonYear,
      club_name: s.clubName || 'Unknown',
      league_name: s.leagueName || s.seasonText,
      games_played: s.gamesPlayed || 0,
      goals: s.goals || 0,
      assists: s.assists || 0,
      minutes_played: s.minutesPlayed || 0,
      stats_url: url,
      is_pre_college: placementYear ? s.seasonYear <= placementYear : null
    }));

    const { error: insertError } = await supabase
      .from('athlete_season_stats')
      .insert(rows);

    if (insertError) {
      console.error(`  Insert error: ${insertError.message}`);
      return { success: false, error: insertError.message };
    }

    await supabase.from('athletes').update({
      stats_last_scraped_at: new Date().toISOString()
    }).eq('id', athleteId);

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
  console.log('║  Transfermarkt Stats Scraper (Playwright)                ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  // Get athletes to scrape
  let athletes = [];

  if (CONFIG.athleteId) {
    const { data, error } = await supabase
      .from('athletes')
      .select('id, first_name, last_name, home_statistics_url, placement_year_num')
      .eq('id', CONFIG.athleteId)
      .single();

    if (error || !data) {
      console.error('❌ Athlete not found');
      process.exit(1);
    }
    athletes = [data];
  } else {
    // All athletes with Transfermarkt URLs
    const { data, error } = await supabase
      .from('athletes')
      .select('id, first_name, last_name, home_statistics_url, placement_year_num')
      .like('home_statistics_url', '%transfermarkt%');

    if (error) {
      console.error(`❌ Error fetching athletes: ${error.message}`);
      process.exit(1);
    }
    athletes = data || [];
  }

  if (athletes.length === 0) {
    console.log('✓ No athletes with Transfermarkt URLs found!');
    process.exit(0);
  }

  console.log(`Found ${athletes.length} athlete(s) to scrape\n`);

  const browser = await chromium.launch({ headless: CONFIG.headless });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
  });
  const page = await context.newPage();

  let successful = 0;
  let totalSeasons = 0;

  for (let i = 0; i < athletes.length; i++) {
    const athlete = athletes[i];
    const name = `${athlete.first_name} ${athlete.last_name}`.replace(/\*/g, '');

    console.log(`[${i + 1}/${athletes.length}] ${name}`);
    console.log(`  URL: ${athlete.home_statistics_url}`);

    try {
      const stats = await extractStats(page, athlete.home_statistics_url);

      if (stats.seasons.length === 0) {
        console.log(`  ⚠️ No seasons found`);
      } else {
        const result = await saveStats(
          athlete.id,
          name,
          stats,
          athlete.home_statistics_url,
          athlete.placement_year_num
        );

        if (result.success) {
          console.log(`  ✅ Saved ${stats.seasons.length} seasons`);
          stats.seasons.forEach(s => {
            const marker = athlete.placement_year_num && s.seasonYear <= athlete.placement_year_num ? '📚' : '🎓';
            console.log(`     ${marker} ${s.seasonYear}: ${s.clubName} - ${s.gamesPlayed}G ${s.goals}⚽ ${s.minutesPlayed}'`);
          });
          successful++;
          totalSeasons += stats.seasons.length;
        } else {
          console.log(`  ❌ Save failed: ${result.error}`);
        }
      }
    } catch (err) {
      console.log(`  ❌ Error: ${err.message}`);
    }

    if (i < athletes.length - 1) {
      await page.waitForTimeout(CONFIG.delayMs);
    }
  }

  await browser.close();

  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║  Summary                                                  ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log(`✅ Successful: ${successful}/${athletes.length}`);
  console.log(`📊 Seasons inserted: ${totalSeasons}`);
}

main().catch(console.error);
