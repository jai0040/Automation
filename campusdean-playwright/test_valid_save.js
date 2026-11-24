const { chromium } = require('@playwright/test');
const { student: studentData } = require('./utils/testData');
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
  await page.waitForTimeout(2000);

  const addBtn = page.getByRole('button', { name: /Add Student/i }).or(page.getByText(/Add Student/)).first();
  await addBtn.click();
  await page.waitForTimeout(2000);

  // Set Standard and Division using jQuery & selectpicker
  console.log('Setting Standard and Division via selectpicker...');
  await page.evaluate(() => {
    // Find option for Sem - 1
    const stdSelect = document.querySelector('#SchoolStandardID');
    const sem1 = Array.from(stdSelect.options).find(o => o.text.includes('Sem - 1'));
    if (sem1) {
      $('#SchoolStandardID').val(sem1.value).selectpicker('refresh').trigger('change');
      if (typeof FillDivision === 'function') FillDivision();
    }
  });

  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    const divSelect = document.querySelector('#StandardDivisionID');
    const divA = Array.from(divSelect.options).find(o => o.text.trim() === 'A');
    if (divA) {
      $('#StandardDivisionID').val(divA.value).selectpicker('refresh').trigger('change');
    }
  });

  // Check their values
  const selVals = await page.evaluate(() => {
    return {
      stdVal: $('#SchoolStandardID').val(),
      divVal: $('#StandardDivisionID').val(),
      stdText: $('#SchoolStandardID option:selected').text(),
      divText: $('#StandardDivisionID option:selected').text()
    };
  });
  console.log('Selected values:', JSON.stringify(selVals, null, 2));

  // Fill minimal required to test ValidateSaveData
  await page.locator('#CurAddressMobileNo').fill('9876543210');
  await page.locator('#strBirthDate').fill('25/09/2003');
  await page.evaluate(() => {
    $('#CurAddressIsSmsSend').prop('checked', true).trigger('change');
  });

  const isValid = await page.evaluate(() => {
    return typeof ValidateSaveData === 'function' ? ValidateSaveData() : 'N/A';
  });
  console.log('ValidateSaveData() returns:', isValid);

  await browser.close();
})();
