import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto('https://www.fupa.net/player/nv-sebastian-brey-165574', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(2000);

  // Find all elements containing "Spiele" and trace to nearest team link
  const debug = await page.evaluate(() => {
    const results = [];

    // Find elements containing "Spiele"
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      { acceptNode: n => n.textContent.includes('Spiele') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT }
    );

    let count = 0;
    while (walker.nextNode() && count < 20) {
      const textNode = walker.currentNode;
      const parent = textNode.parentElement;

      // Look for nearby team link by going up the tree
      let container = parent;
      let teamLink = null;
      let depth = 0;

      while (container && depth < 10) {
        teamLink = container.querySelector('a[href*="/team/"]');
        if (teamLink) break;
        container = container.parentElement;
        depth++;
      }

      if (teamLink) {
        const linkText = teamLink.textContent?.trim().slice(0, 50);
        const statsText = parent?.textContent?.trim().slice(0, 30);

        // Only count if link has season pattern
        if (/\d{2}\/\d{2}/.test(linkText)) {
          results.push({
            linkText: linkText,
            statsText: statsText,
            depth: depth
          });
          count++;
        }
      }
    }

    return results;
  });

  console.log('Stats elements found:', debug.length, '\n');
  debug.forEach((d, i) => {
    console.log(i + ': ' + d.linkText);
    console.log('   stats: ' + d.statsText);
    console.log('   depth: ' + d.depth);
    console.log('');
  });

  await browser.close();
}

test().catch(console.error);
