/**
 * Backfill Script: Fix League Names in athlete_season_stats
 *
 * Problem: 1,202 records have season years (e.g., "24/25") stored as league_name
 * instead of actual league names (e.g., "Bayernliga Süd").
 *
 * Solution: Extract the league name from the concatenated club_name field
 * using improved regex patterns.
 *
 * Usage:
 *   node scripts/backfill-league-names.js --dry-run    # Preview changes
 *   node scripts/backfill-league-names.js              # Apply changes
 *
 * Environment:
 *   SUPABASE_SERVICE_KEY or SUPABASE_SERVICE_ROLE_KEY - Service role key (for writes)
 */

import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  dryRun: process.argv.includes('--dry-run'),
  verbose: process.argv.includes('--verbose') || process.argv.includes('-v'),
  limit: parseInt(process.argv.find(arg => arg.startsWith('--limit='))?.split('=')[1]) || 0,
};

// Supabase config
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

// Always prefer service key if available (needed to bypass RLS)
// Fall back to anon key only for dry-run mode
const useKey = SUPABASE_SERVICE_KEY || (CONFIG.dryRun ? SUPABASE_ANON_KEY : null);

if (!useKey) {
  console.error('❌ Missing SUPABASE_SERVICE_KEY environment variable');
  console.log('\nFor dry-run mode, you can also use VITE_SUPABASE_ANON_KEY');
  console.log('\nSet it with:');
  console.log('  export SUPABASE_SERVICE_KEY="your-service-role-key"');
  process.exit(1);
}

if (!CONFIG.dryRun && !SUPABASE_SERVICE_KEY) {
  console.error('❌ SUPABASE_SERVICE_KEY required for live updates (not dry-run)');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, useKey);

/**
 * Extract league name from concatenated club+league text
 */
function extractLeagueFromClubName(clubName) {
  if (!clubName) return { club: clubName, league: null };

  // Comprehensive German league patterns
  // Note: Order matters - more specific patterns first
  const leaguePatterns = [
    // Professional/Semi-pro leagues
    /(.*?)((?:1\.|2\.|3\.)\s*(?:Bundes)?liga[^]*)/i,
    /(.*?)((?:Bundes|Regional|Ober|Verbands)liga[^]*)/i,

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
    /(.*?)(BZL[^]*)/i,
    /(.*?)((?:\d+\.\s*)?KL[^]*)/i,   // KL, 1. KL, 2. KL
    /(.*?)((?:\d+\.\s*)?KK[^]*)/i,   // KK = Kreisklasse
    /(.*?)(LL[^]*)/i,                 // LL = Landesliga abbreviation
    /(.*?)(LK[^]*)/i,                 // LK = Landesklasse
    /(.*?)(BK[^]*)/i,                 // BK = Bezirksklasse
    /(.*?)(GL[^]*)/i,                 // GL = Gruppenliga

    // Youth leagues (A-Junioren, B-Junioren, U19, U17, etc.)
    /(.*?)((?:A|B|C|D)-Jun[^]*)/i,
    /(.*?)(U\d{2}[^]*)/i,

    // Women's leagues
    /(.*?)((?:\d+\.\s*)?Frauen[^]*)/i,

    // Special leagues (Swiss, Futsal, etc.)
    /(.*?)(Promotion League[^]*)/i,
    /(.*?)(Futsal[^]*)/i,

    // Veterans/Old-timers leagues (Altherren, AK, Ü32, etc.)
    /(.*?)((?:AH|AK|Ü\d+)[^]*)/i,

    // Reserve/Recreation leagues
    /(.*?)(Reserve[^]*)/i,
    /(.*?)(Freizeitteam[^]*)/i,
    /(.*?)(ohne Liga[^]*)/i,

    // Other common abbreviations
    /(.*?)((?:OL|VL|VS|LS|KOL|BOL|BL|RL)[^]*)/i,
  ];

  for (const pattern of leaguePatterns) {
    const match = clubName.match(pattern);
    if (match && match[1] && match[2]) {
      return {
        club: match[1].trim(),
        league: match[2].trim()
      };
    }
  }

  // No match found
  return { club: clubName, league: null };
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  Backfill League Names in athlete_season_stats           ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  console.log(`Mode: ${CONFIG.dryRun ? '🔍 DRY RUN (preview only)' : '⚡ LIVE (will update database)'}`);
  if (CONFIG.limit) console.log(`Limit: ${CONFIG.limit} records`);
  console.log('');

  // Fetch records with bad league_name (season year pattern)
  // Use pagination to get ALL records (Supabase default limit is 1000)
  console.log('Fetching records with bad league_name data...');

  let allRecords = [];
  let offset = 0;
  const pageSize = 1000;

  while (true) {
    const { data, error } = await supabase
      .from('athlete_season_stats')
      .select('id, athlete_id, season_year, club_name, league_name')
      .filter('league_name', 'neq', null)
      .range(offset, offset + pageSize - 1);

    if (error) {
      console.error(`❌ Error fetching records: ${error.message}`);
      process.exit(1);
    }

    if (!data || data.length === 0) break;

    allRecords = allRecords.concat(data);
    offset += pageSize;

    if (data.length < pageSize) break;
  }

  console.log(`Fetched ${allRecords.length} total records`);

  // Filter for bad records (league_name matches season pattern)
  const seasonPattern = /^\d{2}\/\d{2}$/;
  let badRecords = allRecords.filter(r => seasonPattern.test(r.league_name));

  console.log(`Found ${badRecords.length} records with bad league_name\n`);

  if (badRecords.length === 0) {
    console.log('✅ No bad records to fix!');
    return;
  }

  if (CONFIG.limit) {
    badRecords = badRecords.slice(0, CONFIG.limit);
    console.log(`Processing first ${badRecords.length} records...\n`);
  }

  // Process records
  const updates = [];
  const noMatch = [];

  for (const record of badRecords) {
    const { club, league } = extractLeagueFromClubName(record.club_name);

    if (league) {
      updates.push({
        id: record.id,
        old_club: record.club_name,
        old_league: record.league_name,
        new_club: club,
        new_league: league
      });
    } else {
      noMatch.push({
        id: record.id,
        club_name: record.club_name,
        league_name: record.league_name
      });
    }
  }

  console.log(`=== Results ===`);
  console.log(`Can fix: ${updates.length} records`);
  console.log(`Cannot extract league: ${noMatch.length} records\n`);

  // Show sample updates
  if (updates.length > 0 && (CONFIG.verbose || CONFIG.dryRun)) {
    console.log('=== Sample Updates (first 20) ===');
    updates.slice(0, 20).forEach(u => {
      console.log(`  "${u.old_club}" → club: "${u.new_club}", league: "${u.new_league}"`);
    });
    console.log('');
  }

  // Show records that couldn't be fixed
  if (noMatch.length > 0 && CONFIG.verbose) {
    console.log('=== Records Without Match (first 20) ===');
    noMatch.slice(0, 20).forEach(r => {
      console.log(`  club: "${r.club_name}", league: "${r.league_name}"`);
    });
    console.log('');
  }

  // Apply updates if not dry run
  if (!CONFIG.dryRun && updates.length > 0) {
    console.log('Applying updates to database...');

    let successCount = 0;
    let errorCount = 0;

    // Process in batches of 100
    const batchSize = 100;
    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize);

      for (const update of batch) {
        const { error: updateError } = await supabase
          .from('athlete_season_stats')
          .update({
            club_name: update.new_club,
            league_name: update.new_league
          })
          .eq('id', update.id);

        if (updateError) {
          errorCount++;
          if (CONFIG.verbose) {
            console.error(`  ❌ Error updating ${update.id}: ${updateError.message}`);
          }
        } else {
          successCount++;
        }
      }

      // Progress indicator
      const progress = Math.min(i + batchSize, updates.length);
      process.stdout.write(`\r  Updated ${progress}/${updates.length} records...`);
    }

    console.log('\n');
    console.log(`✅ Updated: ${successCount} records`);
    if (errorCount > 0) {
      console.log(`❌ Errors: ${errorCount} records`);
    }
  } else if (CONFIG.dryRun) {
    console.log('💡 Run without --dry-run to apply these changes');
  }

  // Summary
  console.log('\n=== Summary ===');
  console.log(`Total bad records: ${badRecords.length}`);
  console.log(`Fixable: ${updates.length} (${((updates.length / badRecords.length) * 100).toFixed(1)}%)`);
  console.log(`Cannot extract: ${noMatch.length}`);
}

main().catch(console.error);
