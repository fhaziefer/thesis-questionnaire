
import { test, expect } from '@playwright/test';
import { execSync } from 'child_process';

const SURVEY_SLUG = 'tesis-jdr-ie-teachers-v1';

// Helper to generate a fresh token
function generateToken() {
    // Generate 1 token, label PREFIX, 1 use, 1 day valid
    const output = execSync(`npx tsx scripts/tokens_generate.ts ${SURVEY_SLUG} 1 E2ERESG 1 1`).toString();
    const lines = output.split('\n');
    const csvLine = lines[1];
    const [token] = csvLine.split(',');
    return token;
}

// Helper to seed answers
function seedAnswers(responseId: string, mode: 'all' | 'missing_one') {
    execSync(`npx tsx scripts/seed_response.ts ${responseId} ${mode}`);
}

test.describe('Survey Submission Flow', () => {

    test('Canonical Flow: Privacy -> Incomplete Block -> Complete -> Submit', async ({ page }) => {
        const token = generateToken();

        // 1. Start Survey
        // 1. Start Survey via Home
        await page.goto('/');

        // Enter token manually
        await page.getByTestId('token-input').fill(token);
        await page.getByTestId('start-survey-button').click();

        // Consent
        // Check the consent box
        await page.locator('label[for="consent-check"]').click();
        // Click Lanjutkan
        await page.getByRole('button', { name: 'Lanjutkan' }).click();

        // Verify we get to section 1 (NO ?r= in URL)
        await page.waitForURL(/\/1$/, { timeout: 15000 });
        const url = new URL(page.url());
        expect(url.searchParams.get('r')).toBeNull();

        // 2. Seed "Missing One" state using Token
        console.log(`Seeding response for token ${token} as missing_one...`);
        seedAnswers(`token:${token}`, 'missing_one');

        // 3. Go to Review Page
        await page.goto(`/s/${SURVEY_SLUG}/review`);
        expect(new URL(page.url()).searchParams.get('r')).toBeNull();

        // 4. Verify Blocked
        await expect(page.getByText('Review Your Answers')).toBeVisible();

        // The "Submit Survey" button should be disabled
        // Note: In ReviewPanel, if not complete, the button is disabled.
        // Or if we check isSubmitting.
        // Let's check for visual indication or Just check the button state.
        const submitBtn = page.getByRole('button', { name: 'Submit Survey' });
        await expect(submitBtn).toBeDisabled();

        // 5. Complete the survey
        console.log(`Seeding response for token ${token} as all...`);
        seedAnswers(`token:${token}`, 'all');

        // Reload to reflect new state
        await page.reload();

        // 6. Verify Unblocked
        await expect(submitBtn).toBeEnabled();

        // 7. Submit
        await submitBtn.click();

        // 8. Verify Done Page
        await expect(page).toHaveURL(/\/done$/);
        await expect(page.getByText('Terima Kasih!')).toBeVisible();

        // 9. Verify cannot return
        await page.goto(`/s/${SURVEY_SLUG}/review`);
        await expect(page).toHaveURL(/\/done$/);
    });
});
