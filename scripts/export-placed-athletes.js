/**
 * Export Placed Athletes for College URL Lookup
 *
 * Queries Supabase for athletes with university placements
 * and exports them to JSON for the college-url-lookup.js script.
 *
 * Usage:
 *   node export-placed-athletes.js [--output athletes-to-lookup.json]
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
  outputFile: process.argv.find(arg => arg.startsWith('--output='))?.split('=')[1] || 'athletes-to-lookup.json',
  includeAll: process.argv.includes('--all'), // Include athletes without division set
};

// Initialize Supabase client
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Clean university name for better search results
function cleanUniversityName(name) {
  if (!name) return null;

  // Remove common suffixes/prefixes that don't help searching
  return name
    .replace(/\s*(NAIA|NCAA|D1|D2|D3|NJCAA)\s*/gi, '')
    .replace(/\s*only\??\s*/gi, '')
    .replace(/^(transfer from\s+)/i, '')
    .replace(/\s*\|.*$/i, '') // Remove everything after |
    .replace(/\s*-\s*(Sunrise|Main|West|East|North|South)$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Check if university name is valid for searching
function isValidUniversity(name) {
  if (!name) return false;
  const cleaned = cleanUniversityName(name);
  if (!cleaned || cleaned.length < 3) return false;

  // Skip entries that are notes, not university names
  const invalidPatterns = [
    /^only\??$/i,
    /^studying/i,
    /^no longer/i,
    /^cancelled/i,
    /^dropped/i,
    /^\?+$/,
  ];

  return !invalidPatterns.some(pattern => pattern.test(cleaned));
}

async function main() {
  console.log('Export Placed Athletes');
  console.log('=======================\n');

  // Query athletes with university placements
  let query = supabase
    .from('athletes')
    .select('id, first_name, last_name, university_committed, university_division, college_statistics_url')
    .not('university_committed', 'is', null)
    .order('last_name');

  // Filter by division unless --all is specified
  if (!CONFIG.includeAll) {
    query = query.in('university_division', ['NCAA D1', 'NCAA D2', 'NCAA D3', 'NAIA', 'NJCAA']);
  }

  const { data: athletes, error } = await query;

  if (error) {
    console.error('Error fetching athletes:', error.message);
    process.exit(1);
  }

  console.log(`Found ${athletes.length} athletes with university placements`);

  // Filter and transform
  const toExport = athletes
    .filter(a => isValidUniversity(a.university_committed))
    .filter(a => !a.college_statistics_url) // Skip if already has URL
    .map(a => ({
      id: a.id,
      name: `${a.first_name} ${a.last_name}`.trim(),
      university: cleanUniversityName(a.university_committed),
      division: a.university_division || 'Unknown',
    }));

  console.log(`Filtered to ${toExport.length} athletes needing URLs`);

  // Group by division for stats
  const byDivision = toExport.reduce((acc, a) => {
    acc[a.division] = (acc[a.division] || 0) + 1;
    return acc;
  }, {});

  console.log('\nBy division:');
  Object.entries(byDivision)
    .sort((a, b) => b[1] - a[1])
    .forEach(([div, count]) => {
      console.log(`  ${div}: ${count}`);
    });

  // Save to file
  const outputPath = path.join(__dirname, CONFIG.outputFile);
  fs.writeFileSync(outputPath, JSON.stringify(toExport, null, 2));

  console.log(`\nExported to: ${outputPath}`);
  console.log('\nNext step:');
  console.log(`  node college-url-lookup.js --input ${CONFIG.outputFile}`);
}

main().catch(console.error);
