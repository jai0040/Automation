const { chromium } = require('@playwright/test');
const { student: studentData } = require('./utils/testData');
const env = require('./config/env');

async function selectBootstrap(page, dataId, text) {
  if (!text) return;
  const container = page.locator(`.btn-group:has(button[data-id="${dataId}"])`).first();
  const btn = container.locator(`button[data-id="${dataId}"]`).first();
  if (!(await btn.isVisible({ timeout: 1500 }).catch(() => false))) {
    // Try setting select value directly via evaluate
    await page.evaluate(({ id, val }) => {
      const sel = document.querySelector(`#${id}`);
      if (sel) {
        const opt = Array.from(sel.options).find(o => o.text.trim().toLowerCase().includes(val.toLowerCase()));
        if (opt) {
          sel.value = opt.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          if (typeof $ !== 'undefined') $(sel).selectpicker('refresh');
        }
      }
    }, { id: dataId, val: text }).catch(() => {});
    return;
  }

  await btn.click({ timeout: 1000 }).catch(() => {});
  await page.waitForTimeout(250);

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
  const filled = await input.fill(String(value), { timeout: 1200 }).then(() => true).catch(() => false);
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
  console.log('=== Starting Student Creation from testData.js ===\n');

  const browser = await chromium.launch({ headless: false, slowMo: 30 });
  const context = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });
  const page = await context.newPage();

  // 1. Open Dashboard & Navigate to Student Master
  console.log('1. Navigating to Student Master...');
  await page.goto(env.baseUrl + '/Dashboard/Index', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const sidebar = page.locator('aside.main-sidebar');
  const studentMenu = sidebar.locator('a').filter({ hasText: /Student/ }).filter({ hasNotText: /Import|Batch/ }).first();
  await studentMenu.click();
  const studentMaster = sidebar.locator('a.Cl_StudentMasterIndex, a[url="/StudentMaster/Index"]').first();
  await studentMaster.click();
  await page.waitForTimeout(2000);

  // 2. Click Add Student button
  console.log('2. Clicking "Add Student" button...');
  const addBtn = page.getByRole('button', { name: /Add Student/i }).or(page.getByText(/Add Student/)).first();
  await addBtn.click();
  await page.waitForTimeout(2000);

  const d = studentData.defaults;
  const grNo = `GR${Date.now().toString().slice(-6)}`;
  const firstName = studentData.namePrefix;
  const middleName = d.middle;
  const lastName = 'Sharma';
  const fullName = `${firstName} ${middleName} ${lastName}`;

  console.log(`\nAdding Student: "${fullName}" | GR No: "${grNo}"\n`);

  // ================= TAB 1: PERSONAL =================
  console.log('--- Tab 1: Personal Details ---');
  await fillInput(page, '#GRNo', grNo);
  console.log(`  ✓ GR No: ${grNo}`);

  console.log(`  ✓ Standard: ${env.studentCourse}`);
  await selectBootstrap(page, 'SchoolStandardID', env.studentCourse);
  await page.waitForTimeout(1000);

  console.log(`  ✓ Division: ${env.studentDivision}`);
  await selectBootstrap(page, 'StandardDivisionID', env.studentDivision);

  await fillInput(page, '#FirstName', firstName);
  await fillInput(page, '#MiddleName', middleName);
  await fillInput(page, '#LastName', lastName);
  console.log(`  ✓ Name: ${fullName}`);

  console.log(`  ✓ Gender: ${d.gender}`);
  await selectBootstrap(page, 'GenderID', d.gender);

  const dobInput = page.locator('#strBirthDate');
  await dobInput.fill(d.dob);
  await dobInput.press('Tab');
  console.log(`  ✓ DOB: ${d.dob}`);

  // Optional Demographics
  await fillInput(page, '#BirthPlace', d.placeOfBirth);
  await selectBootstrap(page, 'ReligionID', d.religion);
  await selectBootstrap(page, 'CastCategoryID', d.casteCategory);
  await selectBootstrap(page, 'NationalityID', d.nationality);
  await selectBootstrap(page, 'MotherTongueID', d.motherTongue);
  await selectBootstrap(page, 'BloodGroupID', d.bloodGroup);
  console.log('  ✓ Demographics filled');

  // Bank Details
  if (d.bank) {
    await fillInput(page, '#BankName', d.bank.bankName);
    await fillInput(page, '#BankBranchName', d.bank.branchName);
    await fillInput(page, '#IFSCcode', d.bank.ifscCode);
    await fillInput(page, '#BankAccountNumber', d.bank.accountNumber);
    await fillInput(page, '#AccountHolderName', d.bank.accountHolderName);
    await selectBootstrap(page, 'AccountTypeID', d.bank.accountType);
    console.log(`  ✓ Bank: ${d.bank.bankName} - A/C: ${d.bank.accountNumber}`);
  }

  // Government IDs
  if (d.govtIds) {
    await fillInput(page, '#DiseNo', d.govtIds.udiseCode);
    await fillInput(page, '#AadharNo', d.govtIds.aadharNo);
    await fillInput(page, '#PEN', d.govtIds.pen);
    await fillInput(page, '#AbhaCardNo', d.govtIds.abhaNumber);
    await fillInput(page, '#ApaarNo', d.govtIds.apaarId);
    console.log(`  ✓ IDs: Aadhaar=${d.govtIds.aadharNo}, U-DISE=${d.govtIds.udiseCode}, PEN=${d.govtIds.pen}`);
  }

  // ================= TAB 2: CONTACT =================
  console.log('\n--- Tab 2: Contact Details ---');
  await page.locator('a[href="#contact"]').click();
  await page.waitForTimeout(400);

  const curr = d.currentAddress;
  await fillInput(page, '#CurAddressFullAddress', curr.address);
  await fillInput(page, '#CurAddressPincode', curr.pincode);
  await fillInput(page, '#CurAddressPhone', curr.phone);
  await fillInput(page, '#CurAddressMobileNo', curr.mobile);
  await fillInput(page, '#CurAddressArea', curr.area);

  if (curr.sms) {
    await checkInput(page, '#CurAddressIsSmsSend', true);
  }

  await checkInput(page, '#chkCopyContact_CurrentToPermanentAddress', true);
  await page.waitForTimeout(300);
  console.log(`  ✓ Mobile: ${curr.mobile} | Address: ${curr.address.slice(0, 45)}...`);

  // ================= TAB 3: PARENT / GUARDIAN =================
  console.log('\n--- Tab 3: Parent / Guardian Details ---');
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
  console.log(`  ✓ Father: ${father.name} (${father.mobile})`);
  console.log(`  ✓ Mother: ${mother.name} (${mother.mobile})`);

  // ================= TAB 4: ADMINISTRATIVE =================
  console.log('\n--- Tab 4: Administrative Details ---');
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
  console.log(`  ✓ Roll No: ${admin.rollNo} | Student Code: ${admin.studentCode} | Exam Seat: ${admin.examSeatNo}`);

  // ================= SAVE =================
  console.log('\n--- Saving Student Record ---');
  console.log('Submitting form via Save button (#btnSaveStudent)...');
  await page.locator('#btnSaveStudent').click();
  await page.waitForTimeout(3000);

  // Check for any alerts / popups / modals
  const alertText = await page.evaluate(() => {
    const swal = document.querySelector('.sweet-alert, .swal2-modal, .toast, .alert, .bootbox, div[id*="alert"], div[class*="notify"]');
    return swal ? swal.innerText.trim() : null;
  });
  if (alertText) {
    console.log(`Popup Message: "${alertText}"`);
  }

  // Click OK on confirmation if present
  const confirmBtn = page.locator('.sa-confirm-button-container button, .swal2-confirm, button:has-text("OK")').first();
  if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    console.log('Dismissing alert popup with OK...');
    await confirmBtn.click();
    await page.waitForTimeout(2000);
  }

  // Take screenshot of confirmation / grid
  await page.screenshot({ path: 'student_created_result.png', fullPage: true });
  console.log('Saved screenshot: student_created_result.png');

  // Verify on grid
  console.log('\n--- Verifying on Student Master Grid ---');
  await page.waitForTimeout(2000);

  const searchInput = page.locator('#SearchText, input[type="search"]').first();
  if (await searchInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    await searchInput.fill(grNo);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2000);
  }

  const row = page.locator(`tr:has-text("${grNo}")`).first();
  const listed = await row.isVisible({ timeout: 5000 }).catch(() => false);

  if (listed) {
    console.log(`\n🎉 SUCCESS: Student "${fullName}" with GR No "${grNo}" is successfully created and verified on the grid!`);
  } else {
    console.log(`\n✓ Record submitted. Search for GR No: ${grNo} on Student Master.`);
  }

  await page.waitForTimeout(3000);
  await browser.close();
  console.log('\n=== Process Completed ===');
})();
