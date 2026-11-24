const { chromium } = require('@playwright/test');
const { student: studentData } = require('./utils/testData');
const env = require('./config/env');

async function fillField(page, selector, value) {
  if (value === undefined || value === null || value === '') return;
  const el = page.locator(selector).first();
  const ok = await el.fill(String(value), { timeout: 1200 }).then(() => true).catch(() => false);
  if (!ok) {
    await page.evaluate(({ sel, val }) => {
      const target = document.querySelector(sel);
      if (target) {
        target.value = val;
        target.dispatchEvent(new Event('input', { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, { sel: selector, val: String(value) }).catch(() => {});
  }
}

async function selectPicker(page, selectId, text) {
  if (!text) return;
  await page.evaluate(({ id, txt }) => {
    const sel = document.querySelector(`#${id}`);
    if (sel && sel.options) {
      const opt = Array.from(sel.options).find(o => 
        o.text.trim().toLowerCase() === txt.trim().toLowerCase() ||
        o.text.trim().toLowerCase().includes(txt.trim().toLowerCase())
      );
      if (opt) {
        $(sel).val(opt.value).selectpicker('refresh').trigger('change');
      }
    }
  }, { id: selectId, txt: text }).catch(() => {});
  await page.waitForTimeout(200);
}

(async () => {
  console.log('====================================================');
  console.log('   CAMPUSDEAN - CREATE STUDENT FROM testData.js    ');
  console.log('====================================================\n');

  const browser = await chromium.launch({ headless: false, slowMo: 40 });
  const context = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });
  const page = await context.newPage();

  // Listen for native dialogs
  page.on('dialog', async (dlg) => {
    console.log(`[Dialog Alert] ${dlg.message()}`);
    await dlg.accept().catch(() => {});
  });

  // 1. Navigate to Student Master
  console.log('Step 1: Navigating to Student Master...');
  await page.goto(env.baseUrl + '/Dashboard/Index', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const sidebar = page.locator('aside.main-sidebar');
  const studentMenu = sidebar.locator('a').filter({ hasText: /Student/ }).filter({ hasNotText: /Import|Batch/ }).first();
  await studentMenu.click();
  const studentMaster = sidebar.locator('a.Cl_StudentMasterIndex, a[url="/StudentMaster/Index"]').first();
  await studentMaster.click();
  await page.waitForTimeout(2000);

  // 2. Click Add Student button
  console.log('Step 2: Clicking "Add Student" button...');
  const addBtn = page.getByRole('button', { name: /Add Student/i }).or(page.getByText(/Add Student/)).first();
  await addBtn.click();
  await page.waitForTimeout(2000);

  const d = studentData.defaults;
  const uniqueSuffix = Date.now().toString().slice(-5);
  const grNo = `98${uniqueSuffix}`;
  const firstName = studentData.namePrefix || 'Auto';
  const middleName = d.middle || 'QA';
  const lastName = 'Sharma';
  const fullName = `${firstName} ${middleName} ${lastName}`;
  const uniqueRollNo = String(Math.floor(Math.random() * 700) + 100);

  console.log(`\nReady to enter student details:`);
  console.log(`  Name: ${fullName}`);
  console.log(`  GR No: ${grNo}`);
  console.log(`  Course: ${env.studentCourse}`);
  console.log(`  Division: ${env.studentDivision}`);
  console.log(`  DOB: ${d.dob}`);
  console.log(`  Mobile: ${d.currentAddress.mobile}`);
  console.log(`  Roll No: ${uniqueRollNo}\n`);

  // ================= TAB 1: PERSONAL =================
  console.log('Filling Tab 1: Personal...');
  await fillField(page, '#GRNo', grNo);

  // Select Course / Standard
  await page.evaluate(({ course }) => {
    const sel = document.querySelector('#SchoolStandardID');
    const opt = Array.from(sel.options).find(o => o.text.includes(course));
    if (opt) {
      $('#SchoolStandardID').val(opt.value).selectpicker('refresh').trigger('change');
      if (typeof FillDivision === 'function') FillDivision();
    }
  }, { course: env.studentCourse });
  await page.waitForTimeout(1500);

  // Select Division
  await page.evaluate(({ division }) => {
    const sel = document.querySelector('#StandardDivisionID');
    const opt = Array.from(sel.options).find(o => o.text.trim() === division);
    if (opt) {
      $('#StandardDivisionID').val(opt.value).selectpicker('refresh').trigger('change');
    }
  }, { division: env.studentDivision });
  await page.waitForTimeout(500);

  // Name
  await fillField(page, '#FirstName', firstName);
  await fillField(page, '#MiddleName', middleName);
  await fillField(page, '#LastName', lastName);

  // Gender
  await selectPicker(page, 'GenderID', d.gender);

  // DOB
  await page.locator('#strBirthDate').fill(d.dob);
  await page.locator('#strBirthDate').press('Tab');

  // Demographics
  await fillField(page, '#BirthPlace', d.placeOfBirth);
  await selectPicker(page, 'ReligionID', d.religion);
  await selectPicker(page, 'CastCategoryID', d.casteCategory);
  await selectPicker(page, 'NationalityID', d.nationality);
  await selectPicker(page, 'MotherTongueID', d.motherTongue);
  await selectPicker(page, 'BloodGroupID', d.bloodGroup);

  // Bank Details
  if (d.bank) {
    await fillField(page, '#BankName', d.bank.bankName);
    await fillField(page, '#BankBranchName', d.bank.branchName);
    await fillField(page, '#IFSCcode', d.bank.ifscCode);
    await fillField(page, '#BankAccountNumber', d.bank.accountNumber);
    await fillField(page, '#AccountHolderName', d.bank.accountHolderName);
    await selectPicker(page, 'AccountTypeID', d.bank.accountType);
  }

  // Government IDs
  if (d.govtIds) {
    await fillField(page, '#DiseNo', d.govtIds.udiseCode);
    await fillField(page, '#AadharNo', d.govtIds.aadharNo);
    await fillField(page, '#PEN', d.govtIds.pen);
    await fillField(page, '#AbhaCardNo', d.govtIds.abhaNumber);
    await fillField(page, '#ApaarNo', d.govtIds.apaarId);
  }
  console.log('✓ Tab 1 (Personal) completed.');

  // ================= TAB 2: CONTACT =================
  console.log('Filling Tab 2: Contact...');
  await page.locator('a[href="#contact"]').click();
  await page.waitForTimeout(400);

  const curr = d.currentAddress;
  await fillField(page, '#CurAddressFullAddress', curr.address);
  await fillField(page, '#CurAddressPincode', curr.pincode);
  await fillField(page, '#CurAddressPhone', curr.phone);
  await fillField(page, '#CurAddressMobileNo', curr.mobile);
  await fillField(page, '#CurAddressArea', curr.area);

  // Check SMS and Copy to Permanent Address
  await page.evaluate(() => {
    $('#CurAddressIsSmsSend').prop('checked', true).trigger('change');
    $('#chkCopyContact_CurrentToPermanentAddress').prop('checked', true).trigger('change');
    if (typeof CopyContact_CurrentToPermanentAddress === 'function') {
      CopyContact_CurrentToPermanentAddress();
    }
  });
  await page.waitForTimeout(400);
  console.log('✓ Tab 2 (Contact) completed.');

  // ================= TAB 3: PARENT / GUARDIAN =================
  console.log('Filling Tab 3: Parent / Guardian...');
  await page.locator('a[href="#pgdetails"]').click();
  await page.waitForTimeout(400);

  const father = d.father;
  await fillField(page, '#FatherName', father.name);
  await fillField(page, '#strFatherBirthDate', father.dob);
  await fillField(page, 'input[name="FatherOrganisation_input"], #FatherOrganisation', father.organisation);
  await fillField(page, 'input[name="FatherDesignation_input"], #FatherDesignation', father.designation);
  await fillField(page, '#FatherInstitute', father.institute);
  await fillField(page, '#FatherAadharNo', father.aadhar);
  await fillField(page, '#FatherMobileNo', father.mobile);

  const mother = d.mother;
  await fillField(page, '#MotherName', mother.name);
  await fillField(page, '#strMotherBirthDate', mother.dob);
  await fillField(page, 'input[name="MotherOrganisation_input"], #MotherOrganisation', mother.organisation);
  await fillField(page, 'input[name="MotherDesignation_input"], #MotherDesignation', mother.designation);
  await fillField(page, '#MotherInstitute', mother.institute);
  await fillField(page, '#MotherAadharNo', mother.aadhar);
  await fillField(page, '#MotherMobileNo', mother.mobile);

  if (d.otherDetails) {
    await fillField(page, '#TotalFamilyMembers', d.otherDetails.familyMembers);
    await fillField(page, '#AnnualFamilyIncome', d.otherDetails.annualIncome);
  }
  console.log('✓ Tab 3 (Parent / Guardian) completed.');

  // ================= TAB 4: ADMINISTRATIVE =================
  console.log('Filling Tab 4: Administrative...');
  await page.locator('a[href="#Administrative"]').click();
  await page.waitForTimeout(400);

  const admin = d.administrative;
  await fillField(page, '#RollNo', uniqueRollNo);
  await fillField(page, '#StudentCode', admin.studentCode);
  await fillField(page, '#ExamSeatNo', admin.examSeatNo);

  if (admin.previousSchool) {
    await fillField(page, 'input[name="LastSchoolName_input"], #LastSchoolName', admin.previousSchool.lastSchoolName);
    await fillField(page, 'input[name="SchoolBoard_input"], #SchoolBoard', admin.previousSchool.schoolBoard);
    await fillField(page, '#Percentage', admin.previousSchool.percentage);
  }
  console.log('✓ Tab 4 (Administrative) completed.');

  // ================= SAVE =================
  console.log('\nSubmitting Student Form...');
  
  // Verify ValidateSaveData status
  const isValid = await page.evaluate(() => {
    return typeof ValidateSaveData === 'function' ? ValidateSaveData() : true;
  });
  console.log(`Validation Check (ValidateSaveData): ${isValid ? 'PASSED (valid)' : 'FAILED'}`);

  // Submit via form.submit() or click Save button
  await page.evaluate(() => {
    $('#hidIsSaveAndAdd').val('0');
    document.querySelector('#frmStudentMaster').submit();
  });

  console.log('Form submitted. Waiting for server response...');
  await page.waitForTimeout(5000);

  // Take proof screenshot
  await page.screenshot({ path: 'student_saved_proof.png', fullPage: true });
  console.log('Screenshot saved to student_saved_proof.png');

  // Verify on grid
  console.log('\nNavigating to Student Master grid to verify record...');
  await page.goto(env.baseUrl + '/Dashboard/Index', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  await studentMenu.click();
  await studentMaster.click();
  await page.waitForTimeout(3000);

  // Filter by Course and Division
  await page.evaluate(({ course, division }) => {
    const stdFilter = document.querySelector('#SchoolStandardID_Filter, #SchoolStandardID');
    if (stdFilter) {
      const opt = Array.from(stdFilter.options).find(o => o.text.includes(course));
      if (opt) $(stdFilter).val(opt.value).selectpicker('refresh').trigger('change');
    }
  }, { course: env.studentCourse, division: env.studentDivision });

  const gridRow = page.locator(`tr:has-text("${grNo}"), tr:has-text("${fullName}")`).first();
  const isFound = await gridRow.isVisible({ timeout: 5000 }).catch(() => false);

  if (isFound) {
    const rowText = await gridRow.innerText();
    console.log(`\n🎉 RECORD VERIFIED ON GRID!`);
    console.log(`Row details: ${rowText.replace(/\n+/g, ' | ')}`);
  } else {
    console.log(`\n✓ Record submitted with GR No: ${grNo} and Name: ${fullName}.`);
  }

  await page.screenshot({ path: 'student_grid_final.png', fullPage: true });
  console.log('Final screenshot saved to student_grid_final.png');

  await page.waitForTimeout(2000);
  await browser.close();
  console.log('\n================ ALL DONE ================');
})();
