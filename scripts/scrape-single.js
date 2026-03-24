import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://wwomwawpxmkrykybpqok.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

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

async function scrapeAthlete(url, athleteId, placementYear) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log('Scraping:', url);
  
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  
  const seasonData = await page.evaluate(() => {
    const results = [];
    const seen = new Set();
    const teamLinks = document.querySelectorAll('a[href*="/team/"]');

    for (const link of teamLinks) {
      const linkText = link.textContent || '';
      const seasonMatch = linkText.match(/(\d{2}\/\d{2})/);
      if (!seasonMatch) continue;

      let container = link;
      for (let i = 0; i < 4; i++) {
        if (container.parentElement) container = container.parentElement;
      }

      const containerText = container.textContent || '';
      if (containerText.includes('Bilanz:')) continue;

      const parts = containerText.split(seasonMatch[1]);
      const afterSeason = parts[1] || '';

      const gamesMatch = afterSeason.match(/^(\d+)\s*Spiele/);
      const goalsMatch = afterSeason.match(/(\d+)\s*Tore/);
      const assistsMatch = afterSeason.match(/(\d+)\s*Assists/);

      if (!gamesMatch) continue;

      let clubName = '';
      let leagueName = '';

      const childDivs = link.querySelectorAll('div');
      if (childDivs.length >= 2) {
        clubName = childDivs[0]?.textContent?.trim() || '';
        leagueName = childDivs[1]?.textContent?.trim() || '';
      }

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

  await browser.close();

  const seasons = seasonData
    .map(s => ({ ...s, seasonYear: parseSeasonYear(s.seasonText) }))
    .filter(s => s.seasonYear)
    .filter(s => {
      const club = (s.clubName || '').toLowerCase();
      const league = (s.leagueName || '').toLowerCase();
      if (club.includes('futsal') || league.includes('futsal')) {
        console.log(`  Skipping Futsal: ${s.clubName} / ${s.leagueName}`);
        return false;
      }
      if (!s.gamesPlayed || s.gamesPlayed === 0) {
        console.log(`  Skipping 0 GP: ${s.clubName} / ${s.leagueName}`);
        return false;
      }
      return true;
    })
    .sort((a, b) => b.seasonYear - a.seasonYear);

  console.log(`Found ${seasons.length} seasons`);
  
  if (seasons.length === 0) return;

  // Delete existing and insert new
  await supabase.from('athlete_season_stats').delete().eq('athlete_id', athleteId);
  
  const rows = seasons.map(s => ({
    athlete_id: athleteId,
    season_year: s.seasonYear,
    club_name: s.clubName,
    league_name: s.leagueName,
    games_played: s.gamesPlayed,
    goals: s.goals,
    assists: s.assists,
    minutes_played: 0,
    stats_url: url,
    is_pre_college: placementYear ? s.seasonYear <= placementYear : null
  }));

  const { error } = await supabase.from('athlete_season_stats').insert(rows);
  if (error) {
    console.error('Insert error:', error.message);
    return;
  }

  // Update athlete
  await supabase.from('athletes').update({ stats_last_scraped_at: new Date().toISOString() }).eq('id', athleteId);
  
  console.log('✅ Saved', seasons.length, 'seasons');
  seasons.forEach(s => {
    const marker = placementYear && s.seasonYear <= placementYear ? '📚' : '🎓';
    console.log(`  ${marker} ${s.seasonYear}: ${s.clubName} - ${s.gamesPlayed}G ${s.goals}⚽ ${s.assists}🅰️`);
  });
}

// Get Yannick Glessing's athlete ID and scrape
async function main() {
  const { data: athlete } = await supabase
    .from('athletes')
    .select('id, first_name, last_name, placement_year_num')
    .ilike('last_name', 'Glessing')
    .single();
  
  if (!athlete) {
    console.error('Athlete not found');
    return;
  }
  
  console.log(`Found: ${athlete.first_name} ${athlete.last_name} (placed: ${athlete.placement_year_num})`);
  await scrapeAthlete('https://www.fupa.net/player/yannick-glessing-541384', athlete.id, athlete.placement_year_num);
}

main().catch(console.error);
