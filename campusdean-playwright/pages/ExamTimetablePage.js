const { expect } = require('@playwright/test');

/**
 * Page Object: Exam -> Exam Timetable (grid screen).
 */
class ExamTimetablePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    const sidebar = page.locator('aside.main-sidebar, aside, [role="complementary"]');
    this.menuExam = sidebar
      .locator('a')
      .filter({ hasText: /Exam/ })
      .filter({ hasNotText: /Online/ })
      .first();

    this.menuExamTimetable = sidebar
      .locator('a')
      .filter({ hasText: /^\s*Exam\s*Timetable\s*$/i })
      .first();

    this.addButton = page.locator('#btnAddExamTimeTable');
    this.printButton = page.locator('.k-grid-print, a:has-text("Print")').first();
    this.printSettingButton = page.locator('a:has-text("Print Setting"), button:has-text("Print Setting")').first();
  }

  row(examName) {
    return this.page
      .locator('#ExamTimeTableList tbody tr, .k-grid-content tbody tr')
      .filter({ hasText: examName });
  }

  async open() {
    await this.page.goto('/Dashboard/Index', { waitUntil: 'load' });
    await this.page.locator('#Loader').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => { });

    if (await this.addButton.isVisible().catch(() => false)) {
      return;
    }

    if (!(await this.menuExamTimetable.isVisible().catch(() => false))) {
      await expect(this.menuExam).toBeVisible({ timeout: 15000 });
      await this.page.locator('#Loader').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => { });
      await this.menuExam.click();
      if (!(await this.menuExamTimetable.isVisible({ timeout: 1500 }).catch(() => false))) {
        await this.menuExam.click();
      }
    }

    await expect(this.menuExamTimetable).toBeVisible({ timeout: 15000 });
    await this.menuExamTimetable.click();
    await this.expectOnGrid();
  }

  async expectOnGrid(timeout = 30000) {
    await expect(this.addButton).toBeVisible({ timeout });
  }

  async expectTimetableListed(examName, timeout = 20000) {
    await this.expectOnGrid(timeout);
    const targetRow = this.row(examName);
    await expect(targetRow).toHaveCount(1, { timeout });
    return targetRow;
  }

  async editTimetable(examName) {
    const targetRow = await this.expectTimetableListed(examName);
    await targetRow.locator('a[title="EDIT"], [onclick*="EditExamTimeTable"]').first().click();
  }

  async deleteTimetable(examName) {
    await this.open();
    const targetRow = this.row(examName);
    if (!(await targetRow.count())) return;

    await targetRow.locator('a[title="DELETE"], [onclick*="DeleteExamTimeTable"]').first().click();

    // If marks exist, a SweetAlert confirmation appears; otherwise deletion runs immediately
    const confirmBtn = this.page.locator('.swal-button--confirm, .sweet-alert button.confirm').first();
    if (await confirmBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await confirmBtn.click();
    }

    await expect(this.row(examName)).toHaveCount(0, { timeout: 20000 });
  }
}

module.exports = ExamTimetablePage;
