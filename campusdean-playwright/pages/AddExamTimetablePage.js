const { expect } = require('@playwright/test');

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const COPY_FIELD_MAP = {
  totalMarks: 'TotalMarks',
  passingMarks: 'PassingMarks',
  subjectExamType: 'SubjectExamTypeID',
  duration: 'DurationTime',
  resultDisplay: 'SubjectResultDisplayTypeID',
};

/**
 * Page Object: Exam -> Exam Timetable -> Add / Edit Exam Timetable.
 */
class AddExamTimetablePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.form = page.locator('#frmExamTimeTable');
    this.examNameInput = page.locator('#ExamName');
    this.examTypeSelect = page.locator('#ExamTypeID');
    this.standardSelect = page.locator('#SchoolStandardID');
    this.divisionSelect = page.locator('#StandardDivisionIDs');
    this.divisionWrap = page.locator('.k-multiselect-wrap').first();
    this.divisionSelectAllCheckbox = page.locator('#T_StandardDivisionIDs');
    this.resultGradeSelect = page.locator('#ResultGradeID');
    this.roundOffSelect = page.locator('#RoundOff');
    this.remarksInput = page.locator('#Remarks');
    this.showExamTimetableInMobileAppCheckbox = page.locator('#IsApplicableMobileApp');
    this.showResultInMobileAppCheckbox = page.locator('#ShowResultInMobileApp');
    this.displayCombinedMarksInMobileAppCheckbox = page.locator('#CombineResultInMobileApp');
    this.selectAllIncludeCheckbox = page.locator('#selectAll');

    this.saveButton = page.locator('button.btnSaveExamTimeTable');
    this.cancelButton = page.locator('a[onclick*="CreateCancel"]').first();
    this.printButton = page.locator('a[onclick*="PrintTimeTable"]').first();
    this.addSubjectRowButton = page.locator('#ExamTimeTable tfoot button, button[data-bind*="addNewRow"]').first();
  }

  async expectLoaded(timeout = 30000) {
    await expect(this.form).toBeVisible({ timeout });
    await expect(this.examNameInput).toBeVisible({ timeout });
    await expect(this.saveButton).toBeVisible({ timeout });
  }

  async pickBootstrapSelect(selectId, optionText) {
    const select = this.page.locator(`#${selectId}`);

    // Wait until the original select element is available.
    await expect(select).toBeAttached({ timeout: 15000 });

    // Find the Bootstrap Select wrapper from the select element itself.
    const container = select.locator(
      'xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " bootstrap-select ")][1]'
    );

    // If Bootstrap Select is initialized, use its dropdown.
    if (await container.count()) {
      await expect(container).toBeVisible({ timeout: 15000 });

      const toggle = container.locator('button.dropdown-toggle').first();
      await toggle.scrollIntoViewIfNeeded();
      await toggle.click();

      // The dropdown can be rendered outside the original wrapper (.bs-container.open).
      const menu = this.page.locator(
        '.bs-container.open .dropdown-menu:visible, ' +
        '.bootstrap-select.open .dropdown-menu:visible'
      ).last();

      await expect(menu).toBeVisible({ timeout: 10000 });

      const item = menu.locator('li a').filter({
        hasText: new RegExp(`^\\s*${esc(optionText)}\\s*$`, 'i')
      }).first();

      await expect(item).toBeVisible({ timeout: 10000 });
      await item.click();
      await expect(menu).toBeHidden({ timeout: 5000 }).catch(() => { });
    } else {
      // Fallback if the control is a normal HTML select.
      await select.selectOption({ label: optionText });
    }

    // Wait for the selection to be applied.
    await expect(select).toHaveValue(/.+/, { timeout: 10000 });
  }

  async selectAllDivisions() {
    await expect(this.divisionWrap).toBeVisible({ timeout: 15000 });
    await this.divisionWrap.click();
    await expect(this.divisionSelectAllCheckbox).toBeVisible({ timeout: 10000 });
    if (!(await this.divisionSelectAllCheckbox.isChecked())) {
      await this.divisionSelectAllCheckbox.click();
    }
    // Close popup cleanly without clearing selection
    await this.examNameInput.click();
  }

  async selectDivisions(divisionNames = []) {
    await expect(this.divisionWrap).toBeVisible({ timeout: 15000 });
    await this.divisionWrap.click();
    const listBox = this.page.locator('#StandardDivisionIDs_listbox');
    await expect(listBox).toBeVisible({ timeout: 10000 });
    for (const name of divisionNames) {
      const opt = listBox.locator('li').filter({ hasText: new RegExp(`^\\s*${esc(name)}\\s*$`, 'i') }).first();
      await opt.click();
    }
    await this.examNameInput.click();
  }

  subjectRows() {
    return this.page.locator('#ExamTimeTable tbody tr').filter({
      has: this.page.locator('input[id$="_TotalMarks"]'),
    });
  }

  async waitForSubjectsLoaded(minRows = 1) {
    await expect(this.form).toBeVisible({ timeout: 15000 });

    await expect.poll(
      async () => this.subjectRows().count(),
      {
        timeout: 20000,
        message: 'Subject rows not loaded after selecting the exam standard'
      }
    ).toBeGreaterThanOrEqual(minRows);
  }

  subjectInput(rowIdx, suffix) {
    return this.page.locator(`#ExamTimeTableSubjectDetailsList__${rowIdx}_${suffix}`);
  }

  async addSubjectRow() {
    const before = await this.subjectRows().count();
    await this.addSubjectRowButton.scrollIntoViewIfNeeded();
    await this.addSubjectRowButton.click();
    await expect.poll(async () => this.subjectRows().count(), { timeout: 10000 }).toBe(before + 1);
    return before; // new row index
  }

  async removeSubjectRow(rowIdx) {
    const before = await this.subjectRows().count();
    const removeBtn = this.subjectRows().nth(rowIdx).locator('td:visible').first().locator('button, a').first();
    await removeBtn.scrollIntoViewIfNeeded();
    await removeBtn.click();
    await expect.poll(async () => this.subjectRows().count(), { timeout: 10000 }).toBe(before - 1);
  }

  async fillSubjectRow(rowIdx, data = {}) {
    if (data.subject) {
      const selectId = `ExamTimeTableSubjectDetailsList__${rowIdx}_SubjectID`;
      await this.pickBootstrapSelect(selectId, data.subject);
    }
    if (data.totalMarks !== undefined) {
      const el = this.subjectInput(rowIdx, 'TotalMarks');
      await el.fill(String(data.totalMarks));
      await el.press('Tab');
    }
    if (data.passingMarks !== undefined) {
      const el = this.subjectInput(rowIdx, 'PassingMarks');
      await el.fill(String(data.passingMarks));
      await el.press('Tab');
    }
    if (data.subjectExamType) {
      const selectId = `ExamTimeTableSubjectDetailsList__${rowIdx}_SubjectExamTypeID`;
      await this.pickBootstrapSelect(selectId, data.subjectExamType);
    }
    if (data.examDateTime) {
      const el = this.subjectInput(rowIdx, 'strExamDateTime');
      await el.fill(String(data.examDateTime));
      await el.press('Tab');
    }
    if (data.duration !== undefined) {
      const el = this.subjectInput(rowIdx, 'DurationTime');
      await el.fill(String(data.duration));
      await el.press('Tab');
    }
    if (data.resultDisplay) {
      const selectId = `ExamTimeTableSubjectDetailsList__${rowIdx}_SubjectResultDisplayTypeID`;
      await this.pickBootstrapSelect(selectId, data.resultDisplay);
    }
    if (data.includeInTotal !== undefined) {
      const cb = this.subjectInput(rowIdx, 'IsIncludeInTotal');
      const checked = await cb.isChecked();
      if (checked !== Boolean(data.includeInTotal)) {
        await cb.click({ force: true });
      }
    }
    if (data.syllabus !== undefined) {
      const syllabusInput = this.subjectInput(rowIdx, 'SyllabusDetails');
      await syllabusInput.fill(String(data.syllabus));
      await syllabusInput.press('Tab');
    }
  }

  /**
   * Right-clicks a td.indicator cell on rowIdx and triggers `copy` or `copy + overwrite`
   * in either `down` or `up` direction.
   */

  async rightClickCopy(rowIdx, fieldKey, { overwrite = false, direction = 'down' } = {}) {
    const suffix = COPY_FIELD_MAP[fieldKey];
    if (!suffix) {
      throw new Error(`Unknown copy fieldKey: ${fieldKey}`);
    }

    const fieldEl = this.subjectInput(rowIdx, suffix);
    const td = fieldEl.locator(
      'xpath=ancestor::td[contains(@class,"indicator")][1]'
    );

    await td.scrollIntoViewIfNeeded();
    await td.click({ button: 'right' });

    const menu = this.page.locator(
      '#indicatorclone.k-context-menu:visible, ul.k-context-menu:visible'
    ).last();

    await expect(menu).toBeVisible({ timeout: 10000 });
    // Let Kendo ContextMenu 500ms fadeIn finish before hovering submenu items
    await this.page.waitForTimeout(350);

    const modeLi = menu.locator(
      overwrite ? 'li.copy.overwrite' : 'li.copy.normal'
    ).first();

    await expect(modeLi).toBeVisible({ timeout: 5000 });

    const dirIcon = direction === 'up'
      ? 'i.fa-arrow-up'
      : 'i.fa-arrow-down';

    const dirItem = modeLi.locator(
      `li:has(${dirIcon})`
    ).first();

    // Hover the parent menu link; retry nudge/mouseenter if Kendo submenu did not open yet
    const modeLink = modeLi.locator('> .k-link, > span').first();
    await modeLink.hover();
    if (!(await dirItem.isVisible({ timeout: 1500 }).catch(() => false))) {
      await this.examNameInput.hover().catch(() => { });
      await modeLi.hover();
    }
    if (!(await dirItem.isVisible({ timeout: 1500 }).catch(() => false))) {
      await modeLi.dispatchEvent('mouseenter');
    }

    // Wait until the submenu item becomes visible.
    await expect(dirItem).toBeVisible({ timeout: 10000 });

    await dirItem.click();

    await expect(menu).toBeHidden({ timeout: 5000 }).catch(() => { });
  }


  async setAllIncludeInTotal(checked = true) {
    if (await this.selectAllIncludeCheckbox.isVisible().catch(() => false)) {
      const selectAllChecked = await this.selectAllIncludeCheckbox.isChecked();
      if (selectAllChecked !== checked) {
        await this.selectAllIncludeCheckbox.click({ force: true });
        await this.page.waitForTimeout(200);
      }
    }

    const rowsCount = await this.subjectRows().count();
    for (let i = 0; i < rowsCount; i++) {
      const cb = this.subjectInput(i, 'IsIncludeInTotal');
      await cb.setChecked(checked, { force: true });
    }
  }

  async setCustomCheckbox(checkboxLocator, checked = true) {
    await expect(checkboxLocator).toBeAttached({ timeout: 10000 });
    if ((await checkboxLocator.isChecked()) === Boolean(checked)) {
      return;
    }
    const id = await checkboxLocator.getAttribute('id');
    const visibleTarget = id
      ? this.page.locator(`label[for="${id}"], label:has(#${id}) span.checkmark`).first()
      : checkboxLocator.locator('xpath=following-sibling::span[contains(@class,"checkmark")][1]').first();

    await visibleTarget.scrollIntoViewIfNeeded();
    await visibleTarget.click();
    await expect(checkboxLocator).toBeChecked({ checked: Boolean(checked) });
  }

  async fillHeader({
    examName,
    examType,
    standard,
    selectAllDivisions = true,
    divisions = [],
    resultGrade,
    roundOff,
    remarks,
    showExamTimetableInMobileApp,
    showResultInMobileApp,
    displayCombinedMarksInMobileApp,
    waitForSubjects = true,
  }) {
    if (examName !== undefined) {
      await this.examNameInput.fill(examName);
      await this.examNameInput.press('Tab');
    }

    if (examType) {
      await this.pickBootstrapSelect('ExamTypeID', examType);
    }

    if (standard) {
      await this.pickBootstrapSelect('SchoolStandardID', standard);

      await expect(this.standardSelect).toHaveValue(
        await this.standardSelect.locator('option', {
          hasText: new RegExp(`^\\s*${esc(standard)}\\s*$`, 'i')
        }).first().getAttribute('value')
      );
    }

    if (selectAllDivisions) {
      await this.selectAllDivisions();
    } else if (divisions.length) {
      await this.selectDivisions(divisions);
    }

    if (resultGrade) {
      await this.pickBootstrapSelect('ResultGradeID', resultGrade);
    }

    if (roundOff !== undefined && roundOff !== '') {
      await this.pickBootstrapSelect('RoundOff', String(roundOff));
    }

    if (remarks) {
      await this.remarksInput.fill(remarks);
    }

    if (showExamTimetableInMobileApp !== undefined) {
      await this.setCustomCheckbox(this.showExamTimetableInMobileAppCheckbox, showExamTimetableInMobileApp);
    }
    if (showResultInMobileApp !== undefined) {
      await this.setCustomCheckbox(this.showResultInMobileAppCheckbox, showResultInMobileApp);
    }
    if (displayCombinedMarksInMobileApp !== undefined) {
      await this.setCustomCheckbox(this.displayCombinedMarksInMobileAppCheckbox, displayCombinedMarksInMobileApp);
    }

    // Wait after completing the header selections.
    if (standard && waitForSubjects) {
      await this.waitForSubjectsLoaded(1);
    }
  }

  async getRowCountAndFillCopyOverwrite({
    totalMarks = '100',
    passingMarks = '35',
    subjectExamType = 'Written',
    duration = '180',
    resultDisplay = 'Marks',
    includeInTotal = true,
    syllabus,
  } = {}) {
    await this.fillSubjectRow(0, {
      totalMarks,
      passingMarks,
      subjectExamType,
      duration,
      resultDisplay,
      syllabus,
    });

    const count = await this.subjectRows().count();
    if (count > 1) {
      await this.rightClickCopy(0, 'totalMarks', { overwrite: true, direction: 'down' });
      await this.rightClickCopy(0, 'passingMarks', { overwrite: true, direction: 'down' });
      await this.rightClickCopy(0, 'subjectExamType', { overwrite: true, direction: 'down' });
      await this.rightClickCopy(0, 'duration', { overwrite: true, direction: 'down' });
      await this.rightClickCopy(0, 'resultDisplay', { overwrite: true, direction: 'down' });
    }

    if (includeInTotal) {
      await this.setAllIncludeInTotal(true);
    }
  }

  async dismissSweetAlertIfPresent() {
    const btn = this.page.locator('.sweet-alert button.confirm, .swal-button--confirm').first();
    if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) {
      const msg = await this.page.locator('.sweet-alert p, .swal-text').first().innerText().catch(() => '');
      await btn.click();
      return msg;
    }
    return '';
  }
}

module.exports = AddExamTimetablePage;
