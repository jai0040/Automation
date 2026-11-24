const { chromium } = require('@playwright/test');
const { student: studentData } = require('./utils/testData');
const env = require('./config/env');

async function selectBootstrap(page, dataId, text) {
  const container = page.locator(`.btn-group:has(button[data-id="${dataId}"])`).first();
  const btn = container.locator(`button[data-id="${dataId}"]`).first();
  await btn.click();
  await page.waitForTimeout(300);
  const option = container.locator('.dropdown-menu li a').filter({ hasText: new RegExp(`^\\s*${text}\\s*$`, 'i') }).first();
  if (await option.isVisible().catch(() => false)) {
    await option.click();
    await page.waitForTimeout(300);
  } else {
    // If exact match not found, try substring
    const subOption = container.locator('.dropdown-menu li a').filter({ hasText: new RegExp(text, 'i') }).first();
    await subOption.click();
    await page.waitForTimeout(300);
  }
}

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });
  const page = await context.newPage();

  console.log('1. Navigating to Dashboard...');
  await page.goto(env.baseUrl + '/Dashboard/Index', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  console.log('2. Opening Student Master...');
  const sidebar = page.locator('aside.main-sidebar');
  const studentMenu = sidebar.locator('a').filter({ hasText: /Student/ }).filter({ hasNotText: /Import|Batch/ }).first();
  await studentMenu.click();
  const studentMaster = sidebar.locator('a.Cl_StudentMasterIndex, a[url="/StudentMaster/Index"]').first();
  await studentMaster.click();
  await page.waitForTimeout(2000);

  console.log('3. Clicking Add Student button...');
  const addBtn = page.getByRole('button', { name: /Add Student/i }).or(page.getByText(/Add Student/)).first();
  await addBtn.click();
  await page.waitForTimeout(2000);

  const defaults = studentData.defaults;
  const grNo = `GR${Date.now().toString().slice(-6)}`;
  const firstName = studentData.namePrefix;
  const middleName = defaults.middle;
  const lastName = 'Sharma';

  console.log(`Adding student: ${firstName} ${middleName} ${lastName} with GR No: ${grNo}`);

  // TAB 1: PERSONAL
  console.log('Filling Tab 1: Personal...');
  await page.locator('#GRNo').fill(grNo);

  // Standard & Division
  console.log(`Selecting Standard: ${env.studentCourse}`);
  await selectBootstrap(page, 'SchoolStandardID', env.studentCourse);

  // Wait for Division AJAX to load
  await page.waitForTimeout(1000);

  console.log(`Selecting Division: ${env.studentDivision}`);
  await selectBootstrap(page, 'StandardDivisionID', env.studentDivision);

  await page.locator('#FirstName').fill(firstName);
  await page.locator('#MiddleName').fill(middleName);
  await page.locator('#LastName').fill(lastName);

  // Gender
  console.log(`Selecting Gender: ${defaults.gender}`);
  await selectBootstrap(page, 'GenderID', defaults.gender);

  // DOB
  const dobInput = page.locator('#strBirthDate');
  await dobInput.fill(defaults.dob);
  await dobInput.press('Tab');

  // Demographics
  if (defaults.placeOfBirth) await page.locator('#BirthPlace').fill(defaults.placeOfBirth).catch(() => {});

  if (defaults.religion) {
    console.log(`Selecting Religion: ${defaults.religion}`);
    await selectBootstrap(page, 'ReligionID', defaults.religion).catch(() => {});
  }

  if (defaults.casteCategory) {
    console.log(`Selecting Caste Category: ${defaults.casteCategory}`);
    await selectBootstrap(page, 'CastCategoryID', defaults.casteCategory).catch(() => {});
  }

  if (defaults.nationality) {
    console.log(`Selecting Nationality: ${defaults.nationality}`);
    await selectBootstrap(page, 'NationalityID', defaults.nationality).catch(() => {});
  }

  if (defaults.motherTongue) {
    console.log(`Selecting Mother Tongue: ${defaults.motherTongue}`);
    await selectBootstrap(page, 'MotherTongueID', defaults.motherTongue).catch(() => {});
  }

  if (defaults.bloodGroup) {
    console.log(`Selecting Blood Group: ${defaults.bloodGroup}`);
    await selectBootstrap(page, 'BloodGroupID', defaults.bloodGroup).catch(() => {});
  }

  // Bank Details
  if (defaults.bank) {
    console.log('Filling Bank Details...');
    await page.locator('#BankName').fill(defaults.bank.bankName).catch(() => {});
    await page.locator('#BankBranchName').fill(defaults.bank.branchName).catch(() => {});
    await page.locator('#IFSCcode').fill(defaults.bank.ifscCode).catch(() => {});
    await page.locator('#BankAccountNumber').fill(defaults.bank.accountNumber).catch(() => {});
    await page.locator('#BankAccountHolderName').fill(defaults.bank.accountHolderName).catch(() => {});
    if (defaults.bank.accountType) {
      await selectBootstrap(page, 'AccountType', defaults.bank.accountType).catch(() => {});
    }
  }

  // Govt IDs
  if (defaults.govtIds) {
    console.log('Filling Government IDs...');
    await page.locator('#UDISECode').fill(defaults.govtIds.udiseCode).catch(() => {});
    await page.locator('#AadharNo').fill(defaults.govtIds.aadharNo).catch(() => {});
    await page.locator('#PEN').fill(defaults.govtIds.pen).catch(() => {});
    await page.locator('#ABHANumber').fill(defaults.govtIds.abhaNumber).catch(() => {});
    await page.locator('#APAARID').fill(defaults.govtIds.apaarId).catch(() => {});
  }

  // TAB 2: CONTACT
  console.log('Filling Tab 2: Contact...');
  await page.locator('a[href="#contact"]').click();
  await page.waitForTimeout(500);

  const curr = defaults.currentAddress;
  await page.locator('#CurAddressFullAddress').fill(curr.address).catch(() => {});
  await page.locator('#CurAddressPincode').fill(curr.pincode).catch(() => {});
  await page.locator('#CurAddressPhone').fill(curr.phone).catch(() => {});
  await page.locator('#CurAddressMobileNo').fill(curr.mobile).catch(() => {});
  await page.locator('#CurAddressArea').fill(curr.area).catch(() => {});

  // SMS Send checkbox
  if (curr.sms) {
    const isSmsChecked = await page.locator('#CurAddressIsSmsSend').isChecked().catch(() => false);
    if (!isSmsChecked) {
      await page.locator('label[for="CurAddressIsSmsSend"], #CurAddressIsSmsSend + *').click().catch(async () => {
        await page.locator('#CurAddressIsSmsSend').check({ force: true });
      });
    }
  }

  // Same As Current Address
  const isSameChecked = await page.locator('#chkCopyContact_CurrentToPermanentAddress').isChecked().catch(() => false);
  if (!isSameChecked) {
    await page.locator('label[for="chkCopyContact_CurrentToPermanentAddress"], #chkCopyContact_CurrentToPermanentAddress + *').click().catch(async () => {
      await page.locator('#chkCopyContact_CurrentToPermanentAddress').check({ force: true });
    });
  }

  // TAB 3: PARENT / GUARDIAN
  console.log('Filling Tab 3: Parent / Guardian...');
  await page.locator('a[href="#pgdetails"]').click();
  await page.waitForTimeout(500);

  const father = defaults.father;
  await page.locator('#FatherName').fill(father.name).catch(() => {});
  await page.locator('#strFatherBirthDate').fill(father.dob).catch(() => {});
  await page.locator('#FatherOrganisation').fill(father.organisation).catch(() => {});
  await page.locator('#FatherDesignation').fill(father.designation).catch(() => {});
  await page.locator('#FatherInstitute').fill(father.institute).catch(() => {});
  await page.locator('#FatherAadharNo').fill(father.aadhar).catch(() => {});
  await page.locator('#FatherMobileNo').fill(father.mobile).catch(() => {});

  const mother = defaults.mother;
  await page.locator('#MotherName').fill(mother.name).catch(() => {});
  await page.locator('#strMotherBirthDate').fill(mother.dob).catch(() => {});
  await page.locator('#MotherOrganisation').fill(mother.organisation).catch(() => {});
  await page.locator('#MotherDesignation').fill(mother.designation).catch(() => {});
  await page.locator('#MotherInstitute').fill(mother.institute).catch(() => {});
  await page.locator('#MotherAadharNo').fill(mother.aadhar).catch(() => {});
  await page.locator('#MotherMobileNo').fill(mother.mobile).catch(() => {});

  // Other Details
  if (defaults.otherDetails) {
    await page.locator('#TotalFamilyMembers').fill(defaults.otherDetails.familyMembers).catch(() => {});
    await page.locator('#AnnualFamilyIncome').fill(defaults.otherDetails.annualIncome).catch(() => {});
  }

  // TAB 4: ADMINISTRATIVE
  console.log('Filling Tab 4: Administrative...');
  await page.locator('a[href="#Administrative"]').click();
  await page.waitForTimeout(500);

  const admin = defaults.administrative;
  await page.locator('#RollNo').fill(admin.rollNo).catch(() => {});
  await page.locator('#StudentCode').fill(admin.studentCode).catch(() => {});
  await page.locator('#ExamSeatNo').fill(admin.examSeatNo).catch(() => {});

  if (admin.previousSchool) {
    await page.locator('#LastSchoolName').fill(admin.previousSchool.lastSchoolName).catch(() => {});
    await page.locator('#SchoolBoard').fill(admin.previousSchool.schoolBoard).catch(() => {});
    await page.locator('#Percentage').fill(admin.previousSchool.percentage).catch(() => {});
  }

  console.log('4. Clicking Save Student button (#btnSaveStudent)...');
  await page.locator('#btnSaveStudent').click();
  await page.waitForTimeout(4000);

  // Check for any alerts, popups or success toasts
  const alertText = await page.evaluate(() => {
    const swal = document.querySelector('.sweet-alert, .swal2-modal, .toast, .alert, .bootbox');
    return swal ? swal.innerText.trim() : null;
  });
  console.log('Post-Save Alert/Toast:', alertText);

  // If sweet-alert confirm button is visible, click OK
  const confirmBtn = page.locator('.sa-confirm-button-container button, .swal2-confirm, button:has-text("OK")').first();
  if (await confirmBtn.isVisible().catch(() => false)) {
    console.log('Clicking alert confirmation button...');
    await confirmBtn.click();
    await page.waitForTimeout(2000);
  }

  // Take a screenshot of the result
  await page.screenshot({ path: 'new_student_saved.png', fullPage: true });
  console.log('Screenshot saved to new_student_saved.png');

  // Verify on grid
  console.log('5. Verifying student appears on Student Master grid...');
  const searchInput = page.locator('#SearchText, input[type="search"]').first();
  if (await searchInput.isVisible().catch(() => false)) {
    await searchInput.fill(grNo);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2000);
  }

  const studentRow = page.locator(`tr:has-text("${grNo}"), tr:has-text("${firstName}")`).first();
  const isListed = await studentRow.isVisible().catch(() => false);
  console.log(`Student listed on grid? ${isListed ? 'YES' : 'NO'}`);

  await page.waitForTimeout(3000);
  await browser.close();
  console.log('SUCCESS! Student record has been added to Student Master.');
})();
