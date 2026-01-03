import { chromium } from 'playwright';

function parseSeasonYear(text) {
  if (!text) return null;
  const slashMatch = text.match(/(\d{2,4})\/(\d{2})/);
  if (slashMatch) {
    let endYear = parseInt(slashMatch[2]);
    if (endYear < 100) endYear += 2000;
    return endYear;
  }
  return null;
}

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto('https://www.fupa.net/player/nv-sebastian-brey-165574', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(2000);

  const seasonData = await page.evaluate(() => {
    const results = [];
    const seen = new Set();

    // Find all team links with season pattern
    const teamLinks = document.querySelectorAll('a[href*="/team/"]');

    for (const link of teamLinks) {
      const linkText = link.textContent || '';
      const seasonMatch = linkText.match(/(\d{2}\/\d{2})/);
      if (!seasonMatch) continue;

      // Get the ancestor that contains both link and stats
      let container = link;
      for (let i = 0; i < 4; i++) {
        if (container.parentElement) container = container.parentElement;
      }

      const containerText = container.textContent || '';

      // Skip if this is the summary section
      if (containerText.includes('Bilanz:')) continue;

      // Split text at the season to get stats AFTER it
      // This avoids "24/257Spiele" -> "257" bug
      const parts = containerText.split(seasonMatch[1]);
      const afterSeason = parts[1] || '';

      // Stats should immediately follow the season: "7Spiele0Tore0Assists"
      const gamesMatch = afterSeason.match(/^(\d+)\s*Spiele/);
      const goalsMatch = afterSeason.match(/(\d+)\s*Tore/);
      const assistsMatch = afterSeason.match(/(\d+)\s*Assists/);

      if (!gamesMatch) continue;

      // Extract club and league from link
      let clubName = '';
      let leagueName = '';

      const childDivs = link.querySelectorAll('div');
      if (childDivs.length >= 2) {
        clubName = childDivs[0]?.textContent?.trim() || '';
        leagueName = childDivs[1]?.textContent?.trim() || '';
      }

      if (!clubName) {
        const beforeSeason = linkText.split(/\d{2}\/\d{2}/)[0] || '';
        const leaguePatterns = [
          /(.*?)((?:Bundes|Regional|Ober|Landes|Bezirks|Kreis)liga[^]*)/i,
          /(.*?)((?:Landes|Kreis|Bezirks)klasse[^]*)/i,
          /(.*?)(U\d{2}[^]*)/i
        ];

        for (const pattern of leaguePatterns) {
          const match = beforeSeason.match(pattern);
          if (match) {
            clubName = match[1].trim();
            leagueName = match[2].trim();
            break;
          }
        }

        if (!clubName) clubName = beforeSeason.trim();
      }

      // Unique key
      const key = seasonMatch[1] + '|' + gamesMatch[1] + '|' + (goalsMatch?.[1] || 0) + '|' + (assistsMatch?.[1] || 0);
      if (seen.has(key)) continue;
      seen.add(key);

      results.push({
        seasonText: seasonMatch[1],
        clubName: clubName || 'Unknown',
        leagueName: leagueName || seasonMatch[1],
        gamesPlayed: parseInt(gamesMatch[1]) || 0,
        goals: goalsMatch ? parseInt(goalsMatch[1]) : 0,
        assists: assistsMatch ? parseInt(assistsMatch[1]) : 0
      });
    }

    return results;
  });

  const seasons = seasonData
    .map(s => ({ ...s, seasonYear: parseSeasonYear(s.seasonText) }))
    .filter(s => s.seasonYear)
    .sort((a, b) => b.seasonYear - a.seasonYear);

  console.log('\nSebastian Brey - Found ' + seasons.length + ' unique seasons:\n');
  seasons.forEach(s => {
    const club = (s.clubName + '                         ').slice(0, 20);
    const league = (s.leagueName + '                         ').slice(0, 25);
    console.log('  ' + s.seasonYear + ' | ' + club + ' | ' + league + ' | ' + s.gamesPlayed + 'G ' + s.goals + 'g ' + s.assists + 'a');
  });

  await browser.close();
}

test().catch(console.error);
