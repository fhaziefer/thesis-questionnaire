import { test, expect } from '@playwright/test';

test.describe('Navigation Flow', () => {
    test.beforeEach(async ({ page }) => {
        // Start from home
        await page.goto('/');
        await page.getByPlaceholder('Masukkan Token Akses Anda').fill('TEST-TOKEN-123');
        await page.getByRole('button', { name: 'Mulai Survey' }).click();

        // Handle Consent if redirected there
        // Note: Deterministic flow is Home -> Consent -> Section 1
        // Wait for URL to settle
        await page.waitForURL(/\/s\/.*\/consent|\/s\/.*\/1/);

        if (page.url().includes('/consent')) {
            await page.getByRole('checkbox').check();
            await page.getByRole('button', { name: 'Lanjutkan' }).click();
        }
    });

    test('should support linear navigation and back button', async ({ page }) => {
        // Ensure we are on Section 1
        await expect(page).toHaveURL(/\/s\/.*\/1/);

        // 1. Check "Back" button is NOT visible on Section 1
        // Depending on implementation, it might be hidden or disabled or rendered as spacer
        // The implementation renders a spacer <div> if index <= 1
        // So we just check there is no button with name "Kembali"
        await expect(page.getByRole('button', { name: 'Kembali' })).not.toBeVisible();

        // 2. Fill random answers for Section 1 to enable Next
        // We just need to answer required questions. 
        // JD01, JD02, JD03 are likely on page 1 based on config.
        // Or we can just click "Selanjutnya" and see if it error, then fill.
        // Better: select options.
        // Assuming there are questions, select first option for all visible radiogroups
        const questionGroups = page.locator('fieldset');
        const count = await questionGroups.count();

        for (let i = 0; i < count; i++) {
            // Select the first radio option in each group
            await questionGroups.nth(i).getByRole('radio').first().click();
            // Small delay between clicks
            await page.waitForTimeout(100);
        }

        // CRITICAL: Wait for toast to disappear (it blocks the Next button)
        await page.waitForTimeout(2000);

        // 3. Click Next
        await page.getByRole('button', { name: 'Selanjutnya' }).click();

        // 4. Verify we are on Section 2
        await expect(page).toHaveURL(/\/s\/.*\/2/);

        // 5. Check "Back" button IS visible on Section 2
        const backBtn = page.getByRole('button', { name: 'Kembali' });
        await expect(backBtn).toBeVisible();

        // 6. Click Back
        await backBtn.click();

        // 7. Verify we are back on Section 1
        await expect(page).toHaveURL(/\/s\/.*\/1/);

        // 8. Verify answers persisted (optional, but good)
        // Check if first radio is checked
        await expect(page.locator('fieldset').first().getByRole('radio').first()).toBeChecked();
    });
});
