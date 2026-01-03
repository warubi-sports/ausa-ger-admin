/**
 * Find Transfer Athletes
 *
 * Scans college-results.json for athletes with multiple school URLs
 * in their matches array, indicating transfers between schools.
 *
 * Usage:
 *   node scripts/find-transfers.js [--import]
 *
 *   --import  Actually add missing URLs to database (otherwise dry-run)
 *
 * 📅 CHRONOLOGICAL ORDERING:
 * ─────────────────────────────────────────────────────────────────────
 * The script extracts season years from URLs (e.g., /2020-21/, /2024-25/)
 * and sorts schools chronologically (earliest first, most recent = current).
 *
 * Output shows:
 *   📅 year-sorted  = URLs contained year data, auto-sorted chronologically
 *   ⚠️ needs review = No year data found, order may be incorrect
 *
 * For "needs review" athletes, manually check:
 * 1. Roster pages for "Prev School" or "Previous School" fields
 * 2. Athlete's placement_year in database to determine timeline
 *
 * Example fix SQL:
 *   UPDATE athlete_college_urls SET display_order = 1, is_current = false
 *   WHERE athlete_id = '...' AND school_name = 'First School';
 *
 *   UPDATE athlete_college_urls SET display_order = 2, is_current = true
 *   WHERE athlete_id = '...' AND school_name = 'Current School';
 * ─────────────────────────────────────────────────────────────────────
 */

import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY;
const DO_IMPORT = process.argv.includes('--import');

// Valid athletics URL patterns (roster/profile pages)
const VALID_PATTERNS = [
  /\/roster\//i,
  /\/players\//i,
  /\/bios\//i,
  /sidearmsports/i,
  /athletics\./i,
  /sports\.com/i
];

// Patterns to exclude
const EXCLUDE_PATTERNS = [
  /boxscore/i,       // Game stats, not roster
  /stats\/\d{4}\//i, // Season stats pages
  /releases/i,       // News releases
  /coaches/i,        // Coach pages
  /schedule/i,
  /news/i,
  /naia\.org/i,      // NAIA general site (not school-specific)
  /njcaa\.org/i,     // NJCAA general site
  /ncsa/i,           // Recruiting service
  /facebook|twitter|instagram|youtube/i,
  /gofundme/i
];

// Extract school domain from URL
function getSchoolDomain(url) {
  try {
    const hostname = new URL(url).hostname.replace('www.', '');
    // Remove common suffixes to get core domain
    return hostname.split('.')[0];
  } catch {
    return null;
  }
}

// Check if URL is a valid roster/player page
function isValidRosterUrl(url) {
  if (!url) return false;
  if (EXCLUDE_PATTERNS.some(p => p.test(url))) return false;
  return VALID_PATTERNS.some(p => p.test(url));
}

// Clean URL - remove Google text fragments
function cleanUrl(url) {
  if (!url) return null;
  return url.split('#:~:')[0];
}

// Extract school name from URL (best effort)
function extractSchoolName(url) {
  const domain = getSchoolDomain(url);
  if (!domain) return 'Unknown';

  // Comprehensive school domain mappings
  const nameMap = {
    // D1 Schools
    'judolphins': 'Jacksonville University',
    'scarletknights': 'Rutgers University',
    'lipscombsports': 'Lipscomb University',
    'herdzone': 'Marshall University',
    'gobonnies': 'St. Bonaventure University',
    'gohatters': 'Stetson University',
    'fiusports': 'Florida International University',
    'liuathletics': 'Long Island University',
    'longwoodlancers': 'Longwood University',
    'purpleeagles': 'Niagara University',
    'smumustangs': 'SMU',
    'bgsufalcons': 'Bowling Green State University',
    'gomarquette': 'Marquette University',
    'pittsburghpanthers': 'University of Pittsburgh',
    'fordhamsports': 'Fordham University',
    'etsubucs': 'East Tennessee State University',
    'merrimackathletics': 'Merrimack College',
    'umassathletics': 'UMass',
    'fullertontitans': 'CSU Fullerton',
    'gojaspers': 'Manhattan College',

    // D2 Schools
    'pbasailfish': 'Palm Beach Atlantic University',
    'rollinssports': 'Rollins College',
    'lynnfightingknights': 'Lynn University',
    'gobarrybucs': 'Barry University',
    'uiwcardinals': 'University of the Incarnate Word',
    'gonorthwood': 'Northwood University',
    'floridatechsports': 'Florida Tech',
    'queensknights': 'Queens University',
    'gculions': 'Georgian Court University',
    'fscmocs': 'Florida Southern College',
    'landerbearcats': 'Lander University',
    'montevallofalcons': 'University of Montevallo',
    'fmupatriots': 'Francis Marion University',
    'mercyathletics': 'Mercy College',
    'stubobcats': 'St. Thomas University',
    'nsusharks': 'Nova Southeastern University',
    'flaglerathletics': 'Flagler College',
    'bctornados': 'Brevard College',

    // NAIA Schools
    'mucrusaders': 'Madonna University',
    'kwucoyotes': 'Kansas Wesleyan University',
    'ouazspirit': 'Ottawa University Arizona',
    'fmuathletics': 'Florida Memorial University',
    'acufirestorm': 'Arizona Christian University',
    'careyathletics': 'William Carey University',
    'okwueagles': 'Oklahoma Wesleyan University',
    'simpsonredhawks': 'Simpson University',
    'cloudtbirds': 'Cloud County CC',
    'heartlandhawks': 'Heartland CC',
    'gogryphons': 'Gryphon Athletics',

    // NJCAA
    'njcaa': 'NJCAA',
    'njcaastats': 'NJCAA',
    'tritonathletics': 'Triton College',
    'cowleytigers': 'Cowley College',
    'mcctribunes': 'Monroe CC',
    'hastingsbroncos': 'Hastings College',
  };

  return nameMap[domain] || domain;
}

// Detect division from URL
function detectDivision(url) {
  const urlLower = url.toLowerCase();

  if (urlLower.includes('njcaa') || urlLower.includes('juco')) return 'NJCAA';
  if (urlLower.includes('naia')) return 'NAIA';

  // Known D1 domains
  const d1Domains = [
    'judolphins', 'fiusports', 'liuathletics', 'herdzone', 'lipscomb', 'longwood',
    'gohatters', 'scarletknights', 'purpleeagles', 'smumustangs', 'bgsufalcons',
    'gomarquette', 'pittsburghpanthers', 'fordhamsports', 'etsubucs', 'merrimack',
    'umassathletics', 'fullertontitans', 'gojaspers', 'gobonnies'
  ];
  const d2Domains = [
    'pbasailfish', 'rollinssports', 'lynnfightingknights', 'gobarrybucs',
    'floridatechsports', 'queensknights', 'gculions', 'gonorthwood', 'fscmocs',
    'landerbearcats', 'montevallofalcons', 'fmupatriots', 'mercyathletics',
    'stubobcats', 'nsusharks', 'flaglerathletics', 'bctornados'
  ];
  const naiaSchools = [
    'mucrusaders', 'kwucoyotes', 'ouazspirit', 'fmuathletics', 'acufirestorm',
    'careyathletics', 'okwueagles', 'simpsonredhawks'
  ];

  const domain = getSchoolDomain(url);
  if (d1Domains.some(d => domain?.includes(d))) return 'NCAA D1';
  if (d2Domains.some(d => domain?.includes(d))) return 'NCAA D2';
  if (naiaSchools.some(d => domain?.includes(d))) return 'NAIA';

  return null;
}

// Extract season year from URL (e.g., /2020-21/ returns 2020, /2024-25/ returns 2024)
function extractSeasonYear(url) {
  if (!url) return null;

  // Match patterns like /2020-21/, /2024-25/, /2023-24/
  const match = url.match(/\/20(\d{2})-(\d{2})\//);
  if (match) {
    return 2000 + parseInt(match[1]); // Return the starting year
  }

  // Match patterns like /2020-2021/
  const fullMatch = url.match(/\/(20\d{2})-20(\d{2})\//);
  if (fullMatch) {
    return parseInt(fullMatch[1]);
  }

  return null;
}

// Check if URL likely contains the athlete's name (to filter false positives)
function urlContainsName(url, athleteName) {
  if (!url || !athleteName) return false;

  const urlLower = url.toLowerCase();
  const nameParts = athleteName.toLowerCase()
    .replace(/[*]/g, '')  // Remove asterisks
    .split(/\s+/)
    .filter(p => p.length > 2);  // Ignore short parts like "Jr", "II"

  if (nameParts.length < 2) return false;

  const firstName = nameParts[0];
  const lastName = nameParts[nameParts.length - 1];

  // Normalize umlauts for URL matching
  function normalize(name) {
    return name
      .replace(/ö/g, 'oe').replace(/ä/g, 'ae').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/é/g, 'e').replace(/è/g, 'e').replace(/ë/g, 'e');
  }

  const firstNorm = normalize(firstName);
  const lastNorm = normalize(lastName);

  // Check if BOTH first and last name appear in URL (prevents "Zach Bittner" matching "Ben Bittner")
  const hasFirst = urlLower.includes(firstName) || urlLower.includes(firstNorm);
  const hasLast = urlLower.includes(lastName) || urlLower.includes(lastNorm);

  return hasFirst && hasLast;
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  Transfer Athlete Finder                                 ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  console.log('📅 URLs with season years (e.g., /2023-24/) are auto-sorted chronologically.');
  console.log('⚠️  Athletes marked "needs review" require manual verification.\n');

  if (!DO_IMPORT) {
    console.log('🔍 DRY RUN MODE - Use --import to add URLs to database\n');
  }

  // Load results
  const results = JSON.parse(fs.readFileSync('scripts/college-results.json', 'utf8'));
  console.log(`📂 Loaded ${results.length} athlete results\n`);

  const transfers = [];
  const allNewUrls = [];

  for (const athlete of results) {
    if (!athlete.matches || athlete.matches.length === 0) continue;

    // Find all valid roster URLs from different schools
    const schoolUrls = new Map(); // domain -> { url, school, division }

    for (const match of athlete.matches) {
      const url = cleanUrl(match.url);
      if (!isValidRosterUrl(url)) continue;

      // Skip URLs that don't contain the athlete's name (false positives)
      if (!urlContainsName(url, athlete.name)) continue;

      const domain = getSchoolDomain(url);
      if (!domain) continue;

      // Only keep first URL per school domain
      if (!schoolUrls.has(domain)) {
        schoolUrls.set(domain, {
          url,
          school: extractSchoolName(url),
          division: detectDivision(url),
          seasonYear: extractSeasonYear(url)
        });
      }
    }

    // If multiple schools found, this is a transfer
    if (schoolUrls.size > 1) {
      let schools = Array.from(schoolUrls.values());

      // Sort by season year (earliest first) if we have year data
      const hasYearData = schools.some(s => s.seasonYear !== null);
      if (hasYearData) {
        schools.sort((a, b) => {
          // Schools without year go to the end (assume most recent)
          if (a.seasonYear === null && b.seasonYear === null) return 0;
          if (a.seasonYear === null) return 1;
          if (b.seasonYear === null) return -1;
          return a.seasonYear - b.seasonYear; // Earliest first
        });
      }

      transfers.push({
        name: athlete.name,
        id: athlete.id,
        university: athlete.university,
        schools,
        hasYearData
      });

      // Collect all URLs for import (last one is current)
      schools.forEach((s, idx) => {
        const isLast = idx === schools.length - 1;
        allNewUrls.push({
          athlete_id: athlete.id,
          athlete_name: athlete.name,
          school_name: s.school,
          stats_url: s.url,
          division: s.division,
          seasonYear: s.seasonYear,
          is_current: isLast, // Last one (most recent year) is current
          display_order: idx + 1
        });
      });
    }
  }

  // Summary
  console.log(`🔄 Found ${transfers.length} transfer athletes with multiple schools\n`);

  if (transfers.length === 0) {
    console.log('No transfers found.');
    return;
  }

  // Show transfers
  console.log('=== Transfer Athletes ===\n');
  transfers.forEach(t => {
    const sortMethod = t.hasYearData ? '📅 year-sorted' : '⚠️ needs review';
    console.log(`${t.name} (${t.schools.length} schools) [${sortMethod}]:`);
    t.schools.forEach((s, i) => {
      const isLast = i === t.schools.length - 1;
      const current = isLast ? ' ← current' : '';
      const yearInfo = s.seasonYear ? ` [${s.seasonYear}]` : '';
      console.log(`  ${i + 1}. ${s.school} (${s.division || '?'})${yearInfo}${current}`);
      console.log(`     ${s.url}`);
    });
    console.log('');
  });

  if (!DO_IMPORT) {
    console.log(`\n📊 Would add ${allNewUrls.length} total URLs for ${transfers.length} athletes`);
    console.log('Run with --import to add these to the database.');
    return;
  }

  // Import to database
  console.log('\n=== Importing to Database ===\n');

  if (!SUPABASE_KEY) {
    console.error('❌ Missing SUPABASE_SERVICE_KEY');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

  let added = 0;
  let skipped = 0;

  for (const url of allNewUrls) {
    // Check if already exists
    const { data: existing } = await supabase
      .from('athlete_college_urls')
      .select('id')
      .eq('athlete_id', url.athlete_id)
      .eq('stats_url', url.stats_url)
      .single();

    if (existing) {
      skipped++;
      continue;
    }

    const { error } = await supabase
      .from('athlete_college_urls')
      .insert({
        athlete_id: url.athlete_id,
        school_name: url.school_name,
        stats_url: url.stats_url,
        division: url.division,
        is_current: url.is_current,
        display_order: url.display_order
      });

    if (error) {
      console.log(`❌ ${url.athlete_name}: ${error.message}`);
    } else {
      console.log(`✅ ${url.athlete_name} → ${url.school_name}`);
      added++;
    }
  }

  console.log(`\n=== Summary ===`);
  console.log(`✅ Added: ${added}`);
  console.log(`⏭️  Skipped (existing): ${skipped}`);
}

main().catch(console.error);
