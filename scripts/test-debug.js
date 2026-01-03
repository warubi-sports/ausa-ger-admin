import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  const url = 'https://www.fupa.net/player/nv-jano-baxmann-671846';
  console.log('Testing:', url);
  
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);
  
  // Debug: Check for team links
  const teamLinks = await page.evaluate(() => {
    const links = document.querySelectorAll('a[href*="/team/"]');
    return Array.from(links).map(l => ({
      text: l.textContent?.trim().slice(0, 60),
      hasSeason: /\d{2}\/\d{2}/.test(l.textContent || '')
    })).filter(l => l.hasSeason);
  });
  
  console.log('\nTeam links with seasons:', teamLinks.length);
  teamLinks.slice(0, 5).forEach(l => console.log('  -', l.text));
  
  // Debug: Look for "Spiele" text
  const spieleElements = await page.evaluate(() => {
    const elements = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      { acceptNode: n => n.textContent.includes('Spiele') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT }
    );
    
    let count = 0;
    while (walker.nextNode() && count < 10) {
      const text = walker.currentNode.textContent?.trim();
      if (text) {
        elements.push(text.slice(0, 50));
        count++;
      }
    }
    return elements;
  });
  
  console.log('\n"Spiele" text nodes:', spieleElements.length);
  spieleElements.forEach(t => console.log('  -', t));
  
  // Debug: Get full container text around stats
  const containers = await page.evaluate(() => {
    const links = document.querySelectorAll('a[href*="/team/"]');
    const results = [];
    
    for (const link of links) {
      const text = link.textContent || '';
      if (!/\d{2}\/\d{2}/.test(text)) continue;
      
      // Go up 4 levels
      let container = link;
      for (let i = 0; i < 4; i++) {
        if (container.parentElement) container = container.parentElement;
      }
      
      const containerText = container.textContent || '';
      if (containerText.includes('Bilanz:')) continue;
      
      results.push({
        linkText: text.slice(0, 50),
        containerHasSpiele: containerText.includes('Spiele'),
        containerStart: containerText.slice(0, 150)
      });
      
      if (results.length >= 5) break;
    }
    return results;
  });
  
  console.log('\nContainer analysis:');
  containers.forEach(c => {
    console.log('  Link:', c.linkText);
    console.log('  Has Spiele:', c.containerHasSpiele);
    console.log('  Container:', c.containerStart);
    console.log('');
  });
  
  await browser.close();
}

test().catch(console.error);
