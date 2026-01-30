import { test, expect } from '@playwright/test';

test.describe('Likert Scale Accessibility', () => {
    test.beforeEach(async ({ page }) => {
        // Start from home with valid token
        await page.goto('/');
        await page.getByPlaceholder('Masukkan Token Akses Anda').fill('TEST-CONSENT-FLOW');
        await page.getByRole('button', { name: 'Mulai Survey' }).click();

        // Handle Consent
        await page.waitForURL(/\/s\/.*\/consent|\/s\/.*\/1/);
        if (page.url().includes('/consent')) {
            await page.locator('label[for="consent-check"]').click();
            await page.getByRole('button', { name: 'Lanjutkan' }).click();
        }
        await expect(page).toHaveURL(/\/s\/.*\/1/);
    });

    test('should support keyboard navigation (Tab + Arrow Keys)', async ({ page }) => {
        // 1. Locate the first question group
        const firstGroup = page.getByRole('radiogroup').first();

        // 2. Press Tab to focus the group (focus should land on unchecked item or first item)
        // Let's click the header to reset focus context then Tab.
        await page.locator('h1').click();
        await page.keyboard.press('Tab');

        // 3. Verify interaction with Arrow Keys
        // Click the first item to ensure it is available and active context
        await firstGroup.getByRole('radio', { name: '1' }).click();
        await expect(firstGroup.getByRole('radio', { name: '1' })).toBeChecked();

        // Focus it to start keyboard session
        await firstGroup.getByRole('radio', { name: '1' }).focus();

        // Press Right Arrow -> Should move focus to '2'
        await page.keyboard.press('ArrowRight');
        await expect(firstGroup.getByRole('radio', { name: '2' })).toBeFocused();

        // Press Left Arrow -> Should move focus back to '1'
        await page.keyboard.press('ArrowLeft');
        await expect(firstGroup.getByRole('radio', { name: '1' })).toBeFocused();
    });

    test('should show validation error and link via aria-describedby', async ({ page }) => {
        // 1. Try to submit empty form
        await page.getByRole('button', { name: 'Selanjutnya' }).click();

        // 2. Verify Error Message is visible
        const firstGroup = page.getByRole('radiogroup').first();
        const errorMsg = page.locator('p.text-destructive').first();
        await expect(errorMsg).toBeVisible();
        await expect(errorMsg).toContainText('Please select an option');

        // 3. Verify aria-describedby association
        const errorId = await errorMsg.getAttribute('id');
        expect(errorId).toBeTruthy();

        // Check that the radiogroup has aria-describedby pointing to this id
        const describedBy = await firstGroup.getAttribute('aria-describedby');
        // Note: Radix Radio Group might put it on the root div, which is what we grabbed
        expect(describedBy).toBe(errorId);
    });
});
