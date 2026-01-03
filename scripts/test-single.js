import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  const url = 'https://www.fupa.net/player/yannick-glessing-541384';
  console.log('Testing:', url);
  
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(3000);
  
  // Check for team links with seasons
  const data = await page.evaluate(() => {
    const links = document.querySelectorAll('a[href*="/team/"]');
    const results = [];
    
    for (const link of links) {
      const text = link.textContent || '';
      if (/\d{2}\/\d{2}/.test(text)) {
        results.push(text.trim().slice(0, 60));
      }
    }
    return results;
  });
  
  console.log('\nTeam links with seasons found:', data.length);
  data.slice(0, 10).forEach(t => console.log('  -', t));
  
  // Check page title
  const title = await page.title();
  console.log('\nPage title:', title);
  
  await browser.close();
}

test().catch(console.error);
