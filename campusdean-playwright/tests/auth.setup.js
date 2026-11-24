const { test: setup, expect } = require('@playwright/test');
const LoginPage = require('../pages/LoginPage');
const env = require('../config/env');
const { uiText } = require('../utils/testData');

const AUTH_FILE = 'playwright/.auth/admin.json';

setup('authenticate once and save the session', async ({ page }) => {

  // Increase overall test timeout to 90 seconds
  setup.setTimeout(90000);

  setup.skip(
    !env.isCredentialConfigured,
    'Set TEST_USERNAME and TEST_PASSWORD in .env'
  );

  const loginPage = new LoginPage(page);

  console.log('Step 1: Opening login page...');
  await loginPage.gotoLoginPage();

  console.log('Step 2: Logging in...');
  await loginPage.login(env.username, env.password);

  console.log('Step 3: Waiting for dashboard...');
  await page.waitForURL(
    new RegExp(uiText.expectedDashboardPath, 'i'),
    {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    }
  );

  await expect(page).toHaveURL(
    new RegExp(uiText.expectedDashboardPath, 'i')
  );

  console.log('Step 4: Saving authentication session...');

  await page.context().storageState({
    path: AUTH_FILE
  });

  console.log('Authentication successful. Session saved.');

});