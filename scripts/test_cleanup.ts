
import { PrismaClient } from '@prisma/client'
import { GET } from '../src/app/api/cron/cleanup/route'
import { NextRequest } from 'next/server'

const prisma = new PrismaClient()

async function main() {
    console.log('--- DB Cleanup Test ---')

    // 0. Setup: Ensure we have a survey and token to attach to
    const survey = await prisma.survey.findFirst()
    if (!survey) {
        console.error('No survey found to attach test data to. Run seed first.')
        process.exit(1)
    }
    let token = await prisma.surveyToken.findFirst({ where: { surveyId: survey.id } })
    if (!token) {
        token = await prisma.surveyToken.create({
            data: {
                surveyId: survey.id,
                token: 'CLEANUP-TEST-TOKEN',
                label: 'Cleanup Test'
            }
        })
    }

    console.log('Seeding Stale Data...')

    // 1. Seed Expired Session
    const expiredSession = await prisma.surveySession.create({
        data: {
            tokenId: token.id,
            expiresAt: new Date(Date.now() - 100000) // 100s ago
        }
    })

    // 2. Seed Active Session
    const activeSession = await prisma.surveySession.create({
        data: {
            tokenId: token.id,
            expiresAt: new Date(Date.now() + 100000) // future
        }
    })

    // 3. Seed Stale Draft (> 8 days ago)
    const staleDraft = await prisma.surveyResponse.create({
        data: {
            tokenId: token.id,
            surveyId: survey.id,
            status: 'DRAFT',
            startedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
        }
    })

    // 4. Seed Fresh Draft
    const freshDraft = await prisma.surveyResponse.create({
        data: {
            tokenId: token.id,
            surveyId: survey.id,
            status: 'DRAFT',
            startedAt: new Date()
        }
    })

    console.log(`Created: 
    - Session ${expiredSession.id} (Expired)
    - Session ${activeSession.id} (Active)
    - Draft ${staleDraft.id} (Stale)
    - Draft ${freshDraft.id} (Fresh)`)


    // 5. Run Cleanup
    console.log('Running Cleanup Job...')
    process.env.CRON_SECRET = 'test-secret'

    // Construct Mock Request
    // Note: NextRequest constructor might not work perfectly in script context without polyfills, 
    // but we imported from 'next/server'. Let's see if it runs.
    const req = new NextRequest('http://localhost:3000/api/cron/cleanup', {
        headers: {
            'authorization': 'Bearer test-secret'
        }
    })

    const response = await GET(req)
    const result = await response.json()
    console.log('Result:', result)

    // 6. Verify
    const checkExpiredSession = await prisma.surveySession.findUnique({ where: { id: expiredSession.id } })
    const checkActiveSession = await prisma.surveySession.findUnique({ where: { id: activeSession.id } })
    const checkStaleDraft = await prisma.surveyResponse.findUnique({ where: { id: staleDraft.id } })
    const checkFreshDraft = await prisma.surveyResponse.findUnique({ where: { id: freshDraft.id } })

    if (!checkExpiredSession && checkActiveSession && !checkStaleDraft && checkFreshDraft) {
        console.log('SUCCESS: Expired items removed, active items kept.')
    } else {
        console.error('FAILURE: Inconsistent state.')
        console.log('Expired Session Exists?', !!checkExpiredSession)
        console.log('Stale Draft Exists?', !!checkStaleDraft)
    }
}

main()
    .catch(console.error)
    .finally(async () => await prisma.$disconnect())
