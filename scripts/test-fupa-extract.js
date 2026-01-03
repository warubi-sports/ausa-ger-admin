/**
 * Quick test: Verify FuPa stats extraction
 * Tests the same parsing logic as fupa-stats-scraper.js
 */
import { chromium } from 'playwright';

const TEST_URLS = [
  'https://www.fupa.net/player/tim-berger-630410'
];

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

async function extractStats(page, url) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1500);

  // Handle cookie consent
  try {
    await page.evaluate(() => {
      const btn = document.querySelector('.cmpboxbtnyes, #cmpwelcomebtnyes a');
      if (btn) btn.click();
    });
    await page.waitForTimeout(1000);
  } catch(e) {}

  const title = await page.title();
  const playerName = title.split('-')[0].trim();

  // Extract stats using FuPa's HTML structure
  const seasonData = await page.evaluate(() => {
    const results = [];
    const allDivs = document.querySelectorAll('div');

    for (const div of allDivs) {
      const text = div.textContent || '';

      if (!/\d{2}\/\d{2}/.test(text) || !text.includes('Spiele')) continue;
      if (text.length > 200) continue;

      const seasonMatch = text.match(/(\d{2}\/\d{2})/);
      if (!seasonMatch) continue;

      // Parse stats AFTER the season pattern to avoid "25/262Spiele" → games=262 bug
      const afterSeason = text.split(/\d{2}\/\d{2}/)[1] || '';
      const gamesMatch = afterSeason.match(/^(\d+)\s*Spiele/);
      const goalsMatch = afterSeason.match(/(\d+)\s*Tore/);
      const assistsMatch = afterSeason.match(/(\d+)\s*Assists/);

      // Extract league
      const leaguePatterns = [
        /(\w*liga\s*\d*\s*\(?[A-Za-z]?\)?)/i,
        /(\w*klasse\s*\d*)/i
      ];

      let leagueName = seasonMatch[1];
      for (const pattern of leaguePatterns) {
        const match = text.match(pattern);
        if (match) {
          leagueName = match[1].trim() + ' ' + seasonMatch[1];
          break;
        }
      }

      // Extract club
      let clubName = '';
      const clubLink = div.querySelector('a[href*="/team/"]');
      if (clubLink) {
        clubName = clubLink.textContent?.trim() || '';
      }

      results.push({
        seasonText: seasonMatch[1],
        leagueName: leagueName,
        clubName: clubName,
        gamesPlayed: gamesMatch ? parseInt(gamesMatch[1]) : 0,
        goals: goalsMatch ? parseInt(goalsMatch[1]) : 0,
        assists: assistsMatch ? parseInt(assistsMatch[1]) : 0
      });
    }

    // Dedupe
    const seen = new Map();
    for (const r of results) {
      const key = r.seasonText + '|' + r.clubName;
      const existing = seen.get(key);
      if (!existing || (r.gamesPlayed > 0 && existing.gamesPlayed === 0)) {
        seen.set(key, r);
      }
    }

    return Array.from(seen.values());
  });

  return {
    playerName,
    seasons: seasonData
      .map(s => ({ ...s, seasonYear: parseSeasonYear(s.seasonText) }))
      .filter(s => s.seasonYear)
      .sort((a, b) => b.seasonYear - a.seasonYear)
      .slice(0, 6)
  };
}

async function test() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  FuPa Stats Extraction Test                              ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  for (const url of TEST_URLS) {
    console.log('Testing:', url);

    const stats = await extractStats(page, url);

    console.log('\n  Player:', stats.playerName);
    console.log('  Seasons found:', stats.seasons.length);
    console.log('  ─────────────────────────────────────────────');

    stats.seasons.forEach(s => {
      const line = [
        s.seasonYear,
        s.clubName.padEnd(20).slice(0, 20),
        s.gamesPlayed + 'G',
        s.goals + '⚽',
        s.assists + '🅰️'
      ].join('  ');
      console.log(' ', line);
    });

    console.log('\n');
  }

  await browser.close();
  console.log('✓ Test complete!');
}

test().catch(console.error);
