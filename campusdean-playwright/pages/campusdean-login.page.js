import { expect } from '@playwright/test';
import {
    waitForStable,
    waitForStepReady,
    ensureMaximizedViewport,
    recordedFill,
    recordedSelect,
    recordedSwitchWindow,
    recordedCloseWindow,
    recordedClick,
    recordedKeypress,
    recordedUpload,
    resolve,
    locatorsFromRecorded,
    ensureElementInClippingView,
} from '../qamind-helpers';

export function logStep(step, msg) {
    console.log(`[QAMind Step ${step}] ${msg}`);
}

export function logStepData(step, value, label, privateValue = false) {
    // A private value is never printed: this log is captured as run output
    // and stored against the run, so a password here is a password in the
    // database and on screen.
    const printable = privateValue ? '[redacted]' : value == null ? '' : String(value);
    console.log(`[QAMind Step Data] ${JSON.stringify({ step, value: printable, label, private: privateValue })}`);
}

export class RecordedFlowPage {
    constructor(page) {
        this.page = page;
        this.vars = {};
    }

    interpolate(value) {
        return value.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_match, key) => this.vars[String(key).trim()] ?? '');
    }

    interpolateTarget(target) {
        return Object.fromEntries(
            Object.entries(target).map(([key, value]) => [
                key,
                typeof value === 'string' ? this.interpolate(value) : value,
            ]),
        );
    }

    interpolateJs(code) {
        const replaceValue = (_match, key) => JSON.stringify(this.vars[String(key).trim()] ?? '');
        return code
            .replace(/(['\"])\{\{\s*([^}]+?)\s*\}\}\1/g, (_match, _quote, key) => replaceValue(_match, key))
            .replace(/\{\{\s*([^}]+?)\s*\}\}/g, replaceValue);
    }

    jsVariablePrelude() {
        const varsJson = JSON.stringify(this.vars);
        const namedVars = Object.entries(this.vars)
            .filter(([key]) => /^[A-Za-z_$][\w$]*$/.test(key))
            .map(([key, value]) => `const ${key} = ${JSON.stringify(value)};`);
        return [`const vars = ${varsJson};`, 'const qamindVars = vars;', ...namedVars].join('\n');
    }

    buildJsCode(code) {
        const prelude = this.jsVariablePrelude();
        const body = this.interpolateJs(code);
        return prelude ? `${prelude}\n${body}` : body;
    }

    async login(username, password) {
        const usernameValue = username || this.interpolate('Arthinfosoft123@gmail.com');
        const passwordValue = password || (typeof process !== 'undefined' ? process.env.QAMIND_LOGIN_PASSWORD : '') || this.interpolate('{{QAMIND_LOGIN_PASSWORD}}');
        logStep(2, 'Enter username');
        await waitForStepReady(this.page);
        await recordedFill(this.page, usernameValue, this.interpolateTarget({ xpath: '//input[@name=\'UserName\']', label: 'User Name' }), { step: 2 });
        logStepData(2, usernameValue, 'Username');
        logStep(4, 'Enter password');
        await waitForStepReady(this.page);
        await recordedFill(this.page, passwordValue, this.interpolateTarget({ xpath: '//input[@name=\'Passwords\']', label: 'Password' }), { step: 4 });
        logStepData(4, passwordValue, 'Password', true);
        await this.page.waitForLoadState('domcontentloaded', { timeout: 60000 }).catch(() => { });
        await waitForStable(this.page);
    }
    async goto() {
        await ensureMaximizedViewport(this.page);
        await this.page.goto('https://test.campusdean.com/Login/Index');
        await waitForStable(this.page);
    }
    async assertPresentElementIsPresentInput() {
        logStep(1, 'Element is present: //input[@name=\'UserName\']');
        await waitForStepReady(this.page);
        const resolvedTarget = this.interpolateTarget({ xpath: '//input[@name=\'UserName\']' });
        const resolvedTargetText = [resolvedTarget.xpath, resolvedTarget.selector, resolvedTarget.text]
            .filter((value) => typeof value === 'string' && value.length > 0)
            .join(' | ');
        if (resolvedTargetText) logStepData(1, resolvedTargetText, 'Resolved target');
        const strategies = locatorsFromRecorded(this.page, resolvedTarget);
        if (!strategies.length) throw new Error('No locator strategies for element-present assertion');
        const target = await resolve(this.page, strategies, 15000, resolvedTarget, { step: 1 });
        await ensureElementInClippingView(target, 15000);
    }
    async keypressStep3() {
        logStep(3, 'Press Tab');
        await waitForStepReady(this.page);
        await recordedKeypress(this.page, 'Tab', this.interpolateTarget({ xpath: '//input[@name=\'UserName\']' }), { step: 3 });
        await waitForStable(this.page, 5000).catch(() => { });
    }
    async keypressStep5() {
        logStep(5, 'Press ArrowDown');
        await waitForStepReady(this.page);
        await recordedKeypress(this.page, 'ArrowDown', this.interpolateTarget({ xpath: '//input[@name=\'Passwords\']' }), { step: 5 });
        await waitForStable(this.page, 5000).catch(() => { });
    }
    async clickLogIn() {
        logStep(6, 'Click on Log In');
        await waitForStepReady(this.page);
        await recordedClick(this.page, this.interpolateTarget({ xpath: '//button[@id=\'btnLogin\']', text: 'Log In' }), { step: 6 });
        await waitForStable(this.page, 20000).catch(() => { });
    }
    async assertPresentElementIsPresentInput2() {
        logStep(7, 'Element is present: //input[@id=\'SearchMenu\']');
        await waitForStepReady(this.page);
        const resolvedTarget = this.interpolateTarget({ xpath: '//input[@id=\'SearchMenu\']' });
        const resolvedTargetText = [resolvedTarget.xpath, resolvedTarget.selector, resolvedTarget.text]
            .filter((value) => typeof value === 'string' && value.length > 0)
            .join(' | ');
        if (resolvedTargetText) logStepData(7, resolvedTargetText, 'Resolved target');
        const strategies = locatorsFromRecorded(this.page, resolvedTarget);
        if (!strategies.length) throw new Error('No locator strategies for element-present assertion');
        const target = await resolve(this.page, strategies, 15000, resolvedTarget, { step: 7 });
        await ensureElementInClippingView(target, 15000);
    }
    async fillSearch() {
        logStep(8, 'Enter search text in Search...');
        await waitForStepReady(this.page);
        const value = this.interpolate('Arthinfosoft123@gmail.com');
        await recordedFill(this.page, value, this.interpolateTarget({ xpath: '//input[@id=\'SearchMenu\']', label: 'Search...' }), { step: 8 });
        logStepData(8, value, 'Search...');
    }
    async selectDropdownStep9() {
        logStep(9, 'SchoolMasterModel.SchoolID');
        await waitForStepReady(this.page);
        const value = this.interpolate('SDE');
        await recordedSelect(this.page, value, this.interpolateTarget({ xpath: '//select[@name=\'SchoolMasterModel.SchoolID\']', label: '//select[@name=\'SchoolMasterModel.SchoolID\']', tag: 'select' }), { step: 9 });
        logStepData(9, value, 'Selected option');
    }
    async keypressStep10() {
        logStep(10, 'Press Enter');
        await waitForStepReady(this.page);
        await recordedKeypress(this.page, 'Enter', this.interpolateTarget({ xpath: '//select[@name=\'SchoolMasterModel.SchoolID\']' }), { step: 10 });
        await waitForStable(this.page, 5000).catch(() => { });
    }
    async selectDropdownStep11() {
        logStep(11, 'SchoolMasterModel.SchoolID');
        await waitForStepReady(this.page);
        const value = this.interpolate('Lotus School');
        await recordedSelect(this.page, value, this.interpolateTarget({ xpath: '//select[@name=\'SchoolMasterModel.SchoolID\']', label: '//select[@name=\'SchoolMasterModel.SchoolID\']', tag: 'select' }), { step: 11 });
        logStepData(11, value, 'Selected option');
    }
}