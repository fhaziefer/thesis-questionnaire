import { PrismaClient } from '@prisma/client'
import { loadEnvConfig } from '@next/env'
import { INSTRUMENT_CONFIG } from '../src/lib/instrument_config'
import { syncSurveyFromInstrumentConfig } from '../src/lib/survey-sync'

// Explicitly load .env.local / .env
loadEnvConfig(process.cwd())

const prisma = new PrismaClient()

async function globalSetup() {
    console.log('🌍 Global Setup: Seeding Test Data...')

    // ========================================
    // 1. Create Two Test Admin Users
    // ========================================
    const testAdminA = await prisma.user.upsert({
        where: { email: 'test-admin-a@example.com' },
        update: {},
        create: {
            email: 'test-admin-a@example.com',
            passwordHash: '$2a$10$dummyhashfortestingonlyAAAA',  // Dummy hash for testing
            role: 'ADMIN',
        },
    })
    console.log(`✅ Test admin A: ${testAdminA.email}`)

    const testAdminB = await prisma.user.upsert({
        where: { email: 'test-admin-b@example.com' },
        update: {},
        create: {
            email: 'test-admin-b@example.com',
            passwordHash: '$2a$10$dummyhashfortestingonlyBBBB',  // Dummy hash for testing
            role: 'ADMIN',
        },
    })
    console.log(`✅ Test admin B: ${testAdminB.email}`)

    // ========================================
    // 2. Create Two Surveys (One per Admin)
    // ========================================
    const surveyA = await prisma.survey.upsert({
        where: { slug: 'e2e-survey-a' },
        update: { ownerId: testAdminA.id },
        create: {
            slug: 'e2e-survey-a',
            title: 'E2E Survey A (Admin A)',
            version: 1,
            language: 'id',
            ownerId: testAdminA.id,
        }
    })
    console.log(`✅ Survey A: ${surveyA.slug} (owner: ${testAdminA.email})`)

    const surveyB = await prisma.survey.upsert({
        where: { slug: 'e2e-survey-b' },
        update: { ownerId: testAdminB.id },
        create: {
            slug: 'e2e-survey-b',
            title: 'E2E Survey B (Admin B)',
            version: 1,
            language: 'id',
            ownerId: testAdminB.id,
        }
    })
    console.log(`✅ Survey B: ${surveyB.slug} (owner: ${testAdminB.email})`)

    // ========================================
    // 3. Sync Survey Content from Instrument Config
    // ========================================
    await syncSurveyFromInstrumentConfig({
        prisma,
        surveyId: surveyA.id,
        instrumentConfig: INSTRUMENT_CONFIG
    })
    console.log(`✅ Survey A synced: sections and items populated`)

    await syncSurveyFromInstrumentConfig({
        prisma,
        surveyId: surveyB.id,
        instrumentConfig: INSTRUMENT_CONFIG
    })
    console.log(`✅ Survey B synced: sections and items populated`)

    // ========================================
    // 4. Create Standard Test Tokens
    // ========================================
    // Keep existing tokens for backward compatibility
    const LEGACY_SURVEY_SLUG = 'tesis-jdr-ie-teachers-v1'
    const LEGACY_TOKENS = [
        'TEST-CONSENT-FLOW',
        'REVIEW-TEST-TOKEN',
        'TEST-TOKEN-123'
    ]

    const legacySurvey = await prisma.survey.findUnique({
        where: { slug: LEGACY_SURVEY_SLUG }
    })

    if (legacySurvey) {
        for (const token of LEGACY_TOKENS) {
            const t = await prisma.surveyToken.upsert({
                where: { token: token },
                update: {
                    surveyId: legacySurvey.id,
                    maxUses: 100,
                    expiresAt: null,
                    usedCount: 0
                },
                create: {
                    surveyId: legacySurvey.id,
                    token: token,
                    maxUses: 100,
                    label: 'E2E Test Token (Legacy)'
                }
            })

            // Clear responses for determinism
            const deleted = await prisma.surveyResponse.deleteMany({
                where: { tokenId: token, surveyId: legacySurvey.id }
            })

            console.log(`✅ Legacy token ${t.token}: Reset (Deleted ${deleted.count} responses)`)
        }
    }

    // Create tokens for new multi-survey tests
    const tokenA = await prisma.surveyToken.upsert({
        where: { token: 'TOKEN-A-TEST' },
        update: {
            surveyId: surveyA.id,
            maxUses: 100,
            expiresAt: null,
            usedCount: 0
        },
        create: {
            surveyId: surveyA.id,
            token: 'TOKEN-A-TEST',
            maxUses: 100,
            label: 'E2E Token for Survey A'
        }
    })
    const deletedA = await prisma.surveyResponse.deleteMany({
        where: { tokenId: 'TOKEN-A-TEST', surveyId: surveyA.id }
    })
    console.log(`✅ Token A: ${tokenA.token} (Deleted ${deletedA.count} responses)`)

    const tokenB = await prisma.surveyToken.upsert({
        where: { token: 'TOKEN-B-TEST' },
        update: {
            surveyId: surveyB.id,
            maxUses: 100,
            expiresAt: null,
            usedCount: 0
        },
        create: {
            surveyId: surveyB.id,
            token: 'TOKEN-B-TEST',
            maxUses: 100,
            label: 'E2E Token for Survey B'
        }
    })
    const deletedB = await prisma.surveyResponse.deleteMany({
        where: { tokenId: 'TOKEN-B-TEST', surveyId: surveyB.id }
    })
    console.log(`✅ Token B: ${tokenB.token} (Deleted ${deletedB.count} responses)`)

    // ========================================
    // 5. Create Test Invite Links (Phase 12 E2E)
    // ========================================
    // TICKET-38: Invite routing tests
    const inviteA = await prisma.surveyInvite.upsert({
        where: { code: 'INV-A-TEST' },
        update: { tokenId: tokenA.id },
        create: {
            code: 'INV-A-TEST',
            label: 'E2E Invite for Survey A',
            tokenId: tokenA.id,
            disabledAt: null,
            expiresAt: null
        }
    })
    console.log(`✅ Invite A: ${inviteA.code} -> Survey A`)

    const inviteB = await prisma.surveyInvite.upsert({
        where: { code: 'INV-B-TEST' },
        update: { tokenId: tokenB.id },
        create: {
            code: 'INV-B-TEST',
            label: 'E2E Invite for Survey B',
            tokenId: tokenB.id,
            disabledAt: null,
            expiresAt: null
        }
    })
    console.log(`✅ Invite B: ${inviteB.code} -> Survey B`)

    // TICKET-39: MaxUses exhaustion test
    const tokenMax2 = await prisma.surveyToken.upsert({
        where: { token: 'INVITE-MAX2-TOKEN' },
        update: {
            surveyId: surveyA.id,
            maxUses: 2,
            usedCount: 0,
            expiresAt: null
        },
        create: {
            surveyId: surveyA.id,
            token: 'INVITE-MAX2-TOKEN',
            maxUses: 2,
            usedCount: 0,
            label: 'E2E MaxUses=2 Test Token'
        }
    })
    await prisma.surveyResponse.deleteMany({
        where: { tokenId: 'INVITE-MAX2-TOKEN', surveyId: surveyA.id }
    })

    const inviteMax2 = await prisma.surveyInvite.upsert({
        where: { code: 'INVITE-MAX2-CODE' },
        update: { tokenId: tokenMax2.id },
        create: {
            code: 'INVITE-MAX2-CODE',
            label: 'E2E MaxUses Test',
            tokenId: tokenMax2.id,
            disabledAt: null,
            expiresAt: null
        }
    })
    console.log(`✅ Invite MaxUses: ${inviteMax2.code} (maxUses=2)`)

    // TICKET-40: Disabled/Expired invites
    const tokenDisabled = await prisma.surveyToken.upsert({
        where: { token: 'INVITE-DISABLED-TOKEN' },
        update: {
            surveyId: surveyA.id,
            maxUses: 100,
            usedCount: 0,
            expiresAt: null
        },
        create: {
            surveyId: surveyA.id,
            token: 'INVITE-DISABLED-TOKEN',
            maxUses: 100,
            label: 'E2E Disabled Invite Token'
        }
    })

    const inviteDisabled = await prisma.surveyInvite.upsert({
        where: { code: 'INVITE-DISABLED-CODE' },
        update: {
            tokenId: tokenDisabled.id,
            disabledAt: new Date()  // Disabled
        },
        create: {
            code: 'INVITE-DISABLED-CODE',
            label: 'E2E Disabled Test',
            tokenId: tokenDisabled.id,
            disabledAt: new Date(),  // Disabled
            expiresAt: null
        }
    })
    console.log(`✅ Invite Disabled: ${inviteDisabled.code}`)

    const tokenExpiredInvite = await prisma.surveyToken.upsert({
        where: { token: 'INVITE-EXPIRED-TOKEN' },
        update: {
            surveyId: surveyA.id,
            maxUses: 100,
            usedCount: 0,
            expiresAt: null  // Token valid
        },
        create: {
            surveyId: surveyA.id,
            token: 'INVITE-EXPIRED-TOKEN',
            maxUses: 100,
            label: 'E2E Expired Invite Token'
        }
    })

    const past = new Date()
    past.setFullYear(past.getFullYear() - 1)  // 1 year ago

    const inviteExpired = await prisma.surveyInvite.upsert({
        where: { code: 'INVITE-EXPIRED-CODE' },
        update: {
            tokenId: tokenExpiredInvite.id,
            expiresAt: past  // Invite expired
        },
        create: {
            code: 'INVITE-EXPIRED-CODE',
            label: 'E2E Expired Test',
            tokenId: tokenExpiredInvite.id,
            disabledAt: null,
            expiresAt: past  // Invite expired
        }
    })
    console.log(`✅ Invite Expired: ${inviteExpired.code}`)

    const tokenExpired = await prisma.surveyToken.upsert({
        where: { token: 'INVITE-TOKENEXPIRED-TOKEN' },
        update: {
            surveyId: surveyA.id,
            maxUses: 100,
            usedCount: 0,
            expiresAt: past  // Token expired
        },
        create: {
            surveyId: surveyA.id,
            token: 'INVITE-TOKENEXPIRED-TOKEN',
            maxUses: 100,
            expiresAt: past,  // Token expired
            label: 'E2E Token-Expired Test'
        }
    })

    const inviteTokenExpired = await prisma.surveyInvite.upsert({
        where: { code: 'INVITE-TOKENEXPIRED-CODE' },
        update: { tokenId: tokenExpired.id },
        create: {
            code: 'INVITE-TOKENEXPIRED-CODE',
            label: 'E2E Token Expired Test',
            tokenId: tokenExpired.id,
            disabledAt: null,
            expiresAt: null  // Invite valid, but token expired
        }
    })
    console.log(`✅ Invite TokenExpired: ${inviteTokenExpired.code}`)

    console.log('🌍 Global Setup Complete')
}

export default globalSetup
