
import { test, expect } from '@playwright/test';

test('Expire and Resume Flow', async ({ page, context }) => {
    // 1. Start Survey
    const token = 'RESUME-TEST-' + Date.now(); // Unique token
    // Use a predictable token for resume? Or just use the one we just made.
    // We need to ensure the token exists in DB first? 
    // Our "Start" flow assumes token exists? 
    // Wait, in dev/prev steps we assumed "TEST-CONSENT-FLOW" exists.
    // We should probably rely on a known token or create one via API if possible.
    // For now let's reuse 'TEST-CONSENT-FLOW' but we need to reset it or ignore previous state.
    // Actually, let's just use 'TEST-CONSENT-FLOW' and assume it's multi-use or clean.
    // The script set maxUses: 100.

    const targetToken = 'TEST-CONSENT-FLOW';

    await page.goto('/');
    await page.getByTestId('token-input').fill(targetToken);
    await page.getByTestId('start-survey-button').click();

    // Consent
    await page.locator('label[for="consent-check"]').click();
    await page.getByRole('button', { name: 'Lanjutkan' }).click();

    // Land on Section 1
    await expect(page).toHaveURL(/\/s\/tesis-jdr-ie-teachers-v1\/1/);

    // 2. Clear Cookies to Simulate Expiration
    await context.clearCookies();

    // 3. Try access Section 1 again
    await page.reload();

    // Should redirect to slug home or expired? 
    // Current logic: middleware/page guard redirects to `/s/slug` if no session.
    // If we want to test "expired page", we might need to manually go there or trigger the "session invalid" logic that redirects there.
    // The `SectionForm` redirects to `/s/expired` on save error, but page load redirects to `/s/slug`.
    // Let's verify it redirects to `/s/slug` (Home for that survey) or `/` depending on implementation.
    // Based on `[sectionOrder]/page.tsx`: `if (!sessionId) redirect('/s/expired')`
    await expect(page).toHaveURL(/\/s\/expired/); // New architecture redirects to expired page

    // 4. Go to Expired Page explicitly to check the UX (since we can't easily force the specific "mid-action" expire without mocking)
    await page.goto('/s/expired');
    await expect(page.getByText('Sesi Berakhir')).toBeVisible();
    await expect(page.getByText('masukkan token Anda')).toBeVisible();

    // 5. Click "Kembali ke Beranda" (actual link text on expired page)
    await page.getByRole('link', { name: 'Kembali ke Beranda' }).click();
    await expect(page).toHaveURL('/');

    // 6. Re-enter Token
    await page.getByTestId('token-input').fill(targetToken);
    await page.getByTestId('start-survey-button').click();

    // 7. Should Resume (Consent maybe skipped or shown? Logic says "createOrResumeResponse" returns "isResume: true")
    // Consent form handles "isResume" by toasting and pushing to last section.
    // So we expect to land on Consent Page first (since `joinSurvey` redirects there), 
    // then user clicks Agree? NO. 
    // `joinSurvey` -> `/s/slug/consent`.
    // `ConsentForm` -> `createOrResume`.
    // If `createOrResume` returns `isResume: true`, ConsentForm redirects to section.

    // Let's see:
    await expect(page).toHaveURL(/\/s\/tesis-jdr-ie-teachers-v1\/consent/);
    await page.locator('label[for="consent-check"]').click();
    await page.getByRole('button', { name: 'Lanjutkan' }).click();

    // Should go to Section 1 (or last section)
    await expect(page).toHaveURL(/\/s\/tesis-jdr-ie-teachers-v1\/1/);
});
