import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto('https://www.fupa.net/player/nv-sebastian-brey-165574', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(2000);

  // Debug: See what team links exist
  const debug = await page.evaluate(() => {
    const teamLinks = document.querySelectorAll('a[href*="/team/"]');
    const results = [];

    for (const link of teamLinks) {
      const href = link.getAttribute('href');
      const text = link.textContent?.trim().slice(0, 80);
      const childCount = link.querySelectorAll('div, span').length;

      // Check parent for stats
      const parent = link.closest('div')?.parentElement;
      const parentText = parent?.textContent?.slice(0, 100) || 'no parent';

      results.push({
        href: href,
        text: text,
        childCount: childCount,
        hasSpiele: parentText.includes('Spiele')
      });
    }

    return results.slice(0, 20); // First 20
  });

  console.log('Team links found:', debug.length);
  debug.forEach((d, i) => {
    console.log(i + ': ' + d.text);
    console.log('   href: ' + d.href);
    console.log('   children: ' + d.childCount + ', hasSpiele: ' + d.hasSpiele);
  });

  await browser.close();
}

test().catch(console.error);
