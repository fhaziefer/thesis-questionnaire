
import { test, expect } from '@playwright/test';

test('Session Security: Direct Access Without Session Redirects', async ({ page }) => {
    // 1. Try to access Section 1 directly without a session
    await page.goto('/s/tesis-jdr-ie-teachers-v1/1');

    // 2. Expect strict redirect to Expired page
    await expect(page).toHaveURL(/\/s\/expired/);
});

test('Session Security: Direct Access To Review Without Session Redirects', async ({ page }) => {
    await page.goto('/s/tesis-jdr-ie-teachers-v1/review');
    await expect(page).toHaveURL(/\/s\/expired/);
});
