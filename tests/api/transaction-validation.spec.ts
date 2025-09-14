import { test, expect } from '@playwright/test';
import { getState } from '../../utils/state';
import { loadTestState } from '../../utils/test-state';

test.describe('ParaBank API Transaction Tests', () => {
  const baseUrl = 'https://parabank.parasoft.com/parabank';

  test.beforeAll(async () => {
    // Load state from file first, then from memory
    const fileState = loadTestState();
    const memoryState = getState();
    const state = Object.keys(memoryState).length > 0 ? memoryState : fileState;
    
    console.log('[API Test] Initial state:', state);
    if (!state || Object.keys(state).length === 0) {
      console.error('[API Test] No state found. Please run UI tests first.');
      throw new Error('UI test state not found. Run UI tests before API tests.');
    }
  });

  test('1) Search and validate bill payment transaction', async ({ request }) => {
    // Get the state from UI tests
    const state = getState();
    console.log('[API Test] Transaction validation state:', state);
    
    const { newSavingsAccountId, billPayAmount, billPayPayee } = state;
    expect(newSavingsAccountId, 'Savings account ID should exist').toBeTruthy();
    expect(billPayAmount, 'Bill payment amount should exist').toBeTruthy();
    expect(billPayPayee, 'Payee name should exist').toBeTruthy();

    // Search transactions by amount
    const response = await request.get(
      `${baseUrl}/services/bank/accounts/${newSavingsAccountId}/transactions/amount/${billPayAmount}`
    );
    expect(response.ok()).toBeTruthy();
    
    // Validate transaction details
    const transactions = await response.json();
    expect(Array.isArray(transactions)).toBeTruthy();
    expect(transactions.length).toBeGreaterThan(0);

    // Find the bill payment transaction
    const billPayment = transactions.find(tx => 
      tx.amount === billPayAmount && 
      tx.description.includes('Bill Payment to ' + billPayPayee)
    );
    expect(billPayment).toBeTruthy();

    // Validate transaction fields
    expect(billPayment).toMatchObject({
      accountId: Number(newSavingsAccountId),
      type: 'Debit',
      amount: billPayAmount
    });
  });
});