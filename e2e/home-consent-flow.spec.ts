import { test, expect } from '@playwright/test';

test.describe('Home Becomes the Gate', () => {
    test('should support full entry flow: Home -> Token -> Consent -> Section 1', async ({ page }) => {
        // 1. Visit Home
        await page.goto('/');
        await expect(page.getByRole('heading', { name: 'Research Survey' })).toBeVisible();

        // 2. Enter Token
        // Use REVIEW-TEST-TOKEN as it is resilient/reusable for testing
        const token = 'REVIEW-TEST-TOKEN';
        await page.getByPlaceholder('Masukkan Token Akses Anda').fill(token);
        await page.getByRole('button', { name: 'Mulai Survey' }).click();

        // 3. Verify Redirect to Consent
        await expect(page).toHaveURL(/\/s\/.*\/consent/);
        await expect(page.getByRole('heading', { name: 'Research Survey (Informed Consent)' })).toBeVisible();

        // 4. Agree and Continue
        await page.locator('label[for="consent-check"]').click();
        await page.getByRole('button', { name: 'Lanjutkan' }).click();

        // 5. Verify Landing on Section 1
        await expect(page).toHaveURL(/\/s\/.*\/1/);
        // Verify a known element on Section 1 (e.g., Progress bar or Title)
        // Adjust selector based on actual content
        await expect(page.locator('h1')).toBeVisible();
    });
});
