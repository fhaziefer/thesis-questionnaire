import { test, expect } from '@playwright/test'

/**
 * TICKET-40: Test Invite Disable/Expiry Behavior
 * 
 * Ensures disabled and expired invites are blocked:
 * - Disabled invite returns 404/blocks entry
 * - Expired invite returns 404/blocks entry  
 * - Token-expired behind invite returns 404/blocks entry
 * - No session created for blocked attempts
 */

test.describe('Invite Disable/Expiry Enforcement', () => {
    test('disabled invite blocks entry', async ({ page }) => {
        await page.goto('/i/INVITE-DISABLED-CODE')

        // Should not reach consent (blocked)
        await page.waitForTimeout(2000)
        expect(page.url()).not.toContain('/consent')

        // Try to force navigation to section
        await page.goto('/s/e2e-survey-a/1')

        // Should redirect to expired (no valid session)
        await page.waitForURL('**/s/expired')
        expect(page.url()).toContain('/s/expired')
    })

    test('expired invite blocks entry', async ({ page }) => {
        await page.goto('/i/INVITE-EXPIRED-CODE')

        // Should not reach consent
        await page.waitForTimeout(2000)
        expect(page.url()).not.toContain('/consent')

        // Try to force navigation
        await page.goto('/s/e2e-survey-a/1')

        // Should redirect to expired
        await page.waitForURL('**/s/expired')
        expect(page.url()).toContain('/s/expired')
    })

    test('token-expired behind invite blocks entry', async ({ page }) => {
        await page.goto('/i/INVITE-TOKENEXPIRED-CODE')

        // Should not reach consent
        await page.waitForTimeout(2000)
        expect(page.url()).not.toContain('/consent')

        // Try to force navigation
        await page.goto('/s/e2e-survey-a/1')

        // Should redirect to expired
        await page.waitForURL('**/s/expired')
        expect(page.url()).toContain('/s/expired')
    })
})
