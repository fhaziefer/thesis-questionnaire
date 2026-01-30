import { test, expect } from '@playwright/test'

/**
 * TICKET-38: Test Invite Route Always Resolves to Correct Survey
 * 
 * Ensures /i/[code] routes to the correct survey's consent page and
 * session guards work properly (slug-bound sessions).
 */

test.describe('Invite Routing', () => {
    test('invite A routes to survey A consent', async ({ page }) => {
        // Navigate via invite link
        await page.goto('/i/INV-A-TEST')

        // Should redirect to survey A consent
        await page.waitForURL('**/e2e-survey-a/consent')
        expect(page.url()).toContain('/s/e2e-survey-a/consent')

        // Verify consent page content
        const heading = page.locator('h1, h2').first()
        await expect(heading).toBeVisible()
        expect(await heading.textContent()).toContain('Informed Consent')
    })

    test('invite B routes to survey B consent', async ({ page }) => {
        // Navigate via invite link
        await page.goto('/i/INV-B-TEST')

        // Should redirect to survey B consent
        await page.waitForURL('**/e2e-survey-b/consent')
        expect(page.url()).toContain('/s/e2e-survey-b/consent')

        // Verify consent page content
        const heading = page.locator('h1, h2').first()
        await expect(heading).toBeVisible()
    })

    test('cross-survey session guard blocks access', async ({ page }) => {
        // Enter via invite A
        await page.goto('/i/INV-A-TEST')
        await page.waitForURL('**/e2e-survey-a/consent')

        // Try to access survey B (different slug) with survey A session
        await page.goto('/s/e2e-survey-b/consent')

        // Should redirect to expired page (slug-bound guard)
        await page.waitForURL('**/s/expired')
        expect(page.url()).toContain('/s/expired')
    })
})
