import { chromium } from 'playwright';

const url = 'https://bceagles.com/sports/mens-soccer/roster/nikita-bondar/13349';

async function testBCEagles() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log('Testing BC Eagles nested tabs...');
  console.log('URL:', url);

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2000);

  // STEP 1: Try main Stats tab
  console.log('\nStep 1: Looking for Stats tab...');
  const mainTabSelectors = [
    'button[data-toggle="tab"][data-target*="stats"]',
    'a[data-toggle="tab"][href*="stats"]',
    'a.nav-link:has-text("Stats")',
    '[role="tab"]:has-text("Stats")',
    'button:has-text("Stats")',
  ];

  for (const selector of mainTabSelectors) {
    try {
      const tab = await page.$(selector);
      if (tab) {
        const isVisible = await tab.isVisible();
        console.log(`  Found: ${selector} (visible: ${isVisible})`);
        if (isVisible) {
          await tab.click();
          await page.waitForTimeout(1500);
          console.log('  ✓ Clicked Stats tab');
          break;
        }
      }
    } catch (e) {}
  }

  // STEP 2: Try Career subtab
  console.log('\nStep 2: Looking for Career subtab...');
  const careerTabSelectors = [
    'a[href="#sidearm-roster-player-career-stats"]',
    'button[data-toggle="tab"][data-target*="career"]',
    'a[data-toggle="tab"][href*="career"]',
    'a.nav-link:has-text("Career")',
    '[role="tab"]:has-text("Career")',
    'button:has-text("Career")',
  ];

  for (const selector of careerTabSelectors) {
    try {
      const tab = await page.$(selector);
      if (tab) {
        const isVisible = await tab.isVisible();
        console.log(`  Found: ${selector} (visible: ${isVisible})`);
        if (isVisible) {
          await tab.click();
          await page.waitForTimeout(1000);
          console.log('  ✓ Clicked Career subtab');
          break;
        }
      }
    } catch (e) {}
  }

  // STEP 3: Extract stats
  console.log('\nStep 3: Extracting stats...');
  const stats = await page.evaluate(() => {
    const results = [];
    const tables = document.querySelectorAll('table');

    for (const table of tables) {
      const caption = table.querySelector('caption')?.textContent?.trim() || '';

      // Get headers
      const headerRow = table.querySelector('thead tr, tr:first-child');
      const headers = [];
      if (headerRow) {
        headerRow.querySelectorAll('th, td').forEach(cell => {
          headers.push(cell.textContent?.trim()?.toUpperCase() || '');
        });
      }

      if (headers.length > 3) {
        // Get data rows
        const rows = table.querySelectorAll('tbody tr');
        rows.forEach(tr => {
          const cells = Array.from(tr.querySelectorAll('td, th')).map(c => c.textContent?.trim() || '');
          const firstCell = cells[0]?.toUpperCase() || '';
          if (cells[0] && !['TOTAL', 'TOTALS', 'CAREER'].includes(firstCell)) {
            results.push({
              season: cells[0],
              headers: headers.join(' | '),
              cells: cells.slice(0, 8).join(', '),
              caption
            });
          }
        });
      }
    }

    return results;
  });

  console.log('Found', stats.length, 'seasons:');
  stats.forEach(s => {
    console.log(`  ${s.season}: ${s.cells}`);
    if (s.caption) console.log(`    Caption: ${s.caption}`);
  });

  // Take screenshot
  await page.screenshot({ path: '/tmp/bc-eagles-test.png', fullPage: true });
  console.log('\nScreenshot saved to /tmp/bc-eagles-test.png');

  await browser.close();
}

testBCEagles().catch(console.error);
