import { test, expect } from '@playwright/test';
import { RecordedFlowPage } from '../pages/campusdean-login.page'

test.use({
    baseURL: process.env.BASE_URL || 'https://test.campusdean.com/Login/Index',
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: undefined,
});

test('Campusdean Login', async ({ page }) => {
    test.setTimeout(330000);
    const username = 'Arthinfosoft123@gmail.com';
    const password = 'arth@123456';
    const pom = new RecordedFlowPage(page);
    await pom.goto();
    await pom.assertPresentElementIsPresentInput();
    await pom.login(username, password);
    await pom.keypressStep3();
    await pom.keypressStep5();
    await pom.clickLogIn();
    await pom.assertPresentElementIsPresentInput2();
    await pom.fillSearch();
    await pom.selectDropdownStep9();
    await pom.keypressStep10();
    await pom.selectDropdownStep11();
});