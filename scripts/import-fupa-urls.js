/**
 * Import FuPa URLs to Supabase
 *
 * Reads fupa-results.json and updates athletes.home_statistics_url
 * for HIGH confidence matches.
 *
 * Usage:
 *   node import-fupa-urls.js [--dry-run] [--include-medium]
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const CONFIG = {
  resultsFile: process.argv.find(arg => arg.startsWith('--input='))?.split('=')[1] || 'fupa-results.json',
  dryRun: process.argv.includes('--dry-run'),
  includeMedium: process.argv.includes('--include-medium'),
};

// Initialize Supabase client
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Normalize club name for comparison
function normalizeClubName(name) {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/^(sv|fc|tus|tsv|sg|vfb|vfl|sc|fsv|djk|bsc|1\.|spvgg)\s*/i, '')
    .replace(/\s*(e\.v\.|ev|münchen|munich|berlin|hamburg)$/i, '')
    .trim();
}

// Check if two club names match (fuzzy)
function clubsMatch(club1, club2) {
  const n1 = normalizeClubName(club1);
  const n2 = normalizeClubName(club2);
  if (!n1 || !n2) return false;
  return n1.includes(n2) || n2.includes(n1);
}

async function findAthleteByName(name) {
  // Try exact match first
  const nameParts = name.trim().split(/\s+/);
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(' ');

  const { data, error } = await supabase
    .from('athletes')
    .select('id, first_name, last_name, home_statistics_url')
    .ilike('first_name', firstName)
    .ilike('last_name', lastName)
    .limit(5);

  if (error) {
    console.error(`  Error finding ${name}:`, error.message);
    return null;
  }

  if (data.length === 0) {
    // Try reverse (last name first)
    const { data: reverseData } = await supabase
      .from('athletes')
      .select('id, first_name, last_name, home_statistics_url')
      .ilike('first_name', lastName)
      .ilike('last_name', firstName)
      .limit(5);

    if (reverseData?.length > 0) {
      return reverseData[0];
    }
    return null;
  }

  // Prefer match without existing URL
  const withoutUrl = data.find(a => !a.home_statistics_url);
  return withoutUrl || data[0];
}

// Get known clubs for an athlete from season stats
async function getAthleteClubs(athleteId) {
  const { data } = await supabase
    .from('athlete_season_stats')
    .select('club_name')
    .eq('athlete_id', athleteId);

  if (!data) return [];
  return [...new Set(data.map(s => s.club_name).filter(Boolean))];
}

// Try to upgrade MEDIUM to HIGH by cross-referencing clubs
async function tryUpgradeConfidence(result, athleteId) {
  if (result.confidence !== 'MEDIUM' || !result.matches) return result.confidence;

  const knownClubs = await getAthleteClubs(athleteId);
  if (knownClubs.length === 0) return 'MEDIUM';

  // Check if any FuPa match has a matching club
  for (const match of result.matches) {
    if (!match.club) continue;
    for (const knownClub of knownClubs) {
      if (clubsMatch(match.club, knownClub)) {
        console.log(`\n    ✨ Club match: "${match.club}" ≈ "${knownClub}" → upgrading to HIGH`);
        return 'HIGH';
      }
    }
  }

  return 'MEDIUM';
}

async function updateAthleteUrl(athleteId, url) {
  const { error } = await supabase
    .from('athletes')
    .update({ home_statistics_url: url })
    .eq('id', athleteId);

  return !error;
}

async function main() {
  console.log('FuPa URL Import');
  console.log('================\n');

  // Load results
  const resultsPath = path.join(__dirname, CONFIG.resultsFile);
  if (!fs.existsSync(resultsPath)) {
    console.error(`Results file not found: ${resultsPath}`);
    console.log('Run fupa-bulk-lookup.js first to generate results.');
    process.exit(1);
  }

  const results = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
  console.log(`Loaded ${results.length} results`);
  console.log(`Dry run: ${CONFIG.dryRun}`);
  console.log(`Include MEDIUM: ${CONFIG.includeMedium}\n`);

  // Filter by confidence
  const toImport = results.filter(r => {
    if (r.confidence === 'HIGH' && r.url) return true;
    if (CONFIG.includeMedium && r.confidence === 'MEDIUM' && r.url) return true;
    return false;
  });

  console.log(`Found ${toImport.length} URLs to import\n`);

  const stats = {
    updated: 0,
    skipped: 0,
    notFound: 0,
    errors: 0,
  };

  // Also process MEDIUM confidence for club cross-referencing
  const mediumResults = results.filter(r => r.confidence === 'MEDIUM' && r.url);
  const allToProcess = [...toImport];

  // Add MEDIUM results for cross-reference checking (if not already included)
  if (!CONFIG.includeMedium) {
    for (const med of mediumResults) {
      if (!allToProcess.find(r => r.name === med.name)) {
        allToProcess.push({ ...med, _checkCrossRef: true });
      }
    }
  }

  for (const result of allToProcess) {
    const isCheckOnly = result._checkCrossRef;
    process.stdout.write(`[${result.confidence}] ${result.name}... `);

    // Find athlete in database
    const athlete = await findAthleteByName(result.name);

    if (!athlete) {
      if (!isCheckOnly) {
        console.log('NOT FOUND in DB');
        stats.notFound++;
      } else {
        console.log('skip (not in DB)');
      }
      continue;
    }

    // For MEDIUM confidence, try to upgrade via club cross-reference
    let effectiveConfidence = result.confidence;
    if (result.confidence === 'MEDIUM') {
      effectiveConfidence = await tryUpgradeConfidence(result, athlete.id);
      if (effectiveConfidence === 'HIGH') {
        stats.upgraded = (stats.upgraded || 0) + 1;
      } else if (isCheckOnly) {
        console.log('no club match');
        continue;
      }
    }

    // Check if already has URL
    if (athlete.home_statistics_url && athlete.home_statistics_url === result.url) {
      console.log('ALREADY SET');
      stats.skipped++;
      continue;
    }

    if (athlete.home_statistics_url && athlete.home_statistics_url !== result.url) {
      console.log(`DIFFERENT URL EXISTS: ${athlete.home_statistics_url}`);
      stats.skipped++;
      continue;
    }

    // Update
    if (CONFIG.dryRun) {
      console.log(`WOULD UPDATE → ${result.url}`);
      stats.updated++;
    } else {
      const success = await updateAthleteUrl(athlete.id, result.url);
      if (success) {
        console.log(`UPDATED → ${result.url}`);
        stats.updated++;
      } else {
        console.log('ERROR updating');
        stats.errors++;
      }
    }
  }

  // Summary
  console.log('\n================');
  console.log('Summary');
  console.log('================');
  console.log(`Total processed: ${allToProcess.length}`);
  console.log(`✅ Updated: ${stats.updated}`);
  if (stats.upgraded) console.log(`✨ Upgraded MEDIUM→HIGH via club match: ${stats.upgraded}`);
  console.log(`⏭️  Skipped (already set): ${stats.skipped}`);
  console.log(`❓ Not found in DB: ${stats.notFound}`);
  if (stats.errors > 0) console.log(`❌ Errors: ${stats.errors}`);

  if (CONFIG.dryRun) {
    console.log('\n(Dry run - no changes made. Remove --dry-run to apply.)');
  }

  // Generate MEDIUM confidence review list
  const mediumConfidence = results.filter(r => r.confidence === 'MEDIUM' && r.url);
  if (mediumConfidence.length > 0 && !CONFIG.includeMedium) {
    console.log(`\n⚠️  ${mediumConfidence.length} MEDIUM confidence matches need review:`);
    mediumConfidence.slice(0, 10).forEach(r => {
      console.log(`   - ${r.name}: ${r.url} (${r.matchCount} matches)`);
    });
    if (mediumConfidence.length > 10) {
      console.log(`   ... and ${mediumConfidence.length - 10} more`);
    }
    console.log('\nRun with --include-medium to import these after manual review.');
  }
}

main().catch(console.error);
