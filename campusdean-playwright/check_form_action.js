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

  const formInfo = await page.evaluate(() => {
    const f = document.querySelector('form');
    return {
      action: f ? f.action : null,
      method: f ? f.method : null,
      id: f ? f.id : null,
      onsubmit: f ? f.getAttribute('onsubmit') : null
    };
  });

  console.log('FORM INFO:', JSON.stringify(formInfo, null, 2));
  await browser.close();
})();
