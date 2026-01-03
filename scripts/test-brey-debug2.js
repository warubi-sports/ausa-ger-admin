import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto('https://www.fupa.net/player/nv-sebastian-brey-165574', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(2000);

  // Debug: Check sibling structure
  const debug = await page.evaluate(() => {
    const teamLinks = document.querySelectorAll('a[href*="/team/"]');
    const results = [];

    for (const link of teamLinks) {
      const text = link.textContent?.trim().slice(0, 50);

      // Check the parent container and its children
      const parent = link.parentElement;
      const parentHTML = parent?.innerHTML?.slice(0, 200) || 'none';

      // Look for nextSibling
      const nextSibling = link.nextElementSibling;
      const siblingText = nextSibling?.textContent || 'no sibling';

      // Check if sibling has stats
      const hasSpiele = siblingText.includes('Spiele');

      results.push({
        linkText: text,
        siblingText: siblingText.slice(0, 60),
        hasSpiele: hasSpiele
      });
    }

    return results.slice(0, 5); // First 5
  });

  console.log('Sibling analysis:\n');
  debug.forEach((d, i) => {
    console.log(i + ': ' + d.linkText);
    console.log('   sibling: ' + d.siblingText);
    console.log('   hasSpiele: ' + d.hasSpiele);
    console.log('');
  });

  await browser.close();
}

test().catch(console.error);
