/**
 * Filter college-results.json for valid athletics URLs
 * and output candidates for database import
 */

import fs from 'fs';

const results = JSON.parse(fs.readFileSync('scripts/college-results.json', 'utf8'));

// Valid athletics domain patterns
const validPatterns = [
  /sidearmsports/i,
  /athletics\./i,
  /\/roster\//i,
  /\/sports\//i,
  /herdzone\.com/i,
  /scarletknights/i,
  /lipscomb/i,
  /gonorth/i,
  /crusaders/i,
  /hawks\.athletics/i,
  /lions\.athletics/i,
  /panthers\.athletics/i,
  /eagles\.athletics/i,
  /tigers\.athletics/i,
  /jaguars\.athletics/i,
  /prestomoncloud/i,
  /sidearmstats/i
];

// Invalid patterns to exclude (social media, fundraising, etc.)
const invalidPatterns = [
  /gofundme/i,
  /sitemaps/i,
  /facebook\.com/i,
  /twitter\.com/i,
  /instagram\.com/i,
  /linkedin\.com/i,
  /youtube\.com/i,
  /wikipedia/i,
  /maxpreps/i,
  /eliteprospects/i,
  /transfermarkt/i,
  /fupa\.net/i  // We already have FuPa, need college stats
];

const validResults = results.filter(r => {
  if (!r.url) return false;
  if (invalidPatterns.some(p => p.test(r.url))) return false;
  return validPatterns.some(p => p.test(r.url));
});

console.log('=== College URL Filter Results ===\n');
console.log(`Total results: ${results.length}`);
console.log(`With URLs: ${results.filter(r => r.url).length}`);
console.log(`Valid athletics URLs: ${validResults.length}\n`);

// Count by confidence
const byConf = {};
validResults.forEach(r => { byConf[r.confidence] = (byConf[r.confidence] || 0) + 1; });
console.log('By confidence:', byConf);
console.log('');

// Group and display
console.log('=== HIGH Confidence ===');
validResults.filter(r => r.confidence === 'HIGH').forEach(r => {
  console.log(`${r.name} | ${r.university}`);
  console.log(`  ${r.url}`);
});

console.log('\n=== MEDIUM Confidence (first 20) ===');
validResults.filter(r => r.confidence === 'MEDIUM').slice(0, 20).forEach(r => {
  console.log(`${r.name} | ${r.university}`);
  console.log(`  ${r.url}`);
});

// Save filtered results
const outputPath = 'scripts/college-urls-filtered.json';
fs.writeFileSync(outputPath, JSON.stringify(validResults, null, 2));
console.log(`\n✅ Saved ${validResults.length} filtered URLs to ${outputPath}`);
