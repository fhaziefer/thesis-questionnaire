import { test, expect } from '@playwright/test'
import prisma from '@/lib/prisma'

/**
 * E2E Test: Invite Link Entry (Phase 9)
 * 
 * Verifies that opaque invite codes work as public entry points:
 * - Valid invite resolves to correct survey
 * - Tokens are never exposed in URL or HTML
 * - Disabled/expired invites are properly rejected
 */

test.describe('Invite Link Entry', () => {
    let testInviteCode: string
    let testTokenId: string
    let testSurveySlug: string

    test.beforeAll(async () => {
        // Find an existing token from e2e-survey-a
        const token = await prisma.surveyToken.findFirst({
            where: {
                survey: {
                    slug: 'e2e-survey-a'
                },
                token: 'TOKEN-A-TEST'
            },
            include: {
                survey: true
            }
        })

        if (!token) {
            throw new Error('Test token TOKEN-A-TEST not found. Run seed script.')
        }

        testTokenId = token.id
        testSurveySlug = token.survey.slug

        // Create or update a test invite code
        const invite = await prisma.surveyInvite.upsert({
            where: { code: 'E2E-INVITE-TEST' },
            update: {
                tokenId: testTokenId,
                disabledAt: null,
                expiresAt: null
            },
            create: {
                code: 'E2E-INVITE-TEST',
                label: 'E2E Test Invite',
                tokenId: testTokenId
            }
        })

        testInviteCode = invite.code
    })

    test.afterAll(async () => {
        // Cleanup: Delete test invite
        await prisma.surveyInvite.deleteMany({
            where: {
                code: 'E2E-INVITE-TEST'
            }
        })
    })

    test('should resolve valid invite to survey consent', async ({ page }) => {
        // Access invite link
        await page.goto(`/i/${testInviteCode}`)

        // Should redirect to survey consent page
        await expect(page).toHaveURL(new RegExp(`/s/${testSurveySlug}/consent`), { timeout: 10000 })

        // Verify we can see consent content
        const consentHeading = page.getByRole('heading', { name: /consent|persetujuan/i }).first()
        await expect(consentHeading).toBeVisible()
    })

    test('should have clean URL without code or token', async ({ page }) => {
        // Access invite link
        await page.goto(`/i/${testInviteCode}`)

        // Wait for redirect
        await expect(page).toHaveURL(/\/s\/[^/]+\/consent/, { timeout: 10000 })

        // Get final URL
        const finalUrl = page.url()

        // Assert no code in URL
        expect(finalUrl).not.toContain(testInviteCode)
        expect(finalUrl).not.toContain('code=')

        // Assert no token in URL
        expect(finalUrl).not.toContain('token=')
        expect(finalUrl).not.toContain('TOKEN-A-TEST')

        // Get page HTML
        const htmlContent = await page.content()

        // Assert token never appears in HTML
        expect(htmlContent).not.toContain('TOKEN-A-TEST')
    })

    test('should reject invalid invite code with 404', async ({ page }) => {
        // Try to access non-existent invite
        const response = await page.goto('/i/INVALID-CODE-DOES-NOT-EXIST')

        // Should return 404
        expect(response?.status()).toBe(404)
    })

    test('should reject disabled invite', async ({ page }) => {
        // Create disabled invite
        const disabledInvite = await prisma.surveyInvite.create({
            data: {
                code: 'E2E-DISABLED-INVITE',
                label: 'Disabled Test Invite',
                tokenId: testTokenId,
                disabledAt: new Date()
            }
        })

        try {
            // Access disabled invite
            await page.goto(`/i/${disabledInvite.code}`)

            // Should show error page (not redirect)
            await expect(page.getByRole('heading', { name: /link disabled/i })).toBeVisible({ timeout: 5000 })

            // Should show appropriate message
            await expect(page.getByText(/disabled.*no longer valid/i)).toBeVisible()
        } finally {
            // Cleanup
            await prisma.surveyInvite.delete({
                where: { id: disabledInvite.id }
            })
        }
    })

    test('should reject expired invite', async ({ page }) => {
        // Create expired invite (expired 1 hour ago)
        const expiredInvite = await prisma.surveyInvite.create({
            data: {
                code: 'E2E-EXPIRED-INVITE',
                label: 'Expired Test Invite',
                tokenId: testTokenId,
                expiresAt: new Date(Date.now() - 60 * 60 * 1000)
            }
        })

        try {
            // Access expired invite
            await page.goto(`/i/${expiredInvite.code}`)

            // Should show error page (not redirect)
            await expect(page.getByRole('heading', { name: /link expired/i })).toBeVisible({ timeout: 5000 })

            // Should show appropriate message
            await expect(page.getByText(/expired.*no longer available/i)).toBeVisible()
        } finally {
            // Cleanup
            await prisma.surveyInvite.delete({
                where: { id: expiredInvite.id }
            })
        }
    })

    test('should allow multiple entries from same invite if token allows', async ({ page }) => {
        // Verify the token allows multiple uses
        const token = await prisma.surveyToken.findUnique({
            where: { id: testTokenId }
        })

        if (!token || token.maxUses <= 1) {
            test.skip()
        }

        // First entry
        await page.goto(`/i/${testInviteCode}`)
        await expect(page).toHaveURL(/\/s\/[^/]+\/consent/, { timeout: 10000 })

        // Clear session (simulate different user)
        await page.context().clearCookies()

        // Second entry should still work
        await page.goto(`/i/${testInviteCode}`)
        await expect(page).toHaveURL(/\/s\/[^/]+\/consent/, { timeout: 10000 })
    })

    test('should match survey routing based on invite token', async ({ page }) => {
        // This proves invite correctly resolves to the token's survey
        await page.goto(`/i/${testInviteCode}`)

        // Wait for redirect
        await expect(page).toHaveURL(/\/s\/[^/]+\//, { timeout: 10000 })

        // Verify URL contains the correct survey slug (e2e-survey-a)
        const url = page.url()
        expect(url).toContain(`/s/${testSurveySlug}/`)
    })
})
