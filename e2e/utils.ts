import { Page, expect } from '@playwright/test';

/**
 * Logs in as an admin user.
 * Used by E2E tests for admin isolation, ownership, and scoped operations.
 */
export async function loginAdmin(
    page: Page,
    email: string,
    password: string
) {
    await page.goto('/admin/login')
    await page.fill('input[type="email"]', email)
    await page.fill('input[type="password"]', password)
    await page.click('button[type="submit"]')

    // Wait for redirect to admin dashboard
    await page.waitForURL(/\/admin/, { timeout: 5000 })
}

/**
 * Starts survey by entering token on home page.
 * Token-only flow: Survey is auto-detected from the token's database record.
 * This is the ONLY correct way to enter a survey after the architectural change
 * that enforces "Home is the ONLY Gate".
 */
export async function startSurvey(
    page: Page,
    token: string,
    expectedSlug?: string
) {
    // 1. Go to home (canonical entry point)
    await page.goto('/');

    // 2. Fill token input (with fallback selectors)
    const input = page.getByTestId('token-input')
        .or(page.getByPlaceholder(/masukkan.*token/i))
        .or(page.getByPlaceholder(/kode akses/i));
    await input.fill(token);

    // 3. Click start button (with fallback)
    const startButton = page.getByTestId('start-survey-button')
        .or(page.getByRole('button', { name: /mulai|start/i }));
    await startButton.click();

    // 4. Wait for redirect to survey (slug auto-detected from token)
    // Match any valid survey slug pattern: /s/{slug}/...
    await expect(page).toHaveURL(new RegExp(`/s/[^/]+/`), {
        timeout: 10000
    });

    // 5. If expectedSlug provided, verify it matches
    if (expectedSlug) {
        await expect(page).toHaveURL(new RegExp(`/s/${expectedSlug}/`));
    }
}

/**
 * Helper to start survey with pre-seeded test data.
 * Tokens must match those in seed scripts.
 */
export async function startSurveyWithSeed(
    page: Page,
    seedMode: 'all' | 'missing_one' | 'empty' = 'all'
) {
    // Tokens from seed script
    const tokens = {
        all: 'F25XE9TOEKCKFOZ6VNZ7',
        missing_one: 'RL2QUIBFEPQVO5Z2PIDB',
        empty: 'RL2QUIBFEPQVO5Z2PIDB' // Before seeding answers
    };

    await startSurvey(page, tokens[seedMode]);
}
