/**
 * Generate athlete list for college URL lookup
 * Queries Supabase directly and outputs JSON
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function fetchAllAthletes() {
  const allAthletes = [];
  let offset = 0;
  const batchSize = 100;

  while (true) {
    const { data, error } = await supabase
      .from('athletes')
      .select('id, first_name, last_name, university_committed, university_division, college_statistics_url')
      .in('university_division', ['NCAA D1', 'NCAA D2', 'NCAA D3', 'NAIA', 'NJCAA'])
      .not('university_committed', 'is', null)
      .range(offset, offset + batchSize - 1);

    if (error) {
      console.error('Error:', error.message);
      break;
    }

    if (!data || data.length === 0) break;

    allAthletes.push(...data);
    console.log(`Fetched ${allAthletes.length} athletes...`);

    if (data.length < batchSize) break;
    offset += batchSize;
  }

  return allAthletes;
}

async function main() {
  console.log('Generating athlete list...\n');

  const athletes = await fetchAllAthletes();
  console.log(`\nTotal: ${athletes.length} athletes`);

  // Filter out those who already have URLs and transform
  const toExport = athletes
    .filter(a => !a.college_statistics_url)
    .map(a => ({
      id: a.id,
      name: `${a.first_name} ${a.last_name}`.trim(),
      university: a.university_committed,
      division: a.university_division,
    }));

  console.log(`Need URLs: ${toExport.length} athletes`);

  // Stats by division
  const byDiv = toExport.reduce((acc, a) => {
    acc[a.division] = (acc[a.division] || 0) + 1;
    return acc;
  }, {});

  console.log('\nBy division:');
  Object.entries(byDiv).sort((a, b) => b[1] - a[1]).forEach(([d, c]) => console.log(`  ${d}: ${c}`));

  // Save
  const outPath = path.join(__dirname, 'athletes-to-lookup.json');
  fs.writeFileSync(outPath, JSON.stringify(toExport, null, 2));
  console.log(`\nSaved to: ${outPath}`);
}

main().catch(console.error);
