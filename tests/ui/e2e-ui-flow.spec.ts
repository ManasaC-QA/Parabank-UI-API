import { test, expect } from '@playwright/test';
import { randomString, currencyToNumber } from '../../utils/helpers';
import { mergeState } from '../../utils/state';
import { saveTestState } from '../../utils/test-state';

// Helper function to ensure logged in state
async function ensureLoggedIn(page: any, username: string, password: string) {
  // Navigate with longer timeout and wait for load
  await page.goto('https://parabank.parasoft.com/', {
    timeout: 60000,
    waitUntil: 'domcontentloaded'
  });
  
  // Wait for login form to be ready
  await page.waitForSelector('input[name="username"]', { timeout: 30000 });
  await page.fill('input[name="username"]', username);
  await page.fill('input[name="password"]', password);
  
  // Click login and wait for navigation
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle', timeout: 60000 }),
    page.getByRole('button', { name: /Log In/i }).click()
  ]);
  
  // Verify login success
  await expect(page.locator('#leftPanel .smallText')).toContainText('Welcome', { timeout: 30000 });
  await expect(page.locator('#accountTable')).toBeVisible({ timeout: 30000 });
}

const testUser = {
  username: `user_${Date.now()}`,
  password: 'Password123!',
  firstName: 'John',
  lastName: 'Doe'
};

test.describe.serial('ParaBank E2E UI Flow', () => {
  const sharedUser = testUser;

  let primaryAccount: string | undefined;
  let newSavingsAccount: string | undefined;
  const billAmount = 25; // USD

  test.beforeAll(async () => {
    console.log('Starting ParaBank E2E Test Suite with user:', sharedUser.username);
  });

  test.beforeEach(async ({ context, page }) => {
    await context.clearCookies();
    page.on('console', msg => console.log(msg.text()));
    page.on('pageerror', err => console.error(`Page error: ${err.message}`));
    console.log('Setting up test for user:', sharedUser.username);
  });

  test('1) Navigate & Register a new user', async ({ page }) => {
    await test.step('Open registration page', async () => {
      await page.goto('https://parabank.parasoft.com/', { 
        waitUntil: 'domcontentloaded',
        timeout: 30000 
      });
      await expect(page).toHaveTitle(/ParaBank/);
      await page.getByRole('link', { name: 'Register' }).click();
    });

    await test.step('Fill registration form', async () => {
      await page.fill('input[name="customer.firstName"]', sharedUser.firstName);
      await page.fill('input[name="customer.lastName"]', sharedUser.lastName);
      await page.fill('input[name="customer.address.street"]', '123 Test Street');
      await page.fill('input[name="customer.address.city"]', 'Test City');
      await page.fill('input[name="customer.address.state"]', 'TS');
      await page.fill('input[name="customer.address.zipCode"]', '10001');
      await page.fill('input[name="customer.phoneNumber"]', '1234567890');
      await page.fill('input[name="customer.ssn"]', '123-45-6789');
      await page.fill('input[name="customer.username"]', sharedUser.username);
      await page.fill('input[name="customer.password"]', sharedUser.password);
      await page.fill('input[name="repeatedPassword"]', sharedUser.password);
      
      // Submit form and wait for navigation
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle' }),
        page.getByRole('button', { name: /Register/i }).click()
      ]);
    });

    await test.step('Verify registration success', async () => {
      await expect(page.getByText(/Your account was created successfully/)).toBeVisible();
      await expect(page.locator('#leftPanel .smallText')).toContainText(sharedUser.firstName, { timeout: 30000 });
    });

    mergeState({ username: sharedUser.username, password: sharedUser.password });
  });

  test('2) Login with created user', async ({ page }) => {
    await ensureLoggedIn(page, sharedUser.username, sharedUser.password);
  });

  test('3) Verify Global navigation menu in home page', async ({ page }) => {
    await ensureLoggedIn(page, sharedUser.username, sharedUser.password);

    // Verify all menu items are present
    const expectedMenuItems = [
      'Accounts Overview',
      'Open New Account',
      'Transfer Funds',
      'Bill Pay',
      'Find Transactions'
    ];

    for (const item of expectedMenuItems) {
      const menuLink = page.getByRole('link', { name: new RegExp(item, 'i') });
      await expect(menuLink).toBeVisible({ timeout: 30000 });
    }
  });

  test('4) Capture primary account number', async ({ page }) => {
    await ensureLoggedIn(page, sharedUser.username, sharedUser.password);
    
    const accountTable = page.locator('#accountTable');
    await expect(accountTable).toBeVisible({ timeout: 30000 });
    
    const firstAccountLink = accountTable.locator('a').first();
    await expect(firstAccountLink).toBeVisible();
    primaryAccount = (await firstAccountLink.textContent()) ?? undefined;
    expect(primaryAccount).toBeTruthy();
  });

  test('5) Create new Savings account', async ({ page }) => {
    await ensureLoggedIn(page, sharedUser.username, sharedUser.password);
    
    const newAccountLink = page.getByRole('link', { name: /Open New Account/i });
    await expect(newAccountLink).toBeVisible({ timeout: 30000 });
    await newAccountLink.click();
    await expect(page).toHaveURL(/openaccount/);

    await page.selectOption('#type', { label: 'SAVINGS' });
    if (primaryAccount) {
      await page.selectOption('#fromAccountId', { label: primaryAccount });
    }
    await page.getByRole('button', { name: /Open New Account/i }).click();

    const newAcctLink = page.locator('a#newAccountId, .title a').first();
    await expect(newAcctLink).toBeVisible();
    const newAcctText = await newAcctLink.textContent();
    newSavingsAccount = newAcctText ?? undefined;
    expect(newSavingsAccount).toBeTruthy();

    mergeState({ primaryAccountId: primaryAccount, newSavingsAccountId: newSavingsAccount });
  });

  test('6) Validate Accounts overview page balance details', async ({ page }) => {
    await ensureLoggedIn(page, sharedUser.username, sharedUser.password);
    
    const accountTable = page.locator('#accountTable');
    await expect(accountTable).toBeVisible({ timeout: 30000 });
    
    const savingsRow = accountTable.locator('tr').filter({ hasText: new RegExp(String(newSavingsAccount)) });
    await expect(savingsRow).toBeVisible({ timeout: 30000 });
    
    const balanceText = await savingsRow.locator('td').nth(1).textContent();
    expect(balanceText).toBeTruthy();
    const balance = currencyToNumber(balanceText || '0');
    expect(balance).toBeGreaterThanOrEqual(0);
  });

  test('7) Transfer funds from savings account', async ({ page }) => {
    test.skip(!newSavingsAccount || !primaryAccount, 'Accounts not available');
    await ensureLoggedIn(page, sharedUser.username, sharedUser.password);

    const transferLink = page.getByRole('link', { name: /Transfer Funds/i });
    await expect(transferLink).toBeVisible({ timeout: 30000 });
    await transferLink.click();
    await expect(page).toHaveURL(/transfer/);

    await page.fill('input#amount', '100');
    await page.selectOption('select#fromAccountId', { label: String(newSavingsAccount) });
    await page.selectOption('select#toAccountId', { label: String(primaryAccount) });
    await page.getByRole('button', { name: /Transfer/i }).click();

    await expect(page.getByText(/Transfer Complete/i)).toBeVisible();
    await expect(page.getByText(/\$100.00 has been transferred/i)).toBeVisible();
  });

  test('8) Pay bill with savings account', async ({ page }) => {
    test.skip(!newSavingsAccount, 'Savings account not created');
    await ensureLoggedIn(page, sharedUser.username, sharedUser.password);
    
    const billPayLink = page.getByRole('link', { name: /Bill Pay/i });
    await expect(billPayLink).toBeVisible({ timeout: 30000 });
    await billPayLink.click();
    await expect(page).toHaveURL(/billpay/);

    const payee = randomString('Payee');
    await page.fill('input[name="payee.name"]', payee);
    await page.fill('input[name="payee.address.street"]', '1 Main St');
    await page.fill('input[name="payee.address.city"]', 'Test City');
    await page.fill('input[name="payee.address.state"]', 'TS');
    await page.fill('input[name="payee.address.zipCode"]', '12345');
    await page.fill('input[name="payee.phoneNumber"]', '5555555555');
    await page.fill('input[name="payee.accountNumber"]', '654321');
    await page.fill('input[name="verifyAccount"]', '654321');
    await page.fill('input[name="amount"]', String(billAmount));
    await page.selectOption('select[name="fromAccountId"]', { label: String(newSavingsAccount) });

    await Promise.all([
      page.waitForResponse(response => response.url().includes('billpay') && response.status() === 200),
      page.getByRole('button', { name: /Send Payment/i }).click()
    ]);

    await expect(page.getByText(/Bill Payment Complete/i)).toBeVisible();
    await expect(page.getByText(payee)).toBeVisible();
    await expect(page.locator('#amount')).toContainText(String(billAmount));

    // Store complete transaction details for API validation
    const finalState = {
      newSavingsAccountId: newSavingsAccount,
      billPayAmount: billAmount,
      billPayPayee: payee,
      transactionDate: new Date().toISOString()
    };
    mergeState(finalState);
    saveTestState(finalState);
  });
});
