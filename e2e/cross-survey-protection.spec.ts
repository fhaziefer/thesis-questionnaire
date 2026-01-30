import { test, expect } from '@playwright/test';
import { startSurvey } from './utils';

test.describe('Cross-Survey Protection', () => {
    const VALID_TOKEN = 'TEST-CONSENT-FLOW';

    test('should block access to a different survey slug with an active session', async ({ page }) => {
        // 1. Start session with valid token (survey auto-detected)
        await startSurvey(page, VALID_TOKEN);

        // Get the actual survey slug from the URL
        const initialUrl = page.url();
        const match = initialUrl.match(/\/s\/([^/]+)\//);
        const actualSlug = match ? match[1] : 'tesis-jdr-ie-teachers-v1';

        // 2. Try to navigate to a different survey slug (e.g. "other-survey")
        const otherSlug = 'other-survey-slug';
        await page.goto(`/s/${otherSlug}/consent`);

        // 3. Expect redirect to expired page
        await expect(page).toHaveURL('/s/expired');

        // 4. Try section page on other slug
        await page.goto(`/s/${otherSlug}/1`);
        await expect(page).toHaveURL('/s/expired');

        // 5. Try review page on other slug
        await page.goto(`/s/${otherSlug}/review`);
        await expect(page).toHaveURL('/s/expired');

        // 6. Navigate back to original slug -> should still work
        await page.goto(`/s/${actualSlug}/consent`);
        // Should NOT be expired (session is valid for this slug)
        // Note: It might redirect to section 1 or stay on consent depending on logic, 
        // but definitely NOT /s/expired for a valid session.
        // Actually startSurvey waits for redirect to /s/slug/..., so we are logged in.

        const finalUrl = page.url();
        expect(finalUrl).not.toContain('/s/expired');
        expect(finalUrl).toContain(`/s/${actualSlug}/`);
    });
});
