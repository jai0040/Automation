const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });
  const page = await context.newPage();
  await page.goto('https://staging.campusdean.com/Dashboard/Index', { waitUntil: 'domcontentloaded' });
  
  const sidebar = page.locator('aside.main-sidebar');
  const studentMenu = sidebar.locator('a').filter({ hasText: /Student/ }).filter({ hasNotText: /Import|Batch/ }).first();
  await studentMenu.click();
  const studentMaster = sidebar.locator('a.Cl_StudentMasterIndex, a[url="/StudentMaster/Index"]').first();
  await studentMaster.click();
  await page.waitForTimeout(2000);

  const addBtn = page.getByRole('button', { name: /Add Student/i }).or(page.getByText(/Add Student/)).first();
  await addBtn.click();
  await page.waitForTimeout(2000);

  const fnSource = await page.evaluate(() => {
    return typeof ValidateSaveData === 'function' ? ValidateSaveData.toString() : 'ValidateSaveData is not a function';
  });

  console.log('ValidateSaveData function source:\n', fnSource.slice(0, 3000));
  await browser.close();
})();
