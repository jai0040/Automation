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

  const info = await page.evaluate(() => {
    const btn = document.querySelector('#btnSaveStudent');
    const f = btn ? btn.closest('form') : null;
    return {
      btnFound: !!btn,
      formId: f ? f.id : null,
      formAction: f ? f.action : null,
      formMethod: f ? f.method : null,
      formName: f ? f.name : null,
      allForms: Array.from(document.querySelectorAll('form')).map(x => ({ id: x.id, action: x.action }))
    };
  });

  console.log('STUDENT SAVE FORM:', JSON.stringify(info, null, 2));
  await browser.close();
})();
