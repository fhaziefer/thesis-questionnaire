import { test, expect } from '@playwright/test';

test.describe('Admin Login Security', () => {

    test('should rate limit after 10 failed attempts', async ({ page }) => {
        await page.goto('/admin/login');

        // We can assume we are on the login page.
        // If redirects to admin dashboard, we are already logged in? 
        // Ideally we should start fresh.

        // Fill in wrong password 10 times
        const WRONG_PASSWORD = 'wrong-password-123';

        for (let i = 0; i < 10; i++) {
            await page.fill('input[type="password"]', WRONG_PASSWORD);
            await page.click('button[type="submit"]');

            // Should show error message "Invalid password"
            // Wait for it to appear to ensure request completed
            await expect(page.getByText('Invalid password')).toBeVisible({ timeout: 5000 });

            // Simple delay to let the UI reset or just clear input if needed
            // Assuming the UI clears or we can just refill
        }

        // 11th Attempt
        await page.fill('input[type="password"]', WRONG_PASSWORD);
        await page.click('button[type="submit"]');

        // Expect "Too many attempts" error
        await expect(page.getByText('Too many attempts', { exact: false })).toBeVisible();
    });

});
