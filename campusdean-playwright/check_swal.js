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

  // Click Save without filling to see the sweet alert
  await page.locator('#btnSaveStudent').click();
  await page.waitForTimeout(1000);

  const swalInfo = await page.evaluate(() => {
    const title = document.querySelector('.sweet-alert h2, .swal2-title');
    const text = document.querySelector('.sweet-alert p, .swal2-content');
    return {
      title: title ? title.innerText : null,
      text: text ? text.innerText : null,
      fullHtml: document.querySelector('.sweet-alert, .swal2-modal') ? document.querySelector('.sweet-alert, .swal2-modal').outerHTML : null
    };
  });

  console.log('SWAL INFO:', JSON.stringify(swalInfo, null, 2));
  await browser.close();
})();
