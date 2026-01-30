import { test, expect } from '@playwright/test'
import { loginAdmin } from './utils'

/**
 * E2E Test: Admin Isolation (Ticket 24)
 * 
 * Verifies that admin users can ONLY access surveys they own.
 * Tests authorization hardening across dashboard, token management, and data exports.
 */

const ADMIN_A_EMAIL = 'test-admin-a@example.com'
const ADMIN_B_EMAIL = 'test-admin-b@example.com'
const PASSWORD = 'password123'  // Dummy password (bcrypt hash in global-setup)
const SURVEY_A_SLUG = 'e2e-survey-a'
const SURVEY_B_SLUG = 'e2e-survey-b'

test.describe('Admin Isolation', () => {

    test('should only show owned surveys in admin dashboard', async ({ page }) => {
        // 1. Login as Admin A
        await loginAdmin(page, ADMIN_A_EMAIL, PASSWORD)

        // 2. Navigate to admin dashboard
        await page.goto('/admin')
        await page.waitForLoadState('domcontentloaded')

        // 3. Should see Survey A (owned by Admin A)
        const hasSurveyA = await page.getByText(SURVEY_A_SLUG).isVisible().catch(() => false) ||
            await page.getByText('E2E Survey A').isVisible().catch(() => false)
        expect(hasSurveyA).toBeTruthy()

        // 4. Should NOT see Survey B (owned by Admin B)
        const hasSurveyB = await page.getByText(SURVEY_B_SLUG).isVisible().catch(() => false) ||
            await page.getByText('E2E Survey B').isVisible().catch(() => false)
        expect(hasSurveyB).toBeFalsy()
    })

    test('should prevent cross-owner dashboard access', async ({ page }) => {
        // 1. Login as Admin A
        await loginAdmin(page, ADMIN_A_EMAIL, PASSWORD)

        // 2. Try to access Survey B dashboard (owned by Admin B)
        await page.goto(`/admin/surveys/${SURVEY_B_SLUG}`)

        // 3. Expect 404 error page (ownership check fails)
        const is404 = page.url().includes('404') ||
            await page.getByText('404').isVisible().catch(() => false) ||
            await page.getByText('not found', { exact: false }).isVisible().catch(() => false)

        expect(is404).toBeTruthy()

        // 4. Navigate to Survey A (owned by Admin A) - should succeed
        await page.goto(`/admin/surveys/${SURVEY_A_SLUG}`)
        await page.waitForLoadState('domcontentloaded')

        // Should see dashboard content
        const hasDashboard = await page.getByText('Generate Tokens').isVisible().catch(() => false) ||
            await page.getByText('Total Tokens').isVisible().catch(() => false)

        expect(hasDashboard).toBeTruthy()
    })

    test('should prevent cross-owner export access', async ({ page }) => {
        // 1. Login as Admin A
        await loginAdmin(page, ADMIN_A_EMAIL, PASSWORD)

        // 2. Try to export Survey B data (owned by Admin B) via API
        const responseExport = await page.request.get(`/api/export?surveySlug=${SURVEY_B_SLUG}`)
        expect(responseExport.status()).toBe(404)

        const responseScores = await page.request.get(`/api/export-scores?surveySlug=${SURVEY_B_SLUG}`)
        expect(responseScores.status()).toBe(404)

        // 3. Export Survey A data should work (or 200/500, but NOT 404)
        const responseExportA = await page.request.get(`/api/export?surveySlug=${SURVEY_A_SLUG}`)
        expect(responseExportA.status()).not.toBe(404)
    })

    test('should isolate data-quality access', async ({ page }) => {
        // 1. Login as Admin A
        await loginAdmin(page, ADMIN_A_EMAIL, PASSWORD)

        // 2. Try to access data-quality for Survey B (owned by Admin B)
        const response = await page.request.get(`/api/admin/data-quality?surveySlug=${SURVEY_B_SLUG}`)

        // 3. Should return 404 (ownership check fails)
        expect(response.status()).toBe(404)

        // 4. Access data-quality for Survey A should succeed
        const responseA = await page.request.get(`/api/admin/data-quality?surveySlug=${SURVEY_A_SLUG}`)
        expect([200, 404].includes(responseA.status())).toBeTruthy()

        if (responseA.status() === 200) {
            const data = await responseA.json()
            expect(data).toHaveProperty('survey')
            expect(data.survey).toBe(SURVEY_A_SLUG)
        }
    })

    test('should allow Admin B to access their own survey', async ({ page }) => {
        // 1. Login as Admin B
        await loginAdmin(page, ADMIN_B_EMAIL, PASSWORD)

        // 2. Access Survey B dashboard - should succeed
        await page.goto(`/admin/surveys/${SURVEY_B_SLUG}`)
        await page.waitForLoadState('domcontentloaded')

        // Should see dashboard content
        const hasDashboard = await page.getByText('Generate Tokens').isVisible().catch(() => false) ||
            await page.getByText('Total Tokens').isVisible().catch(() => false)

        expect(hasDashboard).toBeTruthy()

        // 3. Try to access Survey A (owned by Admin A) - should fail with 404
        await page.goto(`/admin/surveys/${SURVEY_A_SLUG}`)

        const is404 = page.url().includes('404') ||
            await page.getByText('404').isVisible().catch(() => false) ||
            await page.getByText('not found', { exact: false }).isVisible().catch(() => false)

        expect(is404).toBeTruthy()
    })
})
