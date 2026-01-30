
import { test, expect } from '@playwright/test';

test('Invalid Session Redirects to Expired', async ({ page, context }) => {
    const targetSlug = 'tesis-jdr-ie-teachers-v1';

    // 1. Visit Section Page without session
    // Should Redirect to /s/expired
    await page.goto(`/s/${targetSlug}/1`);
    await expect(page).toHaveURL(/\/s\/expired/);

    // 2. Visit Review Page without session
    await page.goto(`/s/${targetSlug}/review`);
    await expect(page).toHaveURL(/\/s\/expired/);

});
