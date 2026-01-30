
import { test, expect } from '@playwright/test';
import { execSync } from 'child_process';
import { startSurvey } from './utils';

const SURVEY_SLUG = 'tesis-jdr-ie-teachers-v1';

// Helper to generate a fresh token
function generateToken() {
    try {
        const output = execSync(`npx tsx scripts/tokens_generate.ts ${SURVEY_SLUG} 1 E2ETEST 1 1`).toString();
        const lines = output.split('\n');
        const csvLine = lines[1];
        const [token, url] = csvLine.split(',');
        return { token, url };
    } catch (e) {
        console.error("Failed to generate token", e);
        throw e;
    }
}

test.describe('Survey Clean URL Flow', () => {

    test('Verify no ?r= param throughout flow', async ({ page }) => {
        const { token } = generateToken();

        // 1. Use startSurvey helper (canonical entry flow)
        await startSurvey(page, token, SURVEY_SLUG);

        // 2. Consent Page
        await expect(page.getByText('Informed Consent')).toBeVisible({ timeout: 15000 });
        expect(page.url()).not.toContain('?r=');
        expect(page.url()).not.toContain('r=');

        // Check consent checkbox first to enable the button
        await page.locator('label[for="consent-check"]').click();
        // Click consent button (actual text is 'Lanjutkan')
        await page.getByRole('button', { name: 'Lanjutkan' }).click();

        // 3. Section 1
        await expect(page.getByText('Job Demands (JD)')).toBeVisible({ timeout: 15000 });
        expect(page.url()).not.toContain('?r=');
        expect(page.url()).not.toContain('r=');
        expect(page.url()).toMatch(/\/1$/); // Ends in /1

        // Answer one question to trigger save (use text selector for custom radio)
        const firstQ = page.locator('fieldset').first();
        await firstQ.getByText('Setuju', { exact: true }).click();

        // Wait a moment for autosave (debounced)
        await page.waitForTimeout(1000);

        // Verify URL remains clean (no ?r= added)
        expect(page.url()).not.toContain('?r=');
        expect(page.url()).not.toContain('r=');

        // Test objective achieved: verified URL stays clean throughout flow
    });

});
