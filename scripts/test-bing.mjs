import { chromium } from 'playwright';

async function testBing() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=AutomationControlled']
  });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 720 },
  });
  const page = await context.newPage();

  // Test search for an athlete
  const query = 'Johannes Bergmann soccer Maryland';
  console.log('Searching Bing:', query);

  await page.goto('https://www.bing.com/search?q=' + encodeURIComponent(query));

  // Wait for actual search results to appear
  try {
    await page.waitForSelector('#b_results', { timeout: 10000 });
    console.log('Results container found');
  } catch (e) {
    console.log('No results container, waiting longer...');
    await page.waitForTimeout(5000);
  }

  // Save screenshot
  await page.screenshot({ path: '/tmp/bing-test.png', fullPage: true });
  console.log('Screenshot saved to /tmp/bing-test.png');

  // Get search result links specifically
  const searchResults = await page.evaluate(() => {
    const results = [];

    // Bing result links are in h2 > a elements inside #b_results
    const resultLinks = document.querySelectorAll('#b_results h2 a, .b_algo h2 a, .b_algo a');

    resultLinks.forEach(link => {
      const href = link.href;
      const text = link.textContent?.trim() || '';

      // Skip Bing internal links
      if (!href || href.includes('bing.com') || href.includes('microsoft.com')) return;

      results.push({ href, text: text.slice(0, 100) });
    });

    return results.slice(0, 15);
  });

  console.log('\nSearch results found:', searchResults.length);
  searchResults.forEach((r, i) => {
    console.log(`${i+1}. ${r.text.slice(0, 50)}`);
    console.log(`   ${r.href}`);
  });

  await browser.close();
}

testBing().catch(console.error);
