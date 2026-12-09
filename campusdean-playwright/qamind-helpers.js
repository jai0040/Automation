import { expect } from '@playwright/test';

export async function waitForStable(page, timeout = 5000) {
    await page.waitForLoadState('domcontentloaded', { timeout }).catch(() => { });
    await page.waitForLoadState('networkidle', { timeout: Math.min(timeout, 3000) }).catch(() => { });
}

export async function waitForStepReady(page) {
    await page.waitForLoadState('domcontentloaded').catch(() => { });
}

export async function ensureMaximizedViewport(page) {
    const vp = page.viewportSize();
    if (!vp) {
        await page.setViewportSize({ width: 1920, height: 1080 }).catch(() => { });
    }
}

export function locatorsFromRecorded(page, target = {}) {
    const list = [];
    if (target.xpath) list.push(page.locator(`xpath=${target.xpath}`));
    if (target.selector) list.push(page.locator(target.selector));
    if (target.label) list.push(page.getByLabel(target.label));
    if (target.text) list.push(page.getByText(target.text));
    return list;
}

export async function resolve(page, strategies, timeout = 15000) {
    for (const loc of strategies) {
        const first = loc.first();
        if (await first.count().catch(() => 0)) {
            await first.waitFor({ state: 'attached', timeout }).catch(() => { });
            return first;
        }
    }
    const fallback = strategies[0].first();
    await fallback.waitFor({ state: 'visible', timeout });
    return fallback;
}

export async function ensureElementInClippingView(locator, timeout = 15000) {
    await expect(locator).toBeVisible({ timeout });
    await locator.scrollIntoViewIfNeeded().catch(() => { });
}

export async function recordedFill(page, value, target) {
    const loc = await resolve(page, locatorsFromRecorded(page, target));
    await expect(loc).toBeVisible({ timeout: 15000 });
    // Click first so inputs that start with readonly (removed on focus) become editable
    await loc.click();
    await loc.fill(String(value));
}

export async function recordedClick(page, target) {
    const loc = await resolve(page, locatorsFromRecorded(page, target));
    await expect(loc).toBeVisible({ timeout: 15000 });
    await loc.click();
}

export async function recordedKeypress(page, key, target) {
    const loc = await resolve(page, locatorsFromRecorded(page, target));
    await loc.press(key);
}

export async function recordedSelect(page, value, target) {
    const loc = await resolve(page, locatorsFromRecorded(page, target));
    if (await loc.isVisible().catch(() => false)) {
        await loc.selectOption({ label: value }).catch(() => loc.selectOption(value));
        return;
    }
    // Bootstrap-Select UI fallback when native <select> is hidden
    const container = loc.locator('xpath=ancestor::*[contains(@class,"bootstrap-select")][1]');
    if (await container.count().catch(() => 0)) {
        const btn = container.locator('button.dropdown-toggle').first();
        if (await btn.isVisible().catch(() => false)) {
            await btn.click();
            const item = container.locator('.dropdown-menu li a').filter({ hasText: value }).first();
            await expect(item).toBeVisible({ timeout: 10000 });
            await item.click();
            return;
        }
    }
    await loc.selectOption({ label: value }, { force: true }).catch(() => loc.selectOption(value, { force: true }));
}

export async function recordedUpload(page, files, target) {
    const loc = await resolve(page, locatorsFromRecorded(page, target));
    await loc.setInputFiles(files);
}

export async function recordedSwitchWindow(page, index = -1) {
    const pages = page.context().pages();
    const target = index >= 0 ? pages[index] : pages[pages.length - 1];
    if (target) await target.bringToFront();
    return target || page;
}

export async function recordedCloseWindow(page) {
    await page.close();
}
