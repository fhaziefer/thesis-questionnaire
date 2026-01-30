import { test, expect } from '@playwright/test'
import { startSurvey } from './utils'

/**
 * E2E Test: Token Routing (Ticket 25)
 * 
 * Verifies that tokens always route to the correct survey
 * regardless of any default/home assumptions.
 */

test.describe('Token Routing', () => {

    test('should route token-a to survey-a', async ({ page }) => {
        // Submit TOKEN-A-TEST at home
        await startSurvey(page, 'TOKEN-A-TEST', 'e2e-survey-a')

        // Verify URL contains /s/e2e-survey-a/
        await expect(page).toHaveURL(/\/s\/e2e-survey-a\/(consent|[0-9]+|review)/)
    })

    test('should route token-b to survey-b', async ({ page }) => {
        // Submit TOKEN-B-TEST at home
        await startSurvey(page, 'TOKEN-B-TEST', 'e2e-survey-b')

        // Verify URL contains /s/e2e-survey-b/
        await expect(page).toHaveURL(/\/s\/e2e-survey-b\/(consent|[0-9]+|review)/)
    })

    test('should not mix up survey routing', async ({ page }) => {
        // Test 1: Token A should never route to Survey B
        await startSurvey(page, 'TOKEN-A-TEST')

        // Assert we're NOT on survey-b
        const urlA = page.url()
        expect(urlA).not.toContain('/s/e2e-survey-b/')
        expect(urlA).toContain('/s/e2e-survey-a/')

        // Test 2: Token B should never route to Survey A
        await page.goto('/')  // Reset to home
        await startSurvey(page, 'TOKEN-B-TEST')

        const urlB = page.url()
        expect(urlB).not.toContain('/s/e2e-survey-a/')
        expect(urlB).toContain('/s/e2e-survey-b/')
    })

    test('should resolve survey from token database record', async ({ page }) => {
        // This test proves that the survey slug is NOT hardcoded in the client
        // but is dynamically resolved from the token's surveyId

        await page.goto('/')

        // Fill token without any client-side knowledge of which survey it belongs to
        const input = page.getByTestId('token-input')
            .or(page.getByPlaceholder(/masukkan.*token/i))
        await input.fill('TOKEN-A-TEST')

        const startButton = page.getByTestId('start-survey-button')
            .or(page.getByRole('button', { name: /mulai|start/i }))
        await startButton.click()

        // Wait for redirect
        await expect(page).toHaveURL(/\/s\/[^/]+\//, { timeout: 10000 })

        // Verify the slug in URL matches the token's survey (e2e-survey-a)
        const url = page.url()
        expect(url).toContain('/s/e2e-survey-a/')
    })
})
