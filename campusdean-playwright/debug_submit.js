const { chromium } = require('@playwright/test');
const { student: studentData } = require('./utils/testData');
const env = require('./config/env');

async function selectBootstrap(page, dataId, text) {
  if (!text) return;
  const container = page.locator(`.btn-group:has(button[data-id="${dataId}"])`).first();
  const btn = container.locator(`button[data-id="${dataId}"]`).first();
  await btn.click({ timeout: 1500 }).catch(() => {});
  await page.waitForTimeout(200);

  const exactOption = container.locator('.dropdown-menu li a').filter({ hasText: new RegExp(`^\\s*${text}\\s*$`, 'i') }).first();
  if (await exactOption.isVisible({ timeout: 1000 }).catch(() => false)) {
    await exactOption.click();
    await page.waitForTimeout(200);
    return;
  }
  const subOption = container.locator('.dropdown-menu li a').filter({ hasText: new RegExp(text, 'i') }).first();
  if (await subOption.isVisible({ timeout: 1000 }).catch(() => false)) {
    await subOption.click();
    await page.waitForTimeout(200);
    return;
  }
  await btn.click().catch(() => {});
}

async function fillInput(page, selector, value) {
  if (value === undefined || value === null || value === '') return;
  const input = page.locator(selector).first();
  const filled = await input.fill(String(value), { timeout: 1000 }).then(() => true).catch(() => false);
  if (!filled) {
    await page.evaluate(({ sel, val }) => {
      const el = document.querySelector(sel);
      if (el) {
        el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, { sel: selector, val: String(value) }).catch(() => {});
  }
}

async function checkInput(page, selector, check = true) {
  await page.evaluate(({ sel, chk }) => {
    const el = document.querySelector(sel);
    if (el && el.checked !== chk) {
      el.checked = chk;
      if (typeof $ !== 'undefined') {
        $(el).trigger('change');
      } else {
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }, { sel: selector, chk: check });
}

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });
  const page = await context.newPage();

  page.on('dialog', async (dlg) => {
    console.log(`[DIALOG EVENT] Type: ${dlg.type()}, Message: "${dlg.message()}"`);
    await dlg.accept();
  });

  page.on('response', async (resp) => {
    const url = resp.url();
    if (url.includes('StudentMaster') || url.includes('Create') || url.includes('Save')) {
      console.log(`[HTTP RESPONSE] Status: ${resp.status()} URL: ${url}`);
      try {
        const text = await resp.text();
        console.log(`[HTTP BODY]: ${text.slice(0, 500)}`);
      } catch {}
    }
  });

  await page.goto(env.baseUrl + '/Dashboard/Index', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const sidebar = page.locator('aside.main-sidebar');
  const studentMenu = sidebar.locator('a').filter({ hasText: /Student/ }).filter({ hasNotText: /Import|Batch/ }).first();
  await studentMenu.click();
  const studentMaster = sidebar.locator('a.Cl_StudentMasterIndex, a[url="/StudentMaster/Index"]').first();
  await studentMaster.click();
  await page.waitForTimeout(2000);

  const addBtn = page.getByRole('button', { name: /Add Student/i }).or(page.getByText(/Add Student/)).first();
  await addBtn.click();
  await page.waitForTimeout(2000);

  const d = studentData.defaults;
  const grNo = `GR${Date.now().toString().slice(-6)}`;
  const firstName = studentData.namePrefix;
  const middleName = d.middle;
  const lastName = 'Sharma';

  console.log(`Creating Student: ${firstName} ${middleName} ${lastName} with GR: ${grNo}`);

  // TAB 1
  await fillInput(page, '#GRNo', grNo);
  await selectBootstrap(page, 'SchoolStandardID', env.studentCourse);
  await page.waitForTimeout(1000);
  await selectBootstrap(page, 'StandardDivisionID', env.studentDivision);
  await fillInput(page, '#FirstName', firstName);
  await fillInput(page, '#MiddleName', middleName);
  await fillInput(page, '#LastName', lastName);
  await selectBootstrap(page, 'GenderID', d.gender);
  await page.locator('#strBirthDate').fill(d.dob);
  await page.locator('#strBirthDate').press('Tab');

  await fillInput(page, '#BirthPlace', d.placeOfBirth);
  await selectBootstrap(page, 'ReligionID', d.religion);
  await selectBootstrap(page, 'CastCategoryID', d.casteCategory);
  await selectBootstrap(page, 'NationalityID', d.nationality);
  await selectBootstrap(page, 'MotherTongueID', d.motherTongue);
  await selectBootstrap(page, 'BloodGroupID', d.bloodGroup);

  if (d.bank) {
    await fillInput(page, '#BankName', d.bank.bankName);
    await fillInput(page, '#BankBranchName', d.bank.branchName);
    await fillInput(page, '#IFSCcode', d.bank.ifscCode);
    await fillInput(page, '#BankAccountNumber', d.bank.accountNumber);
    await fillInput(page, '#AccountHolderName', d.bank.accountHolderName);
    await selectBootstrap(page, 'AccountTypeID', d.bank.accountType);
  }

  if (d.govtIds) {
    await fillInput(page, '#DiseNo', d.govtIds.udiseCode);
    await fillInput(page, '#AadharNo', d.govtIds.aadharNo);
    await fillInput(page, '#PEN', d.govtIds.pen);
    await fillInput(page, '#AbhaCardNo', d.govtIds.abhaNumber);
    await fillInput(page, '#ApaarNo', d.govtIds.apaarId);
  }

  // TAB 2
  await page.locator('a[href="#contact"]').click();
  await page.waitForTimeout(400);

  const curr = d.currentAddress;
  await fillInput(page, '#CurAddressFullAddress', curr.address);
  await fillInput(page, '#CurAddressPincode', curr.pincode);
  await fillInput(page, '#CurAddressPhone', curr.phone);
  await fillInput(page, '#CurAddressMobileNo', curr.mobile);
  await fillInput(page, '#CurAddressArea', curr.area);
  await checkInput(page, '#CurAddressIsSmsSend', true);
  await checkInput(page, '#chkCopyContact_CurrentToPermanentAddress', true);

  // TAB 3
  await page.locator('a[href="#pgdetails"]').click();
  await page.waitForTimeout(400);

  const father = d.father;
  await fillInput(page, '#FatherName', father.name);
  await fillInput(page, '#strFatherBirthDate', father.dob);
  await fillInput(page, 'input[name="FatherOrganisation_input"], #FatherOrganisation', father.organisation);
  await fillInput(page, 'input[name="FatherDesignation_input"], #FatherDesignation', father.designation);
  await fillInput(page, '#FatherInstitute', father.institute);
  await fillInput(page, '#FatherAadharNo', father.aadhar);
  await fillInput(page, '#FatherMobileNo', father.mobile);

  const mother = d.mother;
  await fillInput(page, '#MotherName', mother.name);
  await fillInput(page, '#strMotherBirthDate', mother.dob);
  await fillInput(page, 'input[name="MotherOrganisation_input"], #MotherOrganisation', mother.organisation);
  await fillInput(page, 'input[name="MotherDesignation_input"], #MotherDesignation', mother.designation);
  await fillInput(page, '#MotherInstitute', mother.institute);
  await fillInput(page, '#MotherAadharNo', mother.aadhar);
  await fillInput(page, '#MotherMobileNo', mother.mobile);

  if (d.otherDetails) {
    await fillInput(page, '#TotalFamilyMembers', d.otherDetails.familyMembers);
    await fillInput(page, '#AnnualFamilyIncome', d.otherDetails.annualIncome);
  }

  // TAB 4
  await page.locator('a[href="#Administrative"]').click();
  await page.waitForTimeout(400);

  const admin = d.administrative;
  await fillInput(page, '#RollNo', admin.rollNo);
  await fillInput(page, '#StudentCode', admin.studentCode);
  await fillInput(page, '#ExamSeatNo', admin.examSeatNo);

  if (admin.previousSchool) {
    await fillInput(page, 'input[name="LastSchoolName_input"], #LastSchoolName', admin.previousSchool.lastSchoolName);
    await fillInput(page, 'input[name="SchoolBoard_input"], #SchoolBoard', admin.previousSchool.schoolBoard);
    await fillInput(page, '#Percentage', admin.previousSchool.percentage);
  }

  // Check what ValidateSaveData() returns before clicking
  const valResult = await page.evaluate(() => {
    return typeof ValidateSaveData === 'function' ? ValidateSaveData() : 'N/A';
  });
  console.log(`ValidateSaveData() returns: ${valResult}`);

  console.log('Clicking #btnSaveStudent...');
  await page.locator('#btnSaveStudent').click();
  await page.waitForTimeout(5000);

  console.log(`Current page URL: ${page.url()}`);
  await page.screenshot({ path: 'submit_response.png', fullPage: true });
  await page.waitForTimeout(2000);
  await browser.close();
})();
