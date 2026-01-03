// Test the exact regex logic from the scraper
const testCases = [
  "Dortmund IIRegionalliga West 19/201Spiele0Tore0Assists",
  "19/2012Spiele1Tore0Assists",
  "18/190Spiele0Tore0Assists"
];

for (const text of testCases) {
  console.log('Input:', text);
  
  const seasonMatch = text.match(/(\d{2}\/\d{2})/);
  if (!seasonMatch) {
    console.log('  No season match\n');
    continue;
  }
  
  console.log('  Season found:', seasonMatch[1]);
  
  const parts = text.split(seasonMatch[1]);
  const afterSeason = parts[1] || '';
  console.log('  After season:', JSON.stringify(afterSeason));
  
  const gamesMatch = afterSeason.match(/^(\d+)\s*Spiele/);
  console.log('  Games match:', gamesMatch ? gamesMatch[1] : 'NO MATCH');
  console.log('');
}
