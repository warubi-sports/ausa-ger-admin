/**
 * Check for bad league_name data (season years instead of actual league names)
 *
 * Usage: node scripts/check-bad-league-data.js
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

async function checkBadData() {
  console.log('Checking athlete_season_stats for bad league_name data...\n');

  // Fetch all records (paginated)
  let allRecords = [];
  let offset = 0;
  const pageSize = 1000;

  while (true) {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/athlete_season_stats?select=league_name,season_year,club_name,athlete_id&offset=${offset}&limit=${pageSize}`,
      {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
      }
    );

    if (!response.ok) {
      console.error('Error fetching data:', response.status, await response.text());
      return;
    }

    const data = await response.json();
    if (data.length === 0) break;

    allRecords = allRecords.concat(data);
    offset += pageSize;

    if (data.length < pageSize) break;
  }

  console.log(`Total records in athlete_season_stats: ${allRecords.length}\n`);

  // Pattern for bad data: league_name matches season year pattern (e.g., "24/25", "23/24")
  const seasonPattern = /^\d{2}\/\d{2}$/;

  const badRecords = allRecords.filter(r => r.league_name && seasonPattern.test(r.league_name));
  const nullLeague = allRecords.filter(r => !r.league_name);
  const goodRecords = allRecords.filter(r => r.league_name && !seasonPattern.test(r.league_name));

  console.log('=== Summary ===');
  console.log(`Bad records (league_name = "XX/XX" season pattern): ${badRecords.length}`);
  console.log(`Null/empty league_name: ${nullLeague.length}`);
  console.log(`Good records (proper league names): ${goodRecords.length}`);

  if (badRecords.length > 0) {
    console.log('\n=== Bad Records Examples (first 10) ===');
    badRecords.slice(0, 10).forEach(r => {
      console.log(`  Season ${r.season_year}: ${r.club_name} - league: "${r.league_name}" ❌`);
    });

    // Group by season pattern
    const byLeague = {};
    badRecords.forEach(r => {
      byLeague[r.league_name] = (byLeague[r.league_name] || 0) + 1;
    });
    console.log('\n=== Bad League Values Distribution ===');
    Object.entries(byLeague).sort((a, b) => b[1] - a[1]).forEach(([league, count]) => {
      console.log(`  "${league}": ${count} records`);
    });
  }

  if (goodRecords.length > 0) {
    console.log('\n=== Good Records Examples (first 10) ===');
    goodRecords.slice(0, 10).forEach(r => {
      console.log(`  Season ${r.season_year}: ${r.club_name} - league: "${r.league_name}" ✅`);
    });

    // Show unique good league names
    const uniqueLeagues = [...new Set(goodRecords.map(r => r.league_name))].sort();
    console.log(`\n=== Unique Good League Names (${uniqueLeagues.length} total) ===`);
    uniqueLeagues.slice(0, 20).forEach(l => console.log(`  - ${l}`));
    if (uniqueLeagues.length > 20) {
      console.log(`  ... and ${uniqueLeagues.length - 20} more`);
    }
  }
}

// Check for anon key
if (!SUPABASE_ANON_KEY) {
  console.error('Missing SUPABASE_ANON_KEY or VITE_SUPABASE_ANON_KEY environment variable');
  console.log('\nTry: node --env-file=../.env scripts/check-bad-league-data.js');
  process.exit(1);
}

checkBadData().catch(console.error);
