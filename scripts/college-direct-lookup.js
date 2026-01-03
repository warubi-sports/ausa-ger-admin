/**
 * College Athletics Direct URL Lookup
 *
 * Constructs roster URLs directly based on known athletics site patterns.
 * Bypasses search engines by using predictable URL structures.
 *
 * Most US college athletics sites use one of these platforms:
 * - SIDEARM Sports (sidearmsports.com) - NCAA D1/D2
 * - PrestoSports - D3/NAIA
 * - Custom domains - e.g., scarletknights.com
 *
 * URL pattern examples:
 * - https://[school]athletics.com/sports/mens-soccer/roster/[first]-[last]/[id]
 * - https://[school].sidearmsports.com/sports/mens-soccer/roster
 */

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Known school → athletics domain mappings
const SCHOOL_DOMAINS = {
  // NCAA D1
  'maryland': { domain: 'umterps.com', sport: 'mens-soccer' },
  'rutgers': { domain: 'scarletknights.com', sport: 'mens-soccer' },
  'fordham': { domain: 'fordhamsports.com', sport: 'mens-soccer' },
  'lipscomb': { domain: 'lipscombsports.com', sport: 'mens-soccer' },
  'marshall': { domain: 'herdzone.com', sport: 'mens-soccer' },
  'quinnipiac': { domain: 'quinnipiacbobcats.com', sport: 'mens-soccer' },
  'stetson': { domain: 'gohatters.com', sport: 'mens-soccer' },
  'longwood': { domain: 'longwoodlancers.com', sport: 'mens-soccer' },
  'liu': { domain: 'liuathletics.com', sport: 'mens-soccer' },
  'boston college': { domain: 'bceagles.com', sport: 'mens-soccer' },
  'manhattan': { domain: 'gojaspers.com', sport: 'mens-soccer' },
  'uconn': { domain: 'uconnhuskies.com', sport: 'mens-soccer' },
  'connecticut': { domain: 'uconnhuskies.com', sport: 'mens-soccer' },
  'delaware': { domain: 'bluehens.com', sport: 'womens-soccer' },
  'george mason': { domain: 'gomason.com', sport: 'womens-soccer' },
  'gardner-webb': { domain: 'gwusports.com', sport: 'mens-soccer' },
  'wright state': { domain: 'wsuraiders.com', sport: 'mens-soccer' },
  'texas southern': { domain: 'tsutigers.com', sport: 'womens-soccer' },
  'nebraska': { domain: 'huskers.com', sport: 'womens-soccer' },
  'elon': { domain: 'elonphoenix.com', sport: 'mens-soccer' },
  'jmu': { domain: 'jmusports.com', sport: 'mens-soccer' },
  'james madison': { domain: 'jmusports.com', sport: 'mens-soccer' },

  // NCAA D2
  'indianapolis': { domain: 'uindygreyhounds.com', sport: 'mens-soccer' },
  'montevallo': { domain: 'montevallofalcons.com', sport: 'mens-soccer' },
  'charleston': { domain: 'gocugoldeneagles.com', sport: 'mens-soccer' },
  'fmu': { domain: 'fmupatriots.com', sport: 'mens-soccer' },
  'francis marion': { domain: 'fmupatriots.com', sport: 'mens-soccer' },

  // NAIA
  'tabor': { domain: 'taborbluejays.com', sport: 'mens-soccer' },
  'thomas more': { domain: 'tmusaints.com', sport: 'mens-soccer' },
  'simpson': { domain: 'simpsonredha wks.com', sport: 'mens-soccer' },
  'hpu': { domain: 'hpusharks.com', sport: 'mens-soccer' }, // Hawaii Pacific
  'southwestern christian': { domain: 'scueagles.com', sport: 'mens-soccer' },

  // NJCAA
  'dodge city': { domain: 'dcccconqs.com', sport: 'womens-soccer' },
  'st johns river': { domain: 'sjrvikings.com', sport: 'womens-soccer' },
  'sheridan': { domain: 'sheridangenerals.com', sport: 'mens-soccer' },
};

function normalizeSchoolName(university) {
  if (!university) return '';

  return university
    .toLowerCase()
    // Remove common suffixes/prefixes
    .replace(/university of |of |\buniversity\b|\bcollege\b/gi, '')
    // Remove status notes
    .replace(/\(100%\)|\(.*?\)/g, '')
    .replace(/transfer from.*$/i, '')
    .replace(/full ride/i, '')
    // Remove division markers
    .replace(/\b(naia|ncaa|d1|d2|d3|njcaa)\b/gi, '')
    // Clean up
    .replace(/[^a-z\s]/g, '')
    .trim();
}

function buildRosterUrl(school, firstName, lastName) {
  const normalizedSchool = normalizeSchoolName(school);

  // Find matching domain
  let domainInfo = null;
  for (const [key, value] of Object.entries(SCHOOL_DOMAINS)) {
    if (normalizedSchool.includes(key) || key.includes(normalizedSchool)) {
      domainInfo = value;
      break;
    }
  }

  if (!domainInfo) return null;

  // Build roster page URL (not individual player - those vary too much)
  const rosterUrl = `https://${domainInfo.domain}/sports/${domainInfo.sport}/roster`;

  return {
    rosterUrl,
    sport: domainInfo.sport,
    domain: domainInfo.domain,
  };
}

async function checkRosterForAthlete(page, rosterUrl, firstName, lastName) {
  try {
    await page.goto(rosterUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 15000,
    });

    await page.waitForTimeout(2000);

    // Search for athlete name on the roster page
    const searchResults = await page.evaluate((fn, ln) => {
      const fnLower = fn.toLowerCase();
      const lnLower = ln.toLowerCase();

      // Look for links containing the athlete's name
      const allLinks = Array.from(document.querySelectorAll('a[href*="roster"]'));
      const matches = [];

      for (const link of allLinks) {
        const href = link.href || '';
        const text = (link.textContent || '').toLowerCase();

        // Check if the link contains athlete name
        if (
          (text.includes(fnLower) && text.includes(lnLower)) ||
          href.toLowerCase().includes(fnLower) ||
          href.toLowerCase().includes(lnLower)
        ) {
          matches.push({
            url: href,
            text: link.textContent?.trim().slice(0, 100) || '',
          });
        }
      }

      return matches.slice(0, 5);
    }, firstName, lastName);

    return searchResults;
  } catch (error) {
    console.error(`  Error checking ${rosterUrl}: ${error.message}`);
    return [];
  }
}

async function main() {
  console.log('College Direct URL Lookup');
  console.log('=========================\n');

  // Load athletes
  const inputFile = process.argv.find(arg => arg.startsWith('--input='))?.split('=')[1] || 'athletes-remaining.json';
  const outputFile = process.argv.find(arg => arg.startsWith('--output='))?.split('=')[1] || 'college-direct-results.json';
  const limit = parseInt(process.argv.find(arg => arg.startsWith('--limit='))?.split('=')[1]) || 20;

  const inputPath = path.join(__dirname, inputFile);
  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    process.exit(1);
  }

  const athletes = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
  const toProcess = limit > 0 ? athletes.slice(0, limit) : athletes;

  console.log(`Processing ${toProcess.length} athletes`);
  console.log(`Output: ${outputFile}\n`);

  // Launch browser
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
  });
  const page = await context.newPage();

  const results = [];

  for (let i = 0; i < toProcess.length; i++) {
    const athlete = toProcess[i];
    const name = athlete.name || `${athlete.first_name} ${athlete.last_name}`;
    const [firstName, ...lastParts] = name.split(' ');
    const lastName = lastParts.join(' ');
    const university = athlete.university || athlete.university_committed;

    console.log(`[${i + 1}/${toProcess.length}] ${name} @ ${university}`);

    // Build roster URL
    const urlInfo = buildRosterUrl(university, firstName, lastName);

    if (!urlInfo) {
      console.log(`  ⚠️ No domain mapping for: ${normalizeSchoolName(university)}`);
      results.push({
        name,
        university,
        id: athlete.id,
        url: null,
        confidence: 'UNMAPPED',
        note: `No domain mapping for ${normalizeSchoolName(university)}`,
      });
      continue;
    }

    console.log(`  Checking: ${urlInfo.rosterUrl}`);

    // Check roster page for athlete
    const matches = await checkRosterForAthlete(page, urlInfo.rosterUrl, firstName, lastName);

    if (matches.length > 0) {
      console.log(`  ✅ Found ${matches.length} match(es)`);
      results.push({
        name,
        university,
        id: athlete.id,
        url: matches[0].url,
        rosterUrl: urlInfo.rosterUrl,
        confidence: matches.length === 1 ? 'HIGH' : 'MEDIUM',
        matches,
      });
    } else {
      console.log(`  ❌ Not found on roster page`);
      results.push({
        name,
        university,
        id: athlete.id,
        url: null,
        rosterUrl: urlInfo.rosterUrl,
        confidence: 'LOW',
        note: 'Not found on roster page',
      });
    }

    // Rate limiting
    await page.waitForTimeout(1500);
  }

  await browser.close();

  // Save results
  const outputPath = path.join(__dirname, outputFile);
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

  // Summary
  const mapped = results.filter(r => r.confidence !== 'UNMAPPED').length;
  const found = results.filter(r => r.url).length;
  const unmapped = results.filter(r => r.confidence === 'UNMAPPED').length;

  console.log('\n=========================');
  console.log('Summary');
  console.log('=========================');
  console.log(`Total: ${results.length}`);
  console.log(`✅ Found on roster: ${found}`);
  console.log(`❌ Not found: ${mapped - found}`);
  console.log(`⚠️ No domain mapping: ${unmapped}`);
  console.log(`\nResults saved to: ${outputPath}`);

  // Show unmapped schools
  const unmappedSchools = [...new Set(
    results
      .filter(r => r.confidence === 'UNMAPPED')
      .map(r => normalizeSchoolName(r.university))
  )];

  if (unmappedSchools.length > 0) {
    console.log('\n--- Unmapped Schools (add to SCHOOL_DOMAINS) ---');
    unmappedSchools.slice(0, 20).forEach(s => console.log(`  '${s}': { domain: '???', sport: 'mens-soccer' },`));
  }
}

main().catch(console.error);
