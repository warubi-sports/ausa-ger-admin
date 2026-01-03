/**
 * College Athletics URL Lookup Script
 *
 * Searches for player profile URLs on college athletics websites.
 * Uses Google search to find direct roster profile pages.
 *
 * Usage:
 *   node college-url-lookup.js [--input athletes.json] [--output results.json] [--limit 10]
 *
 * Input: JSON array of { name, university, division, id } objects
 * Output: JSON array with { name, university, url, confidence, matches }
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
  inputFile: process.argv.find(arg => arg.startsWith('--input='))?.split('=')[1] || 'athletes-to-lookup.json',
  outputFile: process.argv.find(arg => arg.startsWith('--output='))?.split('=')[1] || 'college-results.json',
  limit: parseInt(process.argv.find(arg => arg.startsWith('--limit='))?.split('=')[1]) || 0,
  delayMs: 3000, // Rate limiting delay between searches (Google is stricter)
  headless: !process.argv.includes('--headed'),
  debug: process.argv.includes('--debug'),
};

// Common college athletics domain patterns
const ROSTER_URL_PATTERNS = [
  /\/sports\/m(?:en)?s?-soccer\/roster\//i,
  /\/sports\/w(?:omen)?s?-soccer\/roster\//i,
  /\/roster\.aspx\?rp_id=/i,
  /\/ViewArticle\.dbml\?ATCLID=/i,
  /\/team\/roster\//i,
  /\/athletics\/m(?:en)?s?-soccer\/roster\//i,
];

// Known college athletics domains
const ATHLETICS_DOMAINS = [
  'sidearmsports.com',
  'sidearmstats.com',
  'gobearcats.com',
  'scarletknights.com',
  'athletics.com',
  'njcaa.org',
  'naia.org',
];

// Clean university name for search
function cleanUniversityName(name) {
  if (!name) return '';
  return name
    .replace(/\s*(NAIA|NCAA|D1|D2|D3|NJCAA)\s*/gi, '')
    .replace(/\s*only\??\s*/gi, '')
    .replace(/\s*transfer from.*$/i, '')
    .replace(/\s*\|.*$/i, '')
    .replace(/\s*-\s*Sunrise$/i, '') // Ottawa University- Sunrise → Ottawa University
    .trim();
}

// Normalize name for matching
function normalizeForSearch(name) {
  return name
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue')
    .replace(/\*/g, '') // Remove asterisks
    .trim();
}

// Determine confidence based on URL quality and name match
function getConfidence(searchName, university, matches) {
  if (matches.length === 0) return 'LOW';

  const normalizedSearch = normalizeForSearch(searchName.toLowerCase());

  // Check for direct roster page matches
  const rosterMatches = matches.filter(m =>
    ROSTER_URL_PATTERNS.some(pattern => pattern.test(m.url))
  );

  if (rosterMatches.length === 1) return 'HIGH';
  if (rosterMatches.length > 1) return 'MEDIUM';

  // Check if any match contains the athlete's name in URL
  const nameSlug = normalizedSearch.replace(/\s+/g, '-');
  const nameMatches = matches.filter(m =>
    m.url.toLowerCase().includes(nameSlug)
  );

  if (nameMatches.length === 1) return 'HIGH';
  if (nameMatches.length > 1) return 'MEDIUM';

  return 'LOW';
}

// Determine sport based on gender (if known) or default to men's soccer
function getSportPath(athleteName, isFemale = false) {
  // Could be enhanced to check athlete gender from database
  return isFemale ? 'womens-soccer' : 'mens-soccer';
}

async function searchGoogle(page, name, university) {
  const cleanName = normalizeForSearch(name);
  // Simplified search: just name + soccer (university data is often messy)
  const searchQuery = `${cleanName} soccer`;

  try {
    // Use DuckDuckGo instead of Google (less aggressive blocking)
    await page.goto('https://duckduckgo.com/?q=' + encodeURIComponent(searchQuery), {
      waitUntil: 'networkidle',
      timeout: 30000,
    });

    // Wait for results
    await page.waitForTimeout(2000);

    // Debug: save screenshot
    if (CONFIG.debug) {
      const debugDir = path.join(__dirname, 'debug');
      if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir);
      const safeName = name.replace(/\s+/g, '_');
      await page.screenshot({ path: path.join(debugDir, `college_${safeName}.png`) });
    }

    // Extract search results
    const results = await page.evaluate(() => {
      const matches = [];
      const links = document.querySelectorAll('a[href]');

      links.forEach(link => {
        const href = link.href;
        const text = link.textContent?.trim() || '';

        // Skip Google internal links
        if (href.includes('google.com') || href.includes('accounts.google')) return;
        if (!href.startsWith('http')) return;

        // Look for roster-related URLs
        const isRosterUrl = (
          href.includes('/roster/') ||
          href.includes('/sports/') ||
          href.includes('ViewArticle.dbml') ||
          href.includes('roster.aspx')
        );

        // Look for athletics domains
        const isAthleticsDomain = (
          href.includes('athletics') ||
          href.includes('sports') ||
          href.includes('sidearmsports') ||
          href.includes('pride') ||
          href.includes('cats') ||
          href.includes('hawks') ||
          href.includes('eagles') // Common team mascots
        );

        if (isRosterUrl || isAthleticsDomain) {
          matches.push({
            url: href,
            title: text.slice(0, 100),
          });
        }
      });

      // Deduplicate by URL
      const seen = new Set();
      return matches.filter(m => {
        if (seen.has(m.url)) return false;
        seen.add(m.url);
        return true;
      }).slice(0, 10); // Limit to top 10
    });

    // Find best match
    let url = null;
    const nameSlug = normalizeForSearch(name.toLowerCase()).replace(/\s+/g, '-');

    // Priority 1: Direct roster page with athlete name in URL
    const directMatch = results.find(r =>
      r.url.toLowerCase().includes(nameSlug) &&
      ROSTER_URL_PATTERNS.some(pattern => pattern.test(r.url))
    );

    if (directMatch) {
      url = directMatch.url;
    } else {
      // Priority 2: Any roster page with athlete name
      const nameMatch = results.find(r =>
        r.url.toLowerCase().includes(nameSlug.split('-')[0]) || // First name
        r.title.toLowerCase().includes(name.split(' ')[0].toLowerCase())
      );
      if (nameMatch) {
        url = nameMatch.url;
      }
    }

    return {
      matches: results,
      matchCount: results.length,
      url,
      confidence: getConfidence(name, university, results),
      searchQuery,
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
  console.log('College Athletics URL Lookup');
  console.log('=============================\n');

  // Load input file
  const inputPath = path.join(__dirname, CONFIG.inputFile);
  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    console.log('\nGenerate input file with:');
    console.log('  node export-placed-athletes.js\n');
    console.log('Or create JSON with format:');
    console.log('  [{ "name": "First Last", "university": "School Name", "id": "uuid" }, ...]');
    process.exit(1);
  }

  const athletes = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
  const toProcess = CONFIG.limit > 0 ? athletes.slice(0, CONFIG.limit) : athletes;

  console.log(`Loaded ${athletes.length} athletes, processing ${toProcess.length}`);
  console.log(`Headless: ${CONFIG.headless}`);
  console.log(`Output: ${CONFIG.outputFile}\n`);

  // Launch browser
  const browser = await chromium.launch({ headless: CONFIG.headless });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  });
  const page = await context.newPage();

  const results = [];
  const startTime = Date.now();

  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i];
    const name = item.name || `${item.first_name} ${item.last_name}`;
    const university = item.university || item.university_committed;
    const id = item.id;

    console.log(`[${i + 1}/${toProcess.length}] Searching: ${name} @ ${university}...`);

    const result = await searchGoogle(page, name, university);

    results.push({
      name,
      university,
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

    console.log(`  ${statusEmoji} ${result.confidence} - ${result.matchCount} matches${result.url ? ` → ${result.url}` : ''}`);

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

  console.log('\n=============================');
  console.log('Summary');
  console.log('=============================');
  console.log(`Total: ${results.length} athletes in ${elapsed}s`);
  console.log(`\u2705 HIGH confidence: ${high} (auto-import ready)`);
  console.log(`\u26A0\uFE0F  MEDIUM confidence: ${medium} (needs review)`);
  console.log(`\u274C LOW confidence: ${low} (not found)`);
  if (errors > 0) console.log(`\u{1F6A8} Errors: ${errors}`);
  console.log(`\nResults saved to: ${outputPath}`);

  // Show HIGH confidence results for quick review
  if (high > 0) {
    console.log('\n--- HIGH Confidence URLs ---');
    results
      .filter(r => r.confidence === 'HIGH')
      .slice(0, 10)
      .forEach(r => {
        console.log(`${r.name}: ${r.url}`);
      });
    if (high > 10) console.log(`... and ${high - 10} more`);
  }
}

main().catch(console.error);
