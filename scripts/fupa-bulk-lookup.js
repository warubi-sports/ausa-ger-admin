/**
 * FuPa Bulk URL Lookup Script
 *
 * Searches fupa.net for player profile URLs and outputs results with confidence scores.
 *
 * Features:
 * - Umlaut normalization (ö→oe, ä→ae, ü→ue, ß→ss)
 * - Flexible name matching (handles middle names like "Bo Börge Drath" → "Bo Drath")
 * - Nickname recognition (Maximilian↔Max, Alexander↔Alex, etc.)
 * - Asterisk cleanup from database names
 * - Match prioritization: exact > contains > nickname
 *
 * Usage:
 *   node fupa-bulk-lookup.js [--input names.json] [--output results.json] [--limit 10]
 *
 * Input: JSON array of { name: string, id?: string } objects
 * Output: JSON array with { name, id, url, confidence, matchCount, matches }
 */

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const CONFIG = {
  inputFile: process.argv.find(arg => arg.startsWith('--input='))?.split('=')[1] || 'names-to-lookup.json',
  outputFile: process.argv.find(arg => arg.startsWith('--output='))?.split('=')[1] || 'fupa-results.json',
  limit: parseInt(process.argv.find(arg => arg.startsWith('--limit='))?.split('=')[1]) || 0,
  delayMs: 2000, // Rate limiting delay between searches
  headless: !process.argv.includes('--headed'),
  debug: process.argv.includes('--debug'),
};

// Umlaut conversion for search
function normalizeForSearch(name) {
  return name
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue');
}

// Common German nickname mappings
const NICKNAME_MAP = {
  'maximilian': ['max', 'maxi'],
  'alexander': ['alex'],
  'benjamin': ['ben'],
  'sebastian': ['basti', 'sebi'],
  'konstantin': ['konsti'],
  'matthias': ['matze', 'matti'],
  'johannes': ['jo', 'hannes'],
  'christopher': ['chris'],
  'christian': ['chris'],
  'frederick': ['fred', 'freddy'],
  'friedrich': ['fritz'],
  'nikolaus': ['nik', 'niko'],
  'niklas': ['nik', 'niko'],
  'michael': ['michi'],
  'andreas': ['andi'],
  'thomas': ['tom'],
  'philipp': ['phil'],
};

// Check if FuPa name matches our search name (flexible matching)
function nameMatches(searchName, fupaName) {
  const searchNorm = normalizeForSearch(searchName.toLowerCase()).replace(/\*/g, '');
  const fupaNorm = normalizeForSearch(fupaName.toLowerCase());

  // Exact match
  if (fupaNorm === searchNorm) return { match: true, type: 'exact' };

  // Check if all parts of search name are in FuPa name (handles middle names)
  // e.g., "Bo Drath" matches "Bo Börge Drath"
  const searchParts = searchNorm.split(/\s+/).filter(p => p.length > 1);
  const allPartsMatch = searchParts.every(part => fupaNorm.includes(part));
  if (allPartsMatch && searchParts.length >= 2) {
    return { match: true, type: 'contains' };
  }

  // Check nickname variations
  const searchFirst = searchParts[0];
  const searchLast = searchParts[searchParts.length - 1];

  for (const [fullName, nicknames] of Object.entries(NICKNAME_MAP)) {
    // If search uses full name, check if FuPa uses nickname
    if (searchFirst === fullName) {
      for (const nick of nicknames) {
        const nickSearch = searchNorm.replace(fullName, nick);
        if (fupaNorm === nickSearch || fupaNorm.includes(nick) && fupaNorm.includes(searchLast)) {
          return { match: true, type: 'nickname' };
        }
      }
    }
    // If search uses nickname, check if FuPa uses full name
    if (nicknames.includes(searchFirst)) {
      const fullSearch = searchNorm.replace(searchFirst, fullName);
      if (fupaNorm === fullSearch || fupaNorm.includes(fullName) && fupaNorm.includes(searchLast)) {
        return { match: true, type: 'nickname' };
      }
    }
  }

  return { match: false, type: null };
}

// Determine confidence based on match count and name match quality
function getConfidence(searchName, matches) {
  if (matches.length === 0) return 'LOW';
  if (matches.length === 1) return 'HIGH';

  // Check for matches using flexible matching
  const flexMatches = matches.filter(m => nameMatches(searchName, m.name).match);

  if (flexMatches.length === 1) return 'HIGH';
  if (flexMatches.length > 1) return 'MEDIUM';

  // Check if any has a profile URL (clickable) - if only one, it's likely the right one
  const withUrls = matches.filter(m => m.url);
  if (withUrls.length === 1) return 'MEDIUM';

  return 'LOW';
}

async function searchFuPa(page, name) {
  // Clean name: remove asterisks, normalize umlauts
  const cleanName = name.replace(/\*/g, '').trim();
  const searchName = normalizeForSearch(cleanName);

  try {
    // Navigate to search page
    await page.goto('https://www.fupa.net/search', { waitUntil: 'networkidle' });

    // Handle cookie consent if present - FuPa uses consentmanager.net
    try {
      await page.waitForTimeout(1500); // Let dialog fully render

      // The accept button is an <a> tag with class "cmpboxbtnyes"
      const clicked = await page.evaluate(() => {
        const acceptBtn = document.querySelector('.cmpboxbtnyes, #cmpwelcomebtnyes a');
        if (acceptBtn) {
          acceptBtn.click();
          return true;
        }
        return false;
      });

      if (clicked) {
        await page.waitForTimeout(1500); // Wait for dialog to close
      }
    } catch (e) {
      console.log(`  [DEBUG] Cookie consent error: ${e.message}`);
    }

    // Type in the search box
    const searchInput = await page.locator('input[placeholder*="Suche"], input[type="text"]').first();
    await searchInput.fill(searchName);

    // Trigger search by pressing Enter or wait for live results
    await searchInput.press('Enter');

    // Wait for search results to load
    await page.waitForTimeout(2500);

    // Debug: save screenshot and HTML
    if (CONFIG.debug) {
      const debugDir = path.join(__dirname, 'debug');
      if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir);
      const safeName = name.replace(/\s+/g, '_');
      await page.screenshot({ path: path.join(debugDir, `${safeName}.png`) });
      const html = await page.content();
      fs.writeFileSync(path.join(debugDir, `${safeName}.html`), html);
      console.log(`  [DEBUG] Saved screenshot and HTML to debug/${safeName}.*`);

      // Log what elements we find
      const debugInfo = await page.evaluate(() => {
        const allLinks = document.querySelectorAll('a');
        const playerLinks = document.querySelectorAll('a[href*="/player/"]');
        return {
          totalLinks: allLinks.length,
          playerLinks: playerLinks.length,
          bodyText: document.body?.innerText?.slice(0, 500),
        };
      });
      console.log(`  [DEBUG] Total links: ${debugInfo.totalLinks}, Player links: ${debugInfo.playerLinks}`);
      console.log(`  [DEBUG] Page text preview: ${debugInfo.bodyText?.slice(0, 200)}...`);
    }

    // Get search results - parse unique player entries
    const results = await page.evaluate(() => {
      const matches = [];
      const seen = new Set();

      // The search results are in divs containing player name and club
      // Each result row contains the player name in a specific div class
      const searchResults = document.querySelectorAll('[class*="sc-v2incs"]');

      searchResults.forEach(el => {
        const text = el.textContent?.trim();
        // Skip empty or UI elements
        if (!text || text.length < 2) return;

        // Skip UI elements and non-names
        const skipTexts = ['Filter', 'Spieler', 'Teams', 'Ligen/Turniere', 'Region',
                          'Schiedsrichter', 'News', 'Suchergebnisse', 'Anmelden', 'Home',
                          'live', 'Spiele', 'Ligen', 'Suche', 'ohne Verein'];
        if (skipTexts.includes(text)) return;

        // Skip error/info messages
        if (text.includes('Suchergebnisse gefunden') || text.includes('keine ')) return;

        // Skip club names (typically contain special chars or are in club format)
        // Club names are usually: FC, SV, TSV, 1. FC, VfB, etc.
        if (/^(FC|SV|SG|TSV|TuS|VfB|VfL|VfR|SpVgg|SSV|FSV|MTV|DJK|SC|BSV|Borussia|1\.|Rot-Wei)/i.test(text)) return;

        // Must look like a person name (at least 2 parts with capital letters)
        if (!/^[A-ZÄÖÜ][a-zäöüß]+(-[A-ZÄÖÜ])?/.test(text)) return;

        // Find parent row to get club info
        const row = el.closest('[class*="sc-ajygix"]') || el.parentElement?.parentElement;
        let club = '';
        if (row) {
          const clubEl = row.querySelector('[class*="hudpXq"], [class*="ePLRKY"]');
          club = clubEl?.textContent?.trim() || '';
        }

        const key = `${text}|${club}`;
        if (!seen.has(key)) {
          seen.add(key);
          matches.push({ name: text, club: club });
        }
      });

      return matches;
    });

    // Find best match and click to get URL
    let url = null;

    // Find matches using flexible matching (exact, contains, nickname)
    const flexMatches = results
      .map(r => ({ ...r, matchInfo: nameMatches(cleanName, r.name) }))
      .filter(r => r.matchInfo.match)
      .sort((a, b) => {
        // Prioritize: exact > contains > nickname
        const priority = { 'exact': 0, 'contains': 1, 'nickname': 2 };
        return (priority[a.matchInfo.type] || 3) - (priority[b.matchInfo.type] || 3);
      });

    // If we have flexible match(es), try to click the best one
    if (flexMatches.length > 0) {
      const targetName = flexMatches[0].name;
      const targetClub = flexMatches[0].club;

      try {
        // Use Playwright locator to find and click the result
        // Look for the row containing the exact name
        const resultRow = page.locator(`text="${targetName}"`).first();
        await resultRow.click({ timeout: 3000 });

        // Wait for navigation to player profile
        await page.waitForURL(/\/player\//, { timeout: 5000 });
        url = page.url();
        flexMatches[0].url = url;
      } catch (e) {
        if (CONFIG.debug) console.log(`  [DEBUG] Click/nav error: ${e.message}`);
      }
    }

    return {
      matches: results,
      matchCount: results.length,
      url,
      confidence: getConfidence(cleanName, results),
    };

  } catch (error) {
    console.error(`  Error searching for ${name}: ${error.message}`);
    return {
      matches: [],
      matchCount: 0,
      url: null,
      confidence: 'ERROR',
      error: error.message,
    };
  }
}

async function main() {
  console.log('FuPa Bulk URL Lookup');
  console.log('====================\n');

  // Load input file
  const inputPath = path.join(__dirname, CONFIG.inputFile);
  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    console.log('\nCreate a JSON file with format: [{ "name": "First Last", "id": "optional-id" }, ...]');
    process.exit(1);
  }

  const names = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
  const toProcess = CONFIG.limit > 0 ? names.slice(0, CONFIG.limit) : names;

  console.log(`Loaded ${names.length} names, processing ${toProcess.length}`);
  console.log(`Headless: ${CONFIG.headless}`);
  console.log(`Output: ${CONFIG.outputFile}\n`);

  // Launch browser
  const browser = await chromium.launch({ headless: CONFIG.headless });
  const context = await browser.newContext();
  const page = await context.newPage();

  const results = [];
  const startTime = Date.now();

  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i];
    const name = typeof item === 'string' ? item : item.name;
    const id = typeof item === 'string' ? null : item.id;

    console.log(`[${i + 1}/${toProcess.length}] Searching: ${name}...`);

    const result = await searchFuPa(page, name);

    results.push({
      name,
      id,
      ...result,
    });

    // Log result
    const statusEmoji = {
      'HIGH': '\u2705',
      'MEDIUM': '\u26A0\uFE0F',
      'LOW': '\u274C',
      'ERROR': '\u{1F6A8}',
    }[result.confidence];

    console.log(`  ${statusEmoji} ${result.confidence} - ${result.matchCount} matches${result.url ? ` - ${result.url}` : ''}`);

    // Rate limiting delay
    if (i < toProcess.length - 1) {
      await page.waitForTimeout(CONFIG.delayMs);
    }

    // Save progress every 10 items
    if ((i + 1) % 10 === 0) {
      const outputPath = path.join(__dirname, CONFIG.outputFile);
      fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
      console.log(`  (Progress saved: ${i + 1} items)\n`);
    }
  }

  await browser.close();

  // Save final results
  const outputPath = path.join(__dirname, CONFIG.outputFile);
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

  // Summary
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const high = results.filter(r => r.confidence === 'HIGH').length;
  const medium = results.filter(r => r.confidence === 'MEDIUM').length;
  const low = results.filter(r => r.confidence === 'LOW').length;
  const errors = results.filter(r => r.confidence === 'ERROR').length;

  console.log('\n====================');
  console.log('Summary');
  console.log('====================');
  console.log(`Total: ${results.length} names in ${elapsed}s`);
  console.log(`\u2705 HIGH confidence: ${high} (auto-import ready)`);
  console.log(`\u26A0\uFE0F  MEDIUM confidence: ${medium} (needs review)`);
  console.log(`\u274C LOW confidence: ${low} (not found)`);
  if (errors > 0) console.log(`\u{1F6A8} Errors: ${errors}`);
  console.log(`\nResults saved to: ${outputPath}`);
}

main().catch(console.error);
