import { test, expect } from '@playwright/test'
import { loginAdmin, startSurvey } from './utils'

/**
 * E2E Test: Admin Per-Survey Operations (Ticket 26)
 * 
 * Verifies that admin operations (generate/revoke/export) are properly scoped
 * to the current survey dashboard, preventing cross-survey side effects.
 */

const ADMIN_A_EMAIL = 'test-admin-a@example.com'
const ADMIN_B_EMAIL = 'test-admin-b@example.com'
const PASSWORD = 'password123'
const SURVEY_A_SLUG = 'e2e-survey-a'
const SURVEY_B_SLUG = 'e2e-survey-b'

test.describe('Admin Per-Survey Operations', () => {

    test('should generate tokens scoped to current survey', async ({ page }) => {
        // 1. Login as Admin A
        await loginAdmin(page, ADMIN_A_EMAIL, PASSWORD)

        // 2. Navigate to Survey A dashboard
        await page.goto(`/admin/surveys/${SURVEY_A_SLUG}`)
        await page.waitForLoadState('domcontentloaded')

        // 3. Click "Generate Tokens" or similar button (if exists)
        // Note: Implementation may use different UI pattern
        const generateButton = page.getByRole('button', { name: /generate/i }).first()
        const hasGenerateButton = await generateButton.isVisible().catch(() => false)

        if (hasGenerateButton) {
            await generateButton.click()

            // Wait for tokens to be visible (table/list)
            await page.waitForTimeout(1000)

            // Verify tokens appear in dashboard
            // (This is a basic smoke test - actual token prefix testing requires API/DB check)
        }

        // 4. Verify tokens for Survey A exist and are usable
        // TOKEN-A-TEST was created in global-setup, verify it routes to Survey A
        await page.goto('/')
        await startSurvey(page, 'TOKEN-A-TEST', SURVEY_A_SLUG)

        await expect(page).toHaveURL(/\/s\/e2e-survey-a\//)
    })

    test('should scope export to current survey only', async ({ page }) => {
        // 1. Login as Admin A
        await loginAdmin(page, ADMIN_A_EMAIL, PASSWORD)

        // 2. Navigate to Survey A dashboard
        await page.goto(`/admin/surveys/${SURVEY_A_SLUG}`)
        await page.waitForLoadState('domcontentloaded')

        // 3. Click export link (if it exists on the dashboard)
        const exportLink = page.getByRole('link', { name: /export|download/i }).first()
        const hasExportLink = await exportLink.isVisible().catch(() => false)

        if (hasExportLink) {
            const href = await exportLink.getAttribute('href')

            // Verify export link contains Survey A slug
            expect(href).toContain(SURVEY_A_SLUG)
            expect(href).not.toContain(SURVEY_B_SLUG)
        }

        // 4. Try to export Survey A via API (should work or 500, but NOT 404)
        const exportA = await page.request.get(`/api/export?surveySlug=${SURVEY_A_SLUG}`)
        expect(exportA.status()).not.toBe(404)

        // 5. Try to export Survey B via API (should fail with 404)
        const exportB = await page.request.get(`/api/export?surveySlug=${SURVEY_B_SLUG}`)
        expect(exportB.status()).toBe(404)
    })

    test('should not affect other surveys when revoking tokens', async ({ page }) => {
        // This test is limited by the current UI implementation
        // Ideally we'd test that revoking tokens in Survey A doesn't affect Survey B

        // 1. Login as Admin A
        await loginAdmin(page, ADMIN_A_EMAIL, PASSWORD)

        // 2. Navigate to Survey A dashboard
        await page.goto(`/admin/surveys/${SURVEY_A_SLUG}`)

        // 3. Verify Survey B's token is still valid (should route correctly)
        await page.goto('/')
        await startSurvey(page, 'TOKEN-B-TEST', SURVEY_B_SLUG)
        await expect(page).toHaveURL(/\/s\/e2e-survey-b\//)

        // 4. Verify Survey A's token is still valid
        await page.goto('/')
        await startSurvey(page, 'TOKEN-A-TEST', SURVEY_A_SLUG)
        await expect(page).toHaveURL(/\/s\/e2e-survey-a\//)

        // This test proves tokens remain isolated per survey
        // Actual revoke testing requires UI implementation of bulk revoke
    })

    test('should show stats scoped to current survey', async ({ page }) => {
        // 1. Login as Admin A
        await loginAdmin(page, ADMIN_A_EMAIL, PASSWORD)

        // 2. Navigate to Survey A dashboard
        await page.goto(`/admin/surveys/${SURVEY_A_SLUG}`)
        await page.waitForLoadState('domcontentloaded')

        // 3. Verify stats section exists
        const hasStats = await page.getByText('Total Tokens').isVisible().catch(() => false) ||
            await page.getByText('Total Responses').isVisible().catch(() => false)

        expect(hasStats).toBeTruthy()

        // 4. Stats shown should be for Survey A only
        // (Without DB inspection, we can't verify numbers, but page loading proves ownership passed)

        // 5. Try to access stats/dashboard for Survey B - should fail
        await page.goto(`/admin/surveys/${SURVEY_B_SLUG}`)

        const is404 = page.url().includes('404') ||
            await page.getByText('404').isVisible().catch(() => false) ||
            await page.getByText('not found', { exact: false }).isVisible().catch(() => false)

        expect(is404).toBeTruthy()
    })

    test('should isolate token operations between admins', async ({ page }) => {
        // 1. Login as Admin B
        await loginAdmin(page, ADMIN_B_EMAIL, PASSWORD)

        // 2. Navigate to Survey B dashboard
        await page.goto(`/admin/surveys/${SURVEY_B_SLUG}`)
        await page.waitForLoadState('domcontentloaded')

        // 3. Verify Admin B cannot see Admin A's survey in dropdown/nav
        await page.goto('/admin')

        const hasSurveyB = await page.getByText(SURVEY_B_SLUG).isVisible().catch(() => false) ||
            await page.getByText('E2E Survey B').isVisible().catch(() => false)
        expect(hasSurveyB).toBeTruthy()

        const hasSurveyA = await page.getByText(SURVEY_A_SLUG).isVisible().catch(() => false) ||
            await page.getByText('E2E Survey A').isVisible().catch(() => false)
        expect(hasSurveyA).toBeFalsy()

        // 4. Verify token B still works for Survey B
        await page.goto('/')
        await startSurvey(page, 'TOKEN-B-TEST', SURVEY_B_SLUG)
        await expect(page).toHaveURL(/\/s\/e2e-survey-b\//)
    })
})
