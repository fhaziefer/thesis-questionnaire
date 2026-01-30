import { test, expect } from '@playwright/test';

test.describe('Admin Console', () => {

    test('should redirect unauthenticated users to login', async ({ page }) => {
        await page.goto('/admin');
        await expect(page).toHaveURL(/\/admin\/login/);
    });

    test('should login successfully with correct credentials', async ({ page }) => {
        await page.goto('/admin/login');
        await page.fill('input[name="email"]', 'admin@example.com'); // Default env email
        await page.fill('input[name="password"]', 'admin'); // Default env password
        await page.click('button[type="submit"]');

        await expect(page).toHaveURL(/\/admin/);
        await expect(page.locator('text=Researcher Console')).toBeVisible();
    });

    test('should show error for invalid credentials', async ({ page }) => {
        await page.goto('/admin/login');
        await page.fill('input[name="email"]', 'admin@example.com');
        await page.fill('input[name="password"]', 'wrong');
        await page.click('button[type="submit"]');

        // Generic error message for anti-enumeration
        await expect(page.locator('text=Invalid credentials')).toBeVisible();
    });

    test('should generate tokens via UI', async ({ page }) => {
        // Login with email+password
        await page.goto('/admin/login');
        await page.fill('input[name="email"]', 'admin@example.com');
        await page.fill('input[name="password"]', 'admin');
        await page.click('button[type="submit"]');
        await expect(page).toHaveURL(/\/admin/);

        // Fill Generate Form - Use specific button inside the form
        await page.fill('input[name="prefix"]', 'E2E_UI');
        await page.fill('input[name="count"]', '2');

        // Use a more specific selector to avoid matching Card Title "Generate Tokens"
        // The button text is "Generate Tokens" but inside the form.
        // We can use the submit button type.
        await page.click('button[type="submit"] >> text=Generate Tokens');

        // Expect toast success (with longer timeout and flexible text matching)
        await expect(page.getByText(/generated.*tokens/i)).toBeVisible({ timeout: 15000 });
    });

    test('should allow export download via admin session', async ({ page }) => {
        // Login to set cookie (email+password)
        await page.goto('/admin/login');
        await page.fill('input[name="email"]', 'admin@example.com');
        await page.fill('input[name="password"]', 'admin');
        await page.click('button[type="submit"]');
        await expect(page).toHaveURL(/\/admin/);

        // Wait to avoid rate limit (429) - increased to 5s for parallel test runs
        await page.waitForTimeout(5000);

        // Use Playwright request API which shares cookie state
        const response = await page.request.get('/api/export?surveySlug=tesis-jdr-ie-teachers-v1');

        expect(response.status()).toBe(200);
        const text = await response.text();
        expect(text).toContain('responseId'); // CSV header check
    });
});
