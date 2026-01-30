
import { test, expect } from '@playwright/test';

test('Consent Flow: Agree and Start', async ({ page }) => {
    // 1. Go to Home
    await page.goto('/');

    // 2. Enter Token
    // Using the token created by our script
    const token = 'TEST-CONSENT-FLOW';
    await page.getByTestId('token-input').fill(token);
    await page.getByTestId('start-survey-button').click();

    // 3. Verify Consent Page (slug is auto-detected from token)
    await expect(page).toHaveURL(/\/s\/[^/]+\/consent/);

    // 4. Agree
    // Click the label associated with the checkbox to check it
    await page.locator('label[for="consent-check"]').click();

    // Click "Lanjutkan"
    await page.getByRole('button', { name: 'Lanjutkan' }).click();

    // 5. Verify Redirect to Section 1
    await expect(page).toHaveURL(/\/s\/tesis-jdr-ie-teachers-v1\/1/);
});
