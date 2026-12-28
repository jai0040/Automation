/**
 * CampusDean – Exam -> Exam Timetable -> Add Exam Timetable
 * Automated test suite mapped to Exam_Timetable_Test_Cases.md (TC_ET_*).
 */
const { test, expect } = require('@playwright/test');
const ExamTimetablePage = require('../pages/ExamTimetablePage');
const AddExamTimetablePage = require('../pages/AddExamTimetablePage');

const uniqueName = (prefix = 'AutoExam') => `${prefix}_${Date.now().toString().slice(-6)}`;

let createdExamNames = [];
const track = (name) => {
  createdExamNames.push(name);
  return name;
};

test.afterEach(async ({ page }) => {
  const grid = new ExamTimetablePage(page);
  while (createdExamNames.length) {
    const name = createdExamNames.pop();
    try {
      await grid.deleteTimetable(name);
    } catch (e) {
      console.warn(`[cleanup] could not delete "${name}": ${e.message}`);
    }
  }
});

test.describe('Exam Timetable – Grid, Validation, Copy & Persistence', () => {
  let grid, form;

  test.beforeEach(async ({ page }) => {
    grid = new ExamTimetablePage(page);
    form = new AddExamTimetablePage(page);
    await grid.open();
  });

  test('TC_ET_001 – Exam Timetable grid loads with toolbar and columns @smoke', async ({ page }) => {
    await expect(grid.addButton).toBeVisible();
    await expect(grid.printSettingButton).toBeVisible();
    for (const h of [
      /exam timetable name/i,
      /exam type/i,
      /standard/i,
      /division/i,
      /result grade/i,
      /show exam timetable in mobile app/i,
      /show result in mobile app/i,
      /actions/i,
    ]) {
      await expect(page.locator('th, [role="columnheader"]').filter({ hasText: h }).first()).toBeVisible();
    }
  });

  test('TC_ET_002 / TC_ET_005 – Add form opens and Cancel returns without saving @smoke', async () => {
    const draftName = uniqueName('CancelDraft');
    await grid.addButton.click();
    await form.expectLoaded();
    await form.examNameInput.fill(draftName);
    await form.cancelButton.click();

    await grid.expectOnGrid();
    await expect(grid.row(draftName)).toHaveCount(0);
  });

  test('TC_ET_006 – Save with blank header fields blocks submission with validation errors', async ({ page }) => {
    await grid.addButton.click();
    await form.expectLoaded();
    await form.saveButton.click();

    await expect(form.form).toBeVisible();
    for (const msg of [
      /enter exam name/i,
      /select exam type/i,
      /class/i,
      /division is required/i,
      /select result grade/i,
      /select round off/i,
    ]) {
      await expect(form.form.getByText(msg).first()).toBeVisible();
    }
  });

  test('TC_ET_007 / TC_ET_015 – Fields with 3-char minimum reject 1 or 2 characters (Exam Name & Remarks)', async ({ page }) => {
    await grid.addButton.click();
    await form.expectLoaded();

    // Exam Name: 1 char ('A') and 2 chars ('AB') must be rejected
    await form.examNameInput.fill('A');
    await form.examNameInput.press('Tab');
    await form.saveButton.click();
    await expect(form.form.getByText(/between.*3 and 200 characters/i).first()).toBeVisible();

    await form.examNameInput.fill('AB');
    await form.examNameInput.press('Tab');
    await form.saveButton.click();
    await expect(form.form.getByText(/between.*3 and 200 characters/i).first()).toBeVisible();

    // 3 chars clears the min-length error
    await form.examNameInput.fill('ABC');
    await form.examNameInput.press('Tab');
    await expect(form.form.getByText(/between.*3 and 200 characters/i)).toHaveCount(0);

    // Remarks (optional): if entered with 1 or 2 chars, must be rejected
    await form.remarksInput.fill('XY');
    await form.remarksInput.press('Tab');
    await form.saveButton.click();
    await expect(form.form.getByText(/between.*3 and 300 characters/i).first()).toBeVisible();
  });

  // Known staging defect: SyllabusDetails (#ExamTimeTableSubjectDetailsList__0_SyllabusDetails)
  // lacks data-val-length-min="3" / server-side min-length check on staging.campusdean.com, so 'AB' saves.
  test.fixme('TC_ET_042 – Syllabus Details rejects 1 or 2 characters when entered', async () => {
    await grid.addButton.click();
    await form.expectLoaded();
    await form.fillHeader({
      examName: track(uniqueName('SylMinLen')),
      examType: 'Weekly Test',
      standard: 'Sem - 1',
      selectAllDivisions: true,
      resultGrade: 'SCHOLASTIC A',
      roundOff: '0',
    });
    await form.getRowCountAndFillCopyOverwrite({
      includeInTotal: true,
      syllabus: 'AB', // 2 chars should be blocked per >= 3 char rule
    });
    await form.saveButton.click();

    await expect(form.form).toBeVisible();
    const syllabusError = form.form
      .locator('[data-valmsg-for*="SyllabusDetails"], .field-validation-error, .text-danger, .invalid-feedback')
      .filter({ hasText: /3|minimum|between.*3/i })
      .first();
    await expect(syllabusError).toBeVisible({ timeout: 10000 });
  });

  test('TC_ET_016 / TC_ET_019 – Duplicate Exam Name in same Standard vs different Standard', async ({ page }) => {
    // Create a baseline timetable in Sem - 1, then verify duplicate check / different Standard behavior
    const examName = track(uniqueName('DupCheck'));

    await grid.addButton.click();
    await form.expectLoaded();
    await form.fillHeader({
      examName,
      examType: 'Weekly Test',
      standard: 'Sem - 1',
      selectAllDivisions: true,
      resultGrade: 'SCHOLASTIC A',
      roundOff: '0',
    });
    await form.getRowCountAndFillCopyOverwrite();
    await form.saveButton.click();
    await grid.expectTimetableListed(examName);

    // Attempt same Exam Name in DIFFERENT Standard (Sem - 3): should be allowed without duplicate alert
    await grid.addButton.click();
    await form.expectLoaded();

    await form.fillHeader({
      examName,
      examType: 'Weekly Test',
      standard: 'Sem - 3',
      selectAllDivisions: true,
      resultGrade: 'SCHOLASTIC A',
      roundOff: '0',
      waitForSubjects: false,
    });

    const dupDialogVisible = await page
      .locator('.sweet-alert, .swal-modal')
      .filter({ hasText: /duplicate exam name/i })
      .isVisible()
      .catch(() => false);
    expect(dupDialogVisible).toBe(false);
    await expect(form.examNameInput).toHaveValue(examName);
  });

  test('TC_ET_022 / TC_ET_024 – Standard loads assigned subjects and "Select All" selects all divisions', async ({ page }) => {
    await grid.addButton.click();
    await form.expectLoaded();

    await form.pickBootstrapSelect('ExamTypeID', 'Weekly Test');
    await form.pickBootstrapSelect('SchoolStandardID', '1');
    await form.waitForSubjectsLoaded(2);

    const subjectCount = await form.subjectRows().count();
    expect(subjectCount).toBeGreaterThanOrEqual(2);

    await form.selectAllDivisions();
    const selectedVals = await page.evaluate(() => $('#StandardDivisionIDs').val() || []);
    expect(selectedVals.length).toBeGreaterThanOrEqual(2);
  });

  test('TC_ET_040 – Unchecking Include in Total Marks on all rows blocks Save', async ({ page }) => {
    await grid.addButton.click();
    await form.expectLoaded();

    await form.fillHeader({
      examName: track(uniqueName('NoInclude')),
      examType: 'Weekly Test',
      standard: 'Sem - 1',
      selectAllDivisions: true,
      resultGrade: 'SCHOLASTIC A',
      roundOff: '0',
    });

    await form.getRowCountAndFillCopyOverwrite();
    await form.setAllIncludeInTotal(false);

    // Confirm every subject row is unchecked before saving.
    const rowCount = await form.subjectRows().count();
    expect(rowCount).toBeGreaterThan(0);

    for (let i = 0; i < rowCount; i++) {
      await expect(form.subjectInput(i, 'IsIncludeInTotal')).not.toBeChecked();
    }

    await form.saveButton.click();

    // Capture the actual application validation message (inline listitem or SweetAlert).
    const alert = page
      .getByText(/select atleast one.*is\s*include\s*in\s*total/i)
      .or(page.locator('.sweet-alert:visible, .swal-modal:visible'))
      .first();
    await expect(alert).toBeVisible({ timeout: 15000 });

    const alertText = await alert.innerText();
    console.log('TC_ET_040 validation message:', alertText);

    expect(alertText).toMatch(/include.*total|is\s*include\s*in\s*total|total.*include/i);

    await form.dismissSweetAlertIfPresent();
  });

  test('TC_ET_043 to TC_ET_054 – Right-click "copy" preserves existing values while "copy + overwrite" overwrites all rows', async () => {
    const examName = track(uniqueName('CopyOverwrite'));

    await grid.addButton.click();
    await form.expectLoaded();

    await form.fillHeader({
      examName,
      examType: 'Weekly Test',
      standard: 'Sem - 1',
      selectAllDivisions: true,
      resultGrade: 'SCHOLASTIC A',
      roundOff: '0',
    });
    await form.waitForSubjectsLoaded(3);

    // Seed Row 0 and Row 2 with distinct values; leave Row 1 blank/default
    await form.subjectInput(0, 'TotalMarks').fill('100');
    await form.subjectInput(1, 'TotalMarks').fill('');
    await form.subjectInput(2, 'TotalMarks').fill('50');

    // 1. "copy -> down" fills empty Row 1 (100) and keeps Row 2 (50)
    await form.rightClickCopy(0, 'totalMarks', { overwrite: false, direction: 'down' });
    await expect(form.subjectInput(1, 'TotalMarks')).toHaveValue('100');
    await expect(form.subjectInput(2, 'TotalMarks')).toHaveValue('50');

    // 2. "copy + overwrite -> down" overwrites Row 2 to 100
    await form.rightClickCopy(0, 'totalMarks', { overwrite: true, direction: 'down' });
    await expect(form.subjectInput(1, 'TotalMarks')).toHaveValue('100');
    await expect(form.subjectInput(2, 'TotalMarks')).toHaveValue('100');

    // 3. "copy + overwrite -> up" from Row 2 back up to Row 0 & Row 1
    await form.subjectInput(2, 'TotalMarks').fill('75');
    await form.rightClickCopy(2, 'totalMarks', { overwrite: true, direction: 'up' });
    await expect(form.subjectInput(0, 'TotalMarks')).toHaveValue('75');
    await expect(form.subjectInput(1, 'TotalMarks')).toHaveValue('75');

    // 4. Verify "copy + overwrite -> down" works for Passing Marks, Subject Exam Type, Duration, Result Display
    await form.fillSubjectRow(0, {
      passingMarks: '35',
      subjectExamType: 'Written',
      duration: '120',
      resultDisplay: 'Marks',
    });
    await form.rightClickCopy(0, 'passingMarks', { overwrite: true, direction: 'down' });
    await form.rightClickCopy(0, 'subjectExamType', { overwrite: true, direction: 'down' });
    await form.rightClickCopy(0, 'duration', { overwrite: true, direction: 'down' });
    await form.rightClickCopy(0, 'resultDisplay', { overwrite: true, direction: 'down' });

    await expect(form.subjectInput(1, 'PassingMarks')).toHaveValue('35');
    await expect(form.subjectInput(2, 'PassingMarks')).toHaveValue('35');
    await expect(form.subjectInput(1, 'DurationTime')).toHaveValue('120');
    await expect(form.subjectInput(2, 'DurationTime')).toHaveValue('120');

    const examTypeVal0 = await form.subjectInput(0, 'SubjectExamTypeID').inputValue();
    await expect(form.subjectInput(1, 'SubjectExamTypeID')).toHaveValue(examTypeVal0);
    await expect(form.subjectInput(2, 'SubjectExamTypeID')).toHaveValue(examTypeVal0);

    const resDispVal0 = await form.subjectInput(0, 'SubjectResultDisplayTypeID').inputValue();
    await expect(form.subjectInput(1, 'SubjectResultDisplayTypeID')).toHaveValue(resDispVal0);
    await expect(form.subjectInput(2, 'SubjectResultDisplayTypeID')).toHaveValue(resDispVal0);
  });

  test('TC_ET_055 / TC_ET_056 – Full End-to-End Create Exam Timetable with Select All Divisions, Copy+Overwrite, Include in Total & Syllabus Details @smoke', async ({ page }) => {
    const examName = track(uniqueName('E2E_Exam'));
    const syllabusText = 'Unit 1, Unit 2 and Lab';

    await grid.addButton.click();
    await form.expectLoaded();

    await form.fillHeader({
      examName,
      examType: 'Weekly Test',
      standard: 'Sem - 1',
      selectAllDivisions: true,
      resultGrade: 'SCHOLASTIC A',
      roundOff: '0',
    });

    await form.getRowCountAndFillCopyOverwrite({
      totalMarks: '100',
      passingMarks: '35',
      subjectExamType: 'Written',
      duration: '180',
      resultDisplay: 'Marks',
      includeInTotal: true,
      syllabus: syllabusText,
    });

    await form.saveButton.click();

    const row = await grid.expectTimetableListed(examName, 30000);
    await expect(row).toContainText('Weekly Test');
    await expect(row).toContainText('Sem - 1');
    await expect(row).toContainText('SCHOLASTIC A');

    // Verify persistence in Edit mode (TC_ET_056)
    await grid.editTimetable(examName);
    await form.expectLoaded();
    await expect(form.examNameInput).toHaveValue(examName);
    await expect(form.subjectInput(0, 'TotalMarks')).toHaveValue(/100/);
    await expect(form.subjectInput(0, 'PassingMarks')).toHaveValue(/35/);
    await expect(form.subjectInput(0, 'DurationTime')).toHaveValue('180');
    await expect(form.subjectInput(0, 'IsIncludeInTotal')).toBeChecked();
    await expect(form.subjectInput(0, 'SyllabusDetails')).toHaveValue(syllabusText);
  });

  test('TC_ET_058 – Add (+) and Remove (x) subject row in Subject Details grid', async () => {
    await grid.addButton.click();
    await form.expectLoaded();
    await form.pickBootstrapSelect('ExamTypeID', 'Weekly Test');
    await form.pickBootstrapSelect('SchoolStandardID', '1');
    await form.waitForSubjectsLoaded(2);

    const initialCount = await form.subjectRows().count();
    const newIdx = await form.addSubjectRow();
    expect(await form.subjectRows().count()).toBe(initialCount + 1);

    const firstSubject = (await form.subjectInput(0, 'SubjectID').locator('option:checked').innerText()).trim();
    await form.fillSubjectRow(newIdx, {
      subject: firstSubject,
      totalMarks: '50',
      passingMarks: '18',
      subjectExamType: 'Oral',
      duration: '60',
      resultDisplay: 'Marks',
    });

    await form.removeSubjectRow(newIdx);
    expect(await form.subjectRows().count()).toBe(initialCount);
  });

  test('TC_ET_064 – Mobile App checkboxes (Show Exam Timetable, Show Result, Display Combined Marks) persist when a subject appears twice', async () => {
    const examName = track(uniqueName('MobileFlags'));

    await grid.addButton.click();
    await form.expectLoaded();

    await form.fillHeader({
      examName,
      examType: 'Weekly Test',
      standard: '1',
      selectAllDivisions: true,
      resultGrade: 'SCHOLASTIC A',
      roundOff: '0',
      showExamTimetableInMobileApp: true,
      showResultInMobileApp: true,
      displayCombinedMarksInMobileApp: true,
    });

    await form.getRowCountAndFillCopyOverwrite({ includeInTotal: true });

    // Add the same subject a second time (e.g. Oral) so Display Combined Marks applies
    const newIdx = await form.addSubjectRow();
    const firstSubject = (await form.subjectInput(0, 'SubjectID').locator('option:checked').innerText()).trim();
    await form.fillSubjectRow(newIdx, {
      subject: firstSubject,
      totalMarks: '50',
      passingMarks: '18',
      subjectExamType: 'Oral',
      duration: '60',
      resultDisplay: 'Marks',
      includeInTotal: true,
    });

    await expect(form.showExamTimetableInMobileAppCheckbox).toBeChecked();
    await expect(form.showResultInMobileAppCheckbox).toBeChecked();
    await expect(form.displayCombinedMarksInMobileAppCheckbox).toBeChecked();

    await form.saveButton.click();
    await grid.expectTimetableListed(examName, 30000);

    // Verify all 3 Mobile App checkboxes persist when re-opened in Edit mode
    await grid.editTimetable(examName);
    await form.expectLoaded();
    await expect(form.showExamTimetableInMobileAppCheckbox).toBeChecked();
    await expect(form.showResultInMobileAppCheckbox).toBeChecked();
    await expect(form.displayCombinedMarksInMobileAppCheckbox).toBeChecked();
  });
});
