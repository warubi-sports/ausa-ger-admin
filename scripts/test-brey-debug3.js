import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto('https://www.fupa.net/player/nv-sebastian-brey-165574', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(2000);

  // Debug: Check parent's sibling structure
  const debug = await page.evaluate(() => {
    const teamLinks = document.querySelectorAll('a[href*="/team/"]');
    const results = [];

    for (const link of teamLinks) {
      const text = link.textContent?.trim().slice(0, 40);

      // The link is wrapped in a div, the stats are in a sibling div
      const linkWrapper = link.parentElement;
      const wrapperSibling = linkWrapper?.nextElementSibling;
      const siblingText = wrapperSibling?.textContent || 'no wrapper sibling';

      // Also check grandparent
      const grandparent = linkWrapper?.parentElement;
      const grandparentText = grandparent?.textContent?.slice(0, 100) || 'no grandparent';

      results.push({
        linkText: text,
        wrapperSiblingText: siblingText.slice(0, 60),
        grandparentHasSpiele: grandparentText.includes('Spiele')
      });
    }

    return results.slice(0, 5);
  });

  console.log('Parent sibling analysis:\n');
  debug.forEach((d, i) => {
    console.log(i + ': ' + d.linkText);
    console.log('   wrapper sibling: ' + d.wrapperSiblingText);
    console.log('   grandparent has Spiele: ' + d.grandparentHasSpiele);
    console.log('');
  });

  await browser.close();
}

test().catch(console.error);
