/**
 * Import College URLs to Supabase
 *
 * Reads college-results.json and updates athletes.college_statistics_url
 * for HIGH confidence matches. MEDIUM confidence matches are shown for review.
 *
 * Usage:
 *   node import-college-urls.js [--dry-run] [--include-medium]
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
  // Default to filtered results (pre-validated athletics URLs)
  resultsFile: process.argv.find(arg => arg.startsWith('--input='))?.split('=')[1] || 'college-urls-filtered.json',
  dryRun: process.argv.includes('--dry-run'),
  includeMedium: process.argv.includes('--include-medium'),
  includeAll: process.argv.includes('--include-all'), // Import HIGH + MEDIUM + LOW
};

// Initialize Supabase client with service key for write access
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_KEY) {
  console.error('❌ Missing SUPABASE_SERVICE_KEY environment variable');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Clean URL - remove Google's text fragment
function cleanUrl(url) {
  if (!url) return null;
  // Remove #:~:text= fragments from Google search results
  return url.split('#:~:')[0];
}

// Detect division from URL/school patterns
function detectDivision(url, schoolName) {
  const urlLower = url?.toLowerCase() || '';
  const schoolLower = schoolName?.toLowerCase() || '';

  // NJCAA indicators
  if (urlLower.includes('njcaa') || (urlLower.includes('prestosports') && schoolLower.includes('college'))) {
    return 'NJCAA';
  }

  // NAIA indicators
  if (urlLower.includes('naia')) {
    return 'NAIA';
  }

  // Known D1 schools
  const d1Schools = ['fiu', 'liu', 'rutgers', 'lipscomb', 'longwood', 'stetson', 'marshall', 'quinnipiac'];
  if (d1Schools.some(s => schoolLower.includes(s) || urlLower.includes(s))) {
    return 'NCAA D1';
  }

  // Known D2 schools
  const d2Schools = ['barry', 'lynn', 'rollins', 'incarnate', 'brevard', 'northwood'];
  if (d2Schools.some(s => schoolLower.includes(s))) {
    return 'NCAA D2';
  }

  return null; // Unknown - will need manual review
}

async function updateAthleteUrl(athleteId, url, field = 'college_statistics_url') {
  const { error } = await supabase
    .from('athletes')
    .update({ [field]: url })
    .eq('id', athleteId);

  return !error;
}

// Also add to athlete_college_urls table for transfer tracking
async function addToCollegeUrls(athleteId, university, url, division) {
  // Check if already exists
  const { data: existing } = await supabase
    .from('athlete_college_urls')
    .select('id')
    .eq('athlete_id', athleteId)
    .eq('stats_url', url)
    .single();

  if (existing) return true; // Already exists

  const { error } = await supabase
    .from('athlete_college_urls')
    .insert({
      athlete_id: athleteId,
      school_name: university,
      stats_url: url,
      division: division,
      is_current: true,
    });

  return !error;
}

async function main() {
  console.log('College URL Import');
  console.log('==================\n');

  // Load results
  const resultsPath = path.join(__dirname, CONFIG.resultsFile);
  if (!fs.existsSync(resultsPath)) {
    console.error(`Results file not found: ${resultsPath}`);
    console.log('Run college-url-lookup.js first to generate results.');
    process.exit(1);
  }

  const results = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
  console.log(`Loaded ${results.length} results`);
  console.log(`Dry run: ${CONFIG.dryRun}`);
  console.log(`Include MEDIUM: ${CONFIG.includeMedium}\n`);

  // Filter by confidence
  const toImport = results.filter(r => {
    if (!r.url) return false;
    if (CONFIG.includeAll) return true; // Import all filtered results
    if (r.confidence === 'HIGH') return true;
    if (CONFIG.includeMedium && r.confidence === 'MEDIUM') return true;
    return false;
  });

  console.log(`Found ${toImport.length} URLs to import\n`);

  const stats = {
    updated: 0,
    skipped: 0,
    errors: 0,
  };

  for (const result of toImport) {
    process.stdout.write(`[${result.confidence}] ${result.name}... `);

    if (!result.id) {
      console.log('MISSING ID - skipped');
      stats.skipped++;
      continue;
    }

    const cleanedUrl = cleanUrl(result.url);
    const division = detectDivision(cleanedUrl, result.university) || result.division;

    if (CONFIG.dryRun) {
      console.log(`WOULD UPDATE → ${cleanedUrl} (${division || '?'})`);
      stats.updated++;
    } else {
      // Update main athletes table
      const success = await updateAthleteUrl(result.id, cleanedUrl);

      // Also add to college_urls table
      if (success) {
        await addToCollegeUrls(result.id, result.university, cleanedUrl, division);
        console.log(`UPDATED → ${cleanedUrl} (${division || '?'})`);
        stats.updated++;
      } else {
        console.log('ERROR updating');
        stats.errors++;
      }
    }
  }

  // Summary
  console.log('\n==================');
  console.log('Summary');
  console.log('==================');
  console.log(`Total processed: ${toImport.length}`);
  console.log(`✅ Updated: ${stats.updated}`);
  console.log(`⏭️  Skipped: ${stats.skipped}`);
  if (stats.errors > 0) console.log(`❌ Errors: ${stats.errors}`);

  if (CONFIG.dryRun) {
    console.log('\n(Dry run - no changes made. Remove --dry-run to apply.)');
  }

  // Show MEDIUM confidence for review
  const mediumConfidence = results.filter(r => r.confidence === 'MEDIUM' && r.url);
  if (mediumConfidence.length > 0 && !CONFIG.includeMedium) {
    console.log(`\n⚠️  ${mediumConfidence.length} MEDIUM confidence matches need review:`);
    mediumConfidence.slice(0, 15).forEach(r => {
      console.log(`   - ${r.name} @ ${r.university}`);
      console.log(`     ${r.url}`);
    });
    if (mediumConfidence.length > 15) {
      console.log(`   ... and ${mediumConfidence.length - 15} more`);
    }
    console.log('\nRun with --include-medium to import these after manual review.');
  }

  // Show LOW confidence (failed lookups)
  const lowConfidence = results.filter(r => r.confidence === 'LOW');
  if (lowConfidence.length > 0) {
    console.log(`\n❌ ${lowConfidence.length} LOW confidence (not found):`);
    lowConfidence.slice(0, 10).forEach(r => {
      console.log(`   - ${r.name} @ ${r.university}`);
    });
    if (lowConfidence.length > 10) {
      console.log(`   ... and ${lowConfidence.length - 10} more`);
    }
    console.log('\nThese require manual lookup.');
  }
}

main().catch(console.error);
