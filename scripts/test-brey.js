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
    const teamLinks = document.querySelectorAll('a[href*="/team/"]');

    for (const link of teamLinks) {
      const linkText = link.textContent || '';
      const seasonMatch = linkText.match(/(\d{2}\/\d{2})/);
      if (!seasonMatch) continue;

      let clubName = '';
      let leagueName = '';

      const childDivs = link.querySelectorAll('div, span');
      if (childDivs.length >= 2) {
        clubName = childDivs[0]?.textContent?.trim() || '';
        leagueName = childDivs[1]?.textContent?.trim() || '';
      } else {
        const textWithoutSeason = linkText.replace(/\d{2}\/\d{2}/, '').trim();
        clubName = textWithoutSeason;
        leagueName = seasonMatch[1];
      }

      const parent = link.closest('div')?.parentElement || link.parentElement;
      if (!parent) continue;

      const parentText = parent.textContent || '';
      const afterSeason = parentText.split(/\d{2}\/\d{2}/)[1] || '';
      const gamesMatch = afterSeason.match(/(\d+)\s*Spiele/);
      const goalsMatch = afterSeason.match(/(\d+)\s*Tore/);
      const assistsMatch = afterSeason.match(/(\d+)\s*Assists/);

      if (gamesMatch) {
        results.push({
          seasonText: seasonMatch[1],
          leagueName: leagueName || seasonMatch[1],
          clubName: clubName || 'Unknown',
          gamesPlayed: parseInt(gamesMatch[1]) || 0,
          goals: goalsMatch ? parseInt(goalsMatch[1]) : 0,
          assists: assistsMatch ? parseInt(assistsMatch[1]) : 0
        });
      }
    }

    // Dedupe by stats
    const seen = new Map();
    for (const r of results) {
      const key = r.seasonText + '|' + r.gamesPlayed + '|' + r.goals + '|' + r.assists;
      const existing = seen.get(key);
      if (!existing || r.clubName.length > existing.clubName.length) {
        seen.set(key, r);
      }
    }

    return Array.from(seen.values());
  });

  const seasons = seasonData
    .map(s => ({ ...s, seasonYear: parseSeasonYear(s.seasonText) }))
    .filter(s => s.seasonYear)
    .sort((a, b) => b.seasonYear - a.seasonYear);

  console.log('\nSebastian Brey - Found ' + seasons.length + ' seasons:\n');
  seasons.forEach(s => {
    const club = (s.clubName + '                         ').slice(0, 25);
    const league = (s.leagueName + '                         ').slice(0, 25);
    console.log('  ' + s.seasonYear + ' | ' + club + ' | ' + league + ' | ' + s.gamesPlayed + 'G ' + s.goals + 'g ' + s.assists + 'a');
  });

  await browser.close();
}

test().catch(console.error);
