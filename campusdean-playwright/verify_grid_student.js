const { chromium } = require('@playwright/test');
const env = require('./config/env');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });
  const page = await context.newPage();

  await page.goto(env.baseUrl + '/Dashboard/Index', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  const sidebar = page.locator('aside.main-sidebar');
  const studentMenu = sidebar.locator('a').filter({ hasText: /Student/ }).filter({ hasNotText: /Import|Batch/ }).first();
  await studentMenu.click();
  const studentMaster = sidebar.locator('a.Cl_StudentMasterIndex, a[url="/StudentMaster/Index"]').first();
  await studentMaster.click();
  await page.waitForTimeout(3000);

  // Filter by Course and Division
  const classFilter = page.locator('button.btn.dropdown-toggle[title*="Select Class"], button:has-text("Select Class"), .filter-option').first();
  console.log('Class filter visible:', await classFilter.isVisible().catch(() => false));

  // Check rows
  const rows = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('table tbody tr')).map(r => r.innerText.trim()).filter(Boolean);
  });

  console.log(`Total rows on grid: ${rows.length}`);
  const matching = rows.filter(r => r.includes('GR481812') || r.includes('Auto') || r.includes('Sharma'));
  console.log('Matching rows:', JSON.stringify(matching, null, 2));

  await page.screenshot({ path: 'grid_verification.png', fullPage: true });
  console.log('Grid screenshot saved to grid_verification.png');
  await browser.close();
})();
