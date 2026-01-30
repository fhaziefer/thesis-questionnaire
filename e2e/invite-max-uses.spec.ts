import { test, expect } from '@playwright/test'
import { PrismaClient } from '@prisma/client'

/**
 * TICKET-39: Test Invite Respects MaxUses
 * 
 * Ensures invite-based entry respects maxUses quota:
 * - First 2 submissions succeed (maxUses=2)
 * - Third attempt is blocked
 * - usedCount increments correctly
 */

const prisma = new PrismaClient()

test.describe('Invite MaxUses Enforcement', () => {
    test('blocks entry after maxUses exhausted', async ({ page }) => {
        // Reset token to clean state
        await prisma.surveyToken.update({
            where: { token: 'INVITE-MAX2-TOKEN' },
            data: { usedCount: 0 }
        })
        await prisma.surveyResponse.deleteMany({
            where: { tokenId: 'INVITE-MAX2-TOKEN' }
        })

        // === ATTEMPT 1: Should succeed ===
        await page.goto('/i/INVITE-MAX2-CODE')
        await page.waitForURL('**/consent')

        // Accept consent
        await page.getByRole('button', { name: /setuju|agree|accept/i }).click()
        await page.waitForURL('**/1')

        // Fill first section (item 1)
        const radio = page.locator('input[type="radio"]').first()
        await radio.click()
        await page.getByRole('button', { name: /next|lanjut/i }).click()

        // Navigate to review and submit
        await page.goto(page.url().replace(/\/\d+$/, '/review'))
        await page.getByRole('button', { name: /submit|kirim/i }).click()
        await page.waitForURL('**/done')

        // Verify usedCount = 1
        const token1 = await prisma.surveyToken.findUnique({
            where: { token: 'INVITE-MAX2-TOKEN' }
        })
        expect(token1?.usedCount).toBe(1)

        // === ATTEMPT 2: Should succeed ===
        await page.goto('/i/INVITE-MAX2-CODE')
        await page.waitForURL('**/consent')

        await page.getByRole('button', { name: /setuju|agree|accept/i }).click()
        await page.waitForURL('**/1')

        const radio2 = page.locator('input[type="radio"]').first()
        await radio2.click()
        await page.getByRole('button', { name: /next|lanjut/i }).click()

        await page.goto(page.url().replace(/\/\d+/, '/review'))
        await page.getByRole('button', { name: /submit|kirim/i }).click()
        await page.waitForURL('**/done')

        // Verify usedCount = 2
        const token2 = await prisma.surveyToken.findUnique({
            where: { token: 'INVITE-MAX2-TOKEN' }
        })
        expect(token2?.usedCount).toBe(2)

        // === ATTEMPT 3: Should be blocked ===
        await page.goto('/i/INVITE-MAX2-CODE')

        // Should NOT reach consent (blocked by maxUses)
        await page.waitForTimeout(2000)
        expect(page.url()).not.toContain('/consent')

        // Verify usedCount remains 2 (no new entry created)
        const token3 = await prisma.surveyToken.findUnique({
            where: { token: 'INVITE-MAX2-TOKEN' }
        })
        expect(token3?.usedCount).toBe(2)
    })
})
