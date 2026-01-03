import { chromium } from 'playwright';

async function testDuckDuckGo() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Test search for an athlete
  const query = 'Johannes Bergmann soccer';
  console.log('Searching:', query);

  // Use domcontentloaded instead of networkidle (faster, more reliable)
  await page.goto('https://duckduckgo.com/?q=' + encodeURIComponent(query), {
    waitUntil: 'domcontentloaded',
    timeout: 15000,
  });

  // Wait for results to load
  await page.waitForTimeout(5000);

  // Save screenshot
  await page.screenshot({ path: '/tmp/ddg-test.png', fullPage: true });
  console.log('Screenshot saved to /tmp/ddg-test.png');

  // Get page HTML length for debugging
  const htmlLength = await page.evaluate(() => document.body.innerHTML.length);
  console.log('Page HTML length:', htmlLength);

  // Check what links are on the page
  const allLinks = await page.evaluate(() => {
    const links = [];
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.href;
      const text = link.textContent?.trim()?.slice(0, 80) || '';
      if (href.startsWith('http') && !href.includes('duckduckgo.com')) {
        links.push({ href, text });
      }
    });
    return links.slice(0, 20);
  });

  console.log('\nExternal links found:', allLinks.length);
  allLinks.forEach((l, i) => console.log((i+1) + '.', l.href.slice(0, 100), '|', l.text.slice(0, 50)));

  await browser.close();
}

testDuckDuckGo().catch(console.error);
