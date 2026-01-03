/**
 * College Athletics URL Lookup Script V2
 *
 * SIMPLIFIED SEARCH: Just "[Name] soccer" to find college profiles
 * regardless of which school they're at (handles transfers better)
 *
 * Usage:
 *   node college-url-lookup-v2.js [--input athletes.json] [--output results.json] [--limit 10]
 */

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG = {
  inputFile: process.argv.find(arg => arg.startsWith('--input='))?.split('=')[1] || 'athletes-retry.json',
  outputFile: process.argv.find(arg => arg.startsWith('--output='))?.split('=')[1] || 'college-results-v2.json',
  limit: parseInt(process.argv.find(arg => arg.startsWith('--limit='))?.split('=')[1]) || 0,
  delayMs: 2500,
  headless: !process.argv.includes('--headed'),
  debug: process.argv.includes('--debug'),
};

// College athletics URL patterns
const ROSTER_URL_PATTERNS = [
  /\/sports\/m(?:en)?s?-soccer\/roster\//i,
  /\/sports\/w(?:omen)?s?-soccer\/roster\//i,
  /\/roster\.aspx\?rp_id=/i,
  /\/roster\/[a-z-]+\/\d+/i,
  /prestosports\.com.*roster/i,
  /sidearmsports\.com.*roster/i,
];

// Known college athletics domains
const ATHLETICS_DOMAINS = [
  'athletics', 'sports', 'sidearmsports', 'prestosports',
  'gobraves', 'gopanthers', 'golions', 'goeagles', 'gohawks',
  'gobulldogs', 'goknights', 'crusaders', 'warriors', 'tigers',
  'mustangs', 'broncos', 'jaguars', 'wolves', 'bears', 'falcons'
];

function normalizeForSearch(name) {
  return name
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue')
    .replace(/[*]/g, '')
    .trim();
}

function getConfidence(name, matches) {
  if (matches.length === 0) return 'LOW';

  const normalizedName = normalizeForSearch(name.toLowerCase());
  const nameParts = normalizedName.split(' ');
  const firstName = nameParts[0];
  const lastName = nameParts[nameParts.length - 1];

  // Check for direct roster page with name in URL
  const directMatches = matches.filter(m => {
    const urlLower = m.url.toLowerCase();
    const hasName = urlLower.includes(lastName) || urlLower.includes(firstName);
    const isRoster = ROSTER_URL_PATTERNS.some(p => p.test(m.url));
    return hasName && isRoster;
  });

  if (directMatches.length === 1) return 'HIGH';
  if (directMatches.length > 1) return 'MEDIUM';

  // Check title matches
  const titleMatches = matches.filter(m => {
    const titleLower = (m.title || '').toLowerCase();
    return titleLower.includes(lastName) && titleLower.includes('soccer');
  });

  if (titleMatches.length === 1) return 'HIGH';
  if (titleMatches.length > 0) return 'MEDIUM';

  return 'LOW';
}

async function searchGoogle(page, name) {
  const cleanName = normalizeForSearch(name);
  // SIMPLIFIED: Just name + soccer (no university)
  const searchQuery = `${cleanName} soccer roster`;

  try {
    await page.goto('https://www.google.com/search?q=' + encodeURIComponent(searchQuery), {
      waitUntil: 'networkidle',
      timeout: 30000,
    });

    await page.waitForTimeout(1500);

    // Handle cookie consent
    try {
      const acceptBtn = page.locator('button:has-text("Accept all"), button:has-text("I agree")').first();
      if (await acceptBtn.isVisible({ timeout: 1000 })) {
        await acceptBtn.click();
        await page.waitForTimeout(500);
      }
    } catch (e) {}

    // Extract results
    const results = await page.evaluate(() => {
      const matches = [];
      const links = document.querySelectorAll('a[href]');

      links.forEach(link => {
        const href = link.href;
        const text = link.textContent?.trim() || '';

        if (href.includes('google.com') || !href.startsWith('http')) return;

        // Look for athletics/roster URLs
        const isRelevant = (
          href.includes('/roster/') ||
          href.includes('/sports/') ||
          href.includes('soccer') ||
          href.includes('athletics') ||
          href.includes('prestosports') ||
          href.includes('sidearmsports')
        );

        if (isRelevant) {
          matches.push({ url: href, title: text.slice(0, 120) });
        }
      });

      const seen = new Set();
      return matches.filter(m => {
        if (seen.has(m.url)) return false;
        seen.add(m.url);
        return true;
      }).slice(0, 10);
    });

    // Find best match - prioritize roster pages with name
    let url = null;
    let detectedSchool = null;
    const nameParts = normalizeForSearch(name.toLowerCase()).split(' ');
    const lastName = nameParts[nameParts.length - 1];

    // Priority 1: Direct roster page with name in URL
    const directMatch = results.find(r =>
      r.url.toLowerCase().includes(lastName) &&
      ROSTER_URL_PATTERNS.some(p => p.test(r.url))
    );

    if (directMatch) {
      url = directMatch.url;
      // Try to extract school from URL
      const schoolMatch = directMatch.url.match(/https?:\/\/(?:www\.)?([^.\/]+)/);
      if (schoolMatch) detectedSchool = schoolMatch[1];
    } else {
      // Priority 2: Any roster page mentioning name in title
      const titleMatch = results.find(r =>
        r.title.toLowerCase().includes(lastName) &&
        r.title.toLowerCase().includes('soccer')
      );
      if (titleMatch) {
        url = titleMatch.url;
      }
    }

    return {
      matches: results,
      matchCount: results.length,
      url,
      detectedSchool,
      confidence: getConfidence(name, results),
      searchQuery,
    };

  } catch (error) {
    console.error(`  Error: ${error.message}`);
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
  console.log('College URL Lookup V2 - Simplified Search');
  console.log('=========================================\n');

  const inputPath = path.join(__dirname, CONFIG.inputFile);
  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    process.exit(1);
  }

  const athletes = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
  const toProcess = CONFIG.limit > 0 ? athletes.slice(0, CONFIG.limit) : athletes;

  console.log(`Loaded ${athletes.length} athletes, processing ${toProcess.length}`);
  console.log(`Search strategy: "[Name] soccer roster" (no university)`);
  console.log(`Output: ${CONFIG.outputFile}\n`);

  const browser = await chromium.launch({ headless: CONFIG.headless });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
  });
  const page = await context.newPage();

  const results = [];
  const startTime = Date.now();

  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i];
    const name = item.name || `${item.first_name} ${item.last_name}`;

    console.log(`[${i + 1}/${toProcess.length}] ${name}...`);

    const result = await searchGoogle(page, name);

    results.push({
      name,
      originalUniversity: item.university,
      id: item.id,
      ...result,
    });

    const emoji = { 'HIGH': '✅', 'MEDIUM': '⚠️', 'LOW': '❌', 'ERROR': '🚨' }[result.confidence];
    const schoolInfo = result.detectedSchool ? ` [${result.detectedSchool}]` : '';
    console.log(`  ${emoji} ${result.confidence} - ${result.matchCount} matches${result.url ? schoolInfo : ''}`);
    if (result.url) console.log(`     → ${result.url.substring(0, 70)}...`);

    if (i < toProcess.length - 1) {
      await page.waitForTimeout(CONFIG.delayMs);
    }

    // Save progress every 10
    if ((i + 1) % 10 === 0) {
      fs.writeFileSync(path.join(__dirname, CONFIG.outputFile), JSON.stringify(results, null, 2));
      console.log(`  (Saved progress: ${i + 1}/${toProcess.length})\n`);
    }
  }

  await browser.close();

  const outputPath = path.join(__dirname, CONFIG.outputFile);
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

  // Summary
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const high = results.filter(r => r.confidence === 'HIGH').length;
  const medium = results.filter(r => r.confidence === 'MEDIUM').length;
  const low = results.filter(r => r.confidence === 'LOW').length;

  console.log('\n=========================================');
  console.log('Summary');
  console.log('=========================================');
  console.log(`Total: ${results.length} athletes in ${elapsed}s`);
  console.log(`✅ HIGH: ${high}`);
  console.log(`⚠️  MEDIUM: ${medium}`);
  console.log(`❌ LOW: ${low}`);
  console.log(`\nResults: ${outputPath}`);
}

main().catch(console.error);
