import { test, expect } from '@playwright/test';

test.describe('Redirect Policy', () => {
    test('should redirect /s/[slug] to /', async ({ page }) => {
        // Use a generic slug
        const slug = 'tesis-jdr-ie-teachers-v1';

        // Navigate to the slug page
        await page.goto(`/s/${slug}`);

        // Expect redirect to home
        await expect(page).toHaveURL('/');

        // Verify we are on the home page (look for Hero heading)
        await expect(page.getByRole('heading', { name: 'Research Survey' })).toBeVisible();
    });

    test('should redirect /s/[slug]?token=abc to / and strip params', async ({ page }) => {
        const slug = 'tesis-jdr-ie-teachers-v1';

        // Navigate with query params
        await page.goto(`/s/${slug}?token=abc`);

        // Expect redirect to home
        await expect(page).toHaveURL('/');

        // Verify URL does not contain token
        const url = page.url();
        expect(url).not.toContain('token=');
    });
});
