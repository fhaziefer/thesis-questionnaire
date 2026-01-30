
import { test, expect } from '@playwright/test';

test('Unified Entry Flow (No TokenGate)', async ({ page }) => {
    const targetSlug = 'tesis-jdr-ie-teachers-v1';

    // 1. Visit /s/[slug] directly
    // Should Redirect to Home
    await page.goto(`/s/${targetSlug}`);
    await expect(page).toHaveURL(/\/$/); // Should be at root

    // 2. Start from Home with valid token
    const token = 'REVIEW-TEST-TOKEN'; // Reusing known token
    await page.getByTestId('token-input').fill(token);
    await page.getByTestId('start-survey-button').click();

    // 3. Should go to Consent (since we are creating/resuming session)
    // If session persists from previous test, might go strictly to section.
    // But let's assume standard flow.
    // To match URL pattern:
    await expect(page).toHaveURL(/\/s\/tesis-jdr-ie-teachers-v1\/(consent|1|review)/);

});
