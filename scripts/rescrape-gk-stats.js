/**
 * GK Stats Re-scraper
 *
 * Targeted script to fill missing goalkeeper stats (saves, GAA, shutouts, save%)
 * for GKs who already have college_season_stats records but lack GK columns.
 *
 * Usage:
 *   node scripts/rescrape-gk-stats.js [--limit=5] [--headed] [--debug] [--dry-run]
 */

import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';

const CONFIG = {
  limit: parseInt(process.argv.find(a => a.startsWith('--limit='))?.split('=')[1]) || 0,
  headed: process.argv.includes('--headed'),
  debug: process.argv.includes('--debug'),
  dryRun: process.argv.includes('--dry-run'),
  delayMs: 3000,
};

const SUPABASE_URL = 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_KEY) { console.error('Set SUPABASE_SERVICE_KEY or SUPABASE_SERVICE_ROLE_KEY'); process.exit(1); }
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

function log(...args) { console.log(`[${new Date().toISOString().slice(11,19)}]`, ...args); }
function debug(...args) { if (CONFIG.debug) log('[DEBUG]', ...args); }

// ─── Fetch GKs with missing stats ─────────────────────────────────

async function getGKsToScrape() {
  // Get all GKs with college stats but missing saves AND gaa
  const { data, error } = await supabase.rpc('get_gks_missing_stats');
  if (error) {
    // Fallback: raw query
    const { data: raw, error: err2 } = await supabase
      .from('athletes')
      .select('id, first_name, last_name, position_primary, college_statistics_url')
      .eq('position_primary', 'GK')
      .is('deleted_at', null)
      .not('college_statistics_url', 'is', null);
    if (err2) throw err2;

    // Filter to those with college stats missing GK data
    const result = [];
    for (const a of raw) {
      const { data: stats } = await supabase
        .from('college_season_stats')
        .select('id, season_year, games_played, saves, goals_against_avg')
        .eq('athlete_id', a.id)
        .order('season_year');
      if (!stats || stats.length === 0) continue;
      const hasSaves = stats.some(s => s.saves !== null);
      const hasGaa = stats.some(s => s.goals_against_avg !== null);
      if (hasSaves && hasGaa) continue; // Already has GK data
      result.push({
        ...a,
        name: `${a.first_name} ${a.last_name}`,
        seasons: stats,
      });
    }
    return result;
  }
  return data;
}

// ─── Parse GK stats from page ─────────────────────────────────────

async function extractGKStats(page, url) {
  const isSidearm = /\/roster\//.test(url);
  const isPresto = /\/bios\//.test(url) || /prestosports/.test(url) || /nwacsports/.test(url);

  if (isSidearm) return extractSidearmGK(page);
  if (isPresto) return extractPrestoGK(page);
  // Try both
  let result = await extractSidearmGK(page);
  if (!result.length) result = await extractPrestoGK(page);
  return result;
}

async function extractSidearmGK(page) {
  // Click Stats tab
  try {
    const statsTab = page.locator('a, button').filter({ hasText: /^Stats$/i }).first();
    if (await statsTab.isVisible({ timeout: 3000 })) {
      await statsTab.click();
      await page.waitForTimeout(1500);
    }
  } catch { /* Stats might already be visible */ }

  // Try Goalkeeping subtab first (SIDEARM often separates GK from field player stats)
  try {
    const gkTab = page.locator('a, button, li').filter({ hasText: /goalkeep|gk stats/i }).first();
    if (await gkTab.isVisible({ timeout: 2000 })) {
      await gkTab.click();
      await page.waitForTimeout(1000);
    }
  } catch { /* no GK subtab */ }

  // Try Career subtab
  try {
    const careerTab = page.locator('a, button, li').filter({ hasText: /^Career$/i }).first();
    if (await careerTab.isVisible({ timeout: 2000 })) {
      await careerTab.click();
      await page.waitForTimeout(1000);
    }
  } catch { /* no career subtab */ }

  // Extract all stat tables from the page (shared logic for both platforms)
  return extractGKFromTables(page);
}

async function extractPrestoGK(page) {
  return extractGKFromTables(page);
}

async function extractGKFromTables(page) {
  return page.evaluate(() => {
    const results = [];
    const tables = document.querySelectorAll('table');

    for (const table of tables) {
      const headerRow = table.querySelector('thead tr, tr:first-child');
      if (!headerRow) continue;

      const headers = Array.from(headerRow.querySelectorAll('th, td')).map(c =>
        c.textContent?.trim()?.toUpperCase() || ''
      );

      // Skip game-log tables (have DATE, OPPONENT columns)
      if (headers.includes('DATE') || headers.includes('OPPONENT') || headers.includes('OPP')) continue;

      // Map header indices - flexible matching
      const colMap = {};
      headers.forEach((h, i) => {
        if (/^(SEASON|YEAR)$/.test(h)) colMap.season = i;
        if (h === 'GP') colMap.gp = i;
        if (h === 'GS') colMap.gs = i;
        if (/^(MIN|MINUTES)$/.test(h)) colMap.min = i;
        if (/^(SV|SAVES)$/.test(h)) colMap.sv = i;
        if (h === 'GA') colMap.ga = i;
        if (h === 'GAA') colMap.gaa = i;
        if (/^(SO|SHO|SHUTOUTS)$/.test(h)) colMap.so = i;
        if (/^(SV%|SVPCT|SAVE%|PCT)$/.test(h)) colMap.svpct = i;
      });

      // Need at least one GK-specific column + GP
      const hasGKCols = colMap.sv !== undefined || colMap.ga !== undefined ||
                        colMap.gaa !== undefined || colMap.so !== undefined;
      if (!hasGKCols || colMap.gp === undefined) continue;

      // Also check section header above table for "Goalkeeping" context
      const prevSibling = table.previousElementSibling;
      const sectionText = prevSibling?.textContent?.toUpperCase() || '';
      const isGKSection = /GOALKEEP|GK STAT/i.test(sectionText);

      const rows = table.querySelectorAll('tbody tr, tfoot tr, tr:not(:first-child)');
      for (const tr of rows) {
        const cells = Array.from(tr.querySelectorAll('td, th')).map(c => c.textContent?.trim() || '');
        if (!cells[0]) continue;

        const gp = parseInt(cells[colMap.gp]) || 0;
        if (gp === 0) continue;

        const firstCell = cells[colMap.season !== undefined ? colMap.season : 0]?.toLowerCase() || '';
        const isTotals = /^(total|totals|career)/.test(firstCell);

        // Skip individual game rows (dates like "Sep 6", "10/15")
        if (!isTotals && /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}\/)/i.test(firstCell)) continue;

        // Parse season year: "2024", "2024-25", "Fall 2024", "Fr. (2024)"
        let seasonYear = null;
        if (!isTotals) {
          const yearMatch = firstCell.match(/(\d{4})/);
          if (yearMatch) seasonYear = parseInt(yearMatch[1]);
        }

        // Parse minutes - handle "1332:45" format
        let minutes = null;
        if (colMap.min !== undefined) {
          const minText = cells[colMap.min] || '';
          minutes = minText.includes(':') ? parseInt(minText.split(':')[0]) || 0 : parseInt(minText) || null;
        }

        results.push({
          seasonYear,
          isTotals,
          seasonText: cells[colMap.season !== undefined ? colMap.season : 0],
          gp,
          gs: colMap.gs !== undefined ? parseInt(cells[colMap.gs]) || 0 : null,
          minutes,
          saves: colMap.sv !== undefined ? parseInt(cells[colMap.sv]) || 0 : null,
          goalsAgainst: colMap.ga !== undefined ? parseInt(cells[colMap.ga]) || 0 : null,
          gaa: colMap.gaa !== undefined ? parseFloat(cells[colMap.gaa]) || null : null,
          shutouts: colMap.so !== undefined ? parseInt(cells[colMap.so]) || 0 : null,
          savePct: colMap.svpct !== undefined ? parseFloat(cells[colMap.svpct]) || null : null,
        });
      }

      if (results.length > 0) break; // Found GK table
    }

    return results;
  });
}

// ─── Match scraped seasons to DB records ──────────────────────────

function matchSeasons(dbSeasons, scrapedSeasons) {
  const updates = [];
  const scraped = scrapedSeasons.filter(s => !s.isTotals && s.seasonYear);

  for (const dbSeason of dbSeasons) {
    // Match by season year
    let match = scraped.find(s => s.seasonYear === dbSeason.season_year);

    // Try year-1 match (common off-by-one in season parsing: "2024-25" → 2024 vs 2025)
    if (!match) match = scraped.find(s => s.seasonYear === dbSeason.season_year - 1);
    if (!match) match = scraped.find(s => s.seasonYear === dbSeason.season_year + 1);

    // Match by GP as fallback
    if (!match) match = scraped.find(s => s.gp === dbSeason.games_played);

    if (match && (match.saves !== null || match.gaa !== null || match.shutouts !== null)) {
      updates.push({
        dbId: dbSeason.id,
        seasonYear: dbSeason.season_year,
        saves: match.saves,
        goalsAgainst: match.goalsAgainst,
        gaa: match.gaa,
        shutouts: match.shutouts,
        savePct: match.savePct,
        minutes: match.minutes,
      });
    }
  }

  // If no per-season match but we have career totals and only 1 DB season
  if (updates.length === 0 && dbSeasons.length === 1) {
    const career = scrapedSeasons.find(s => s.isTotals);
    if (career && (career.saves !== null || career.gaa !== null)) {
      updates.push({
        dbId: dbSeasons[0].id,
        seasonYear: dbSeasons[0].season_year,
        saves: career.saves,
        goalsAgainst: career.goalsAgainst,
        gaa: career.gaa,
        shutouts: career.shutouts,
        savePct: career.savePct,
        minutes: career.minutes,
      });
    }
  }

  return updates;
}

// ─── Main ─────────────────────────────────────────────────────────

async function main() {
  log('Fetching GKs with missing stats...');
  const gks = await getGKsToScrape();
  const toProcess = CONFIG.limit ? gks.slice(0, CONFIG.limit) : gks;
  log(`Found ${gks.length} GKs missing saves/GAA. Processing ${toProcess.length}.`);

  if (toProcess.length === 0) { log('Nothing to do.'); return; }

  const browser = await chromium.launch({ headless: !CONFIG.headed });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  });

  let updated = 0, failed = 0, noData = 0;

  for (let i = 0; i < toProcess.length; i++) {
    const gk = toProcess[i];
    const url = gk.college_statistics_url;
    log(`[${i + 1}/${toProcess.length}] ${gk.name} - ${url}`);

    if (!url) { log('  No URL, skipping'); failed++; continue; }

    try {
      const page = await context.newPage();

      // Dismiss cookie banners
      page.on('dialog', dialog => dialog.dismiss().catch(() => {}));

      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);

      // Try to dismiss cookie popups
      try {
        const cookieBtn = page.locator('button, a').filter({ hasText: /accept|agree|got it|close/i }).first();
        if (await cookieBtn.isVisible({ timeout: 1000 })) await cookieBtn.click();
      } catch { /* no cookie popup */ }

      // Press Escape to dismiss any overlays
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);

      const scraped = await extractGKStats(page, url);
      debug(`  Scraped ${scraped.length} rows:`, scraped.map(s => `${s.seasonText}: SV=${s.saves} GAA=${s.gaa} SO=${s.shutouts}`));

      if (scraped.length === 0) {
        log(`  No GK stats found on page`);
        noData++;
        await page.close();
        await new Promise(r => setTimeout(r, CONFIG.delayMs));
        continue;
      }

      // Get DB seasons for this athlete
      const { data: dbSeasons } = await supabase
        .from('college_season_stats')
        .select('id, season_year, games_played, saves, goals_against_avg')
        .eq('athlete_id', gk.id)
        .order('season_year');

      const updates = matchSeasons(dbSeasons, scraped);

      if (updates.length === 0) {
        log(`  GK stats found but couldn't match to DB seasons`);
        debug(`  DB seasons: ${dbSeasons.map(s => `${s.season_year}(GP=${s.games_played})`).join(', ')}`);
        debug(`  Scraped: ${scraped.filter(s => !s.isTotals).map(s => `${s.seasonYear}(GP=${s.gp})`).join(', ')}`);
        noData++;
        await page.close();
        await new Promise(r => setTimeout(r, CONFIG.delayMs));
        continue;
      }

      for (const u of updates) {
        log(`  Season ${u.seasonYear}: saves=${u.saves}, GA=${u.goalsAgainst}, GAA=${u.gaa}, SO=${u.shutouts}, SV%=${u.savePct}`);

        if (!CONFIG.dryRun) {
          const updateData = {};
          if (u.saves !== null) updateData.saves = u.saves;
          if (u.goalsAgainst !== null) updateData.goals_against = u.goalsAgainst;
          if (u.gaa !== null) updateData.goals_against_avg = u.gaa;
          if (u.shutouts !== null) updateData.shutouts = u.shutouts;
          if (u.savePct !== null) updateData.save_percentage = u.savePct;
          if (u.minutes !== null) updateData.minutes_played = u.minutes;

          const { error } = await supabase
            .from('college_season_stats')
            .update(updateData)
            .eq('id', u.dbId);

          if (error) {
            log(`  ERROR updating: ${error.message}`);
            failed++;
          } else {
            updated++;
          }
        } else {
          log(`  [DRY RUN] Would update`);
          updated++;
        }
      }

      await page.close();
    } catch (err) {
      log(`  ERROR: ${err.message}`);
      failed++;
    }

    await new Promise(r => setTimeout(r, CONFIG.delayMs));
  }

  await browser.close();

  log('');
  log('=== RESULTS ===');
  log(`Updated: ${updated} season records`);
  log(`No GK data found: ${noData}`);
  log(`Failed: ${failed}`);
  if (CONFIG.dryRun) log('(DRY RUN - no DB changes made)');
}

main().catch(err => { console.error('Fatal:', err); process.exit(1); });
