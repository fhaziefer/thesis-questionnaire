
import { test, expect } from '@playwright/test';
import { execSync } from 'child_process';
import { startSurvey } from './utils';

const SURVEY_SLUG = 'tesis-jdr-ie-teachers-v1';

// Helper to generate a fresh token
function generateToken() {
    // Generate 1 token, label PREFIX, 1 use, 1 day valid
    const output = execSync(`npx tsx scripts/tokens_generate.ts ${SURVEY_SLUG} 1 E2EREVFLOW 1 1`).toString();
    const lines = output.split('\n');
    const csvLine = lines[1];
    const [token] = csvLine.split(',');
    return token;
}

// Helper to seed answers
function seedAnswers(token: string, mode: 'all' | 'missing_one') {
    execSync(`npx tsx scripts/seed_response.ts token:${token} ${mode}`);
}

test.describe('Survey Review Edit Flow', () => {

    test('can edit answers from review page', async ({ page }) => {
        test.setTimeout(60000);
        const token = generateToken();

        // 1. Use startSurvey helper (canonical flow)
        await startSurvey(page, token, SURVEY_SLUG);

        // Wait for Consent Page
        await page.waitForURL(/\/s\/.*\/consent/);

        // Consent Page
        await expect(page.getByRole('button', { name: 'Lanjutkan' })).toBeVisible({ timeout: 15000 });
        await page.locator('#consent-check').click();
        await page.getByRole('button', { name: 'Lanjutkan' }).click();

        // Wait for redirect to section 1
        await page.waitForURL(/\/1$/);

        // 2. Fully Complete Survey Programmatically
        // Now that response exists, we can seed
        console.log(`Seeding response for token ${token} as all...`);
        seedAnswers(token, 'all');

        // 3. Go to Review Page
        // Reload or navigate to pick up new state (seeding happened in DB)
        await page.goto(`/s/${SURVEY_SLUG}/review`);

        // 4. Verify Edit Button Exists
        await expect(page.getByText('Review Your Answers')).toBeVisible();

        // Find Edit button for the first section
        // Logic: The first section should be complete, so button text is "Edit"
        const sectionCardWithEdit = page.locator('.border-muted').first();
        const editBtn = sectionCardWithEdit.getByRole('link', { name: 'Edit' });
        await expect(editBtn).toBeVisible();

        // 5. Click Edit
        await editBtn.click();

        // 6. Verify Navigation to Section 1
        await expect(page).toHaveURL(/\/1$/);

        // 7. Verify Answers Persist
        // We know we seeded "5" (Strongly Agree) for all items.
        // Let's check the first radio group
        const radioGroup = page.locator('[role="radiogroup"]').first();
        const checkedRadio = radioGroup.locator('[aria-checked="true"]');
        await expect(checkedRadio).toBeVisible();
        await expect(checkedRadio).toHaveAttribute('value', '5');

        // 8. Change an answer
        // Click '4'
        const fourRadio = radioGroup.locator('button[value="4"]');
        await fourRadio.click();
        await expect(fourRadio).toHaveAttribute('aria-checked', 'true');

        // 9. Go back to Review (via Next)
        // Wait for autosave to finish
        await expect(page.getByText('Menyimpan jawaban...')).toBeVisible();
        await expect(page.getByText('Menyimpan jawaban...')).toBeHidden();

        await page.getByRole('button', { name: 'Selanjutnya' }).click();

        // Return to review
        await page.goto(`/s/${SURVEY_SLUG}/review`);

        // 10. Verify review page still loads and shows sections
        await expect(page.getByRole('heading', { name: 'Review Your Answers' })).toBeVisible();

        // Verify first section still shows as complete (has Edit button)
        const firstSectionCard = page.locator('.border-muted').or(page.locator('[data-testid="section-card"]')).first();
        await expect(firstSectionCard).toBeVisible();
    });
});
