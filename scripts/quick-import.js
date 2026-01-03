import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const supabase = createClient(
  'https://wwomwawpxmkrykybpqok.supabase.co',
  process.env.SUPABASE_SERVICE_KEY
);

const results = JSON.parse(fs.readFileSync('scripts/college-urls-filtered.json'));

// Filter to HIGH + MEDIUM confidence
const toImport = results.filter(r => r.confidence === 'HIGH' || r.confidence === 'MEDIUM');

console.log(`Importing ${toImport.length} URLs (HIGH + MEDIUM confidence)\n`);

function detectDivision(url, school) {
  const urlLower = (url || '').toLowerCase();
  const schoolLower = (school || '').toLowerCase();

  if (urlLower.includes('njcaa')) return 'NJCAA';
  if (urlLower.includes('naia')) return 'NAIA';

  const d1 = ['fiu', 'liu', 'rutgers', 'lipscomb', 'longwood', 'stetson', 'marshall', 'quinnipiac', 'fordham', 'manhattan', 'seton'];
  const d2 = ['barry', 'lynn', 'rollins', 'incarnate', 'brevard', 'northwood', 'fmu', 'georgian'];

  if (d1.some(s => schoolLower.includes(s) || urlLower.includes(s))) return 'NCAA D1';
  if (d2.some(s => schoolLower.includes(s) || urlLower.includes(s))) return 'NCAA D2';

  return null;
}

async function run() {
  let success = 0;
  let errors = 0;
  let skipped = 0;

  for (const r of toImport) {
    const url = r.url.split('#')[0]; // Remove fragments
    const division = detectDivision(url, r.university);

    // Update athletes table
    const { data, error } = await supabase
      .from('athletes')
      .update({ college_statistics_url: url })
      .eq('id', r.id)
      .select('id');

    if (error) {
      console.log(`❌ ${r.name}: ${error.message}`);
      errors++;
      continue;
    }

    if (!data || data.length === 0) {
      console.log(`⏭️  ${r.name}: ID not found`);
      skipped++;
      continue;
    }

    // Also add to athlete_college_urls
    const { data: existing } = await supabase
      .from('athlete_college_urls')
      .select('id')
      .eq('athlete_id', r.id)
      .eq('stats_url', url)
      .single();

    if (!existing) {
      await supabase.from('athlete_college_urls').insert({
        athlete_id: r.id,
        school_name: r.university,
        stats_url: url,
        division: division,
        is_current: true,
        display_order: 1
      });
    }

    console.log(`✅ ${r.name} → ${r.university} (${division || '?'})`);
    success++;
  }

  console.log(`\n=== Summary ===`);
  console.log(`✅ Updated: ${success}`);
  console.log(`⏭️  Skipped: ${skipped}`);
  console.log(`❌ Errors: ${errors}`);
}

run();
