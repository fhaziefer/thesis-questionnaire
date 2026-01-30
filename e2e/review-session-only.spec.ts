
import { test, expect } from '@playwright/test';
import { startSurvey } from './utils';

test('Review Page Security: Session-Based Only', async ({ page }) => {
    const targetSlug = 'tesis-jdr-ie-teachers-v1';

    // 1. Visit Review Page DIRECTLY without token/session
    // Must FAIL (redirect to /s/expired)
    await page.goto(`/s/${targetSlug}/review`);
    await expect(page).toHaveURL(/\/s\/expired/);

    // 2. Start valid session via proper entry flow
    const token = 'REVIEW-TEST-TOKEN';
    await startSurvey(page, token, targetSlug);

    // Wait for consent or section page
    await page.waitForURL(/\/s\/.+\/(consent|\d+)/);

    // Handle consent if shown
    if (page.url().includes('/consent')) {
        await page.locator('label[for="consent-check"]').click();
        await page.getByRole('button', { name: 'Lanjutkan' }).click();
        // Wait for section page
        await page.waitForURL(/\/s\/.+\/\d+/);
    }

    // 3. Navigate to Review Page (now with session)
    await page.goto(`/s/${targetSlug}/review`);
    await expect(page.getByRole('heading', { name: 'Tinjau Jawaban Anda' })).toBeVisible({ timeout: 30000 });

    // 4. Verify URL is clean (no ?r= or responseId)
    expect(page.url()).not.toContain('?r=');
    expect(page.url()).not.toContain('responseId=');

});
