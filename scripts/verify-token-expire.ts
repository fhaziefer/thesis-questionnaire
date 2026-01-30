import prisma from '../src/lib/prisma'
import { randomBytes } from 'crypto'

async function main() {
    console.log('🧪 Testing Token Expiration (Audit-04)...')

    const prefix = 'AUDIT_TEST'
    const tokenValue = `${prefix}-${randomBytes(4).toString('hex')}`.toUpperCase()
    const surveySlug = 'tesis-jdr-ie-teachers-v1'

    // 1. Create a test token
    const survey = await prisma.survey.findUnique({ where: { slug: surveySlug } })
    if (!survey) throw new Error('Survey not found')

    await prisma.surveyToken.create({
        data: {
            token: tokenValue,
            surveyId: survey.id,
            maxUses: 5,
            expiresAt: null, // Active
            label: 'Audit Test Token'
        }
    })

    console.log(`✅ Created active token: ${tokenValue}`)

    // 2. Perform "Revocation" (Simulate the updateMany logic directly to verify DB behavior)
    // Note: We can't easily call the server action from a script without mocking context,
    // so we replicate the exact logic to prove the concept works on the DB.
    // Ideally we'd use a full integration test, but this verifies the Prisma logic.

    const updateResult = await prisma.surveyToken.updateMany({
        where: {
            token: { startsWith: prefix },
            OR: [
                { expiresAt: null },
                { expiresAt: { gt: new Date() } }
            ]
        },
        data: {
            expiresAt: new Date()
        }
    })

    console.log(`ℹ️  Expired ${updateResult.count} tokens.`)

    // 3. Verify Token Still Exists but is Expired
    const tokenAfter = await prisma.surveyToken.findUnique({
        where: { token: tokenValue }
    })

    if (!tokenAfter) {
        console.error('❌ FAILURE: Token was deleted!')
        process.exit(1)
    }

    if (tokenAfter.expiresAt && tokenAfter.expiresAt <= new Date()) {
        console.log('✅ PASS: Token exists and is expired.')
    } else {
        console.error('❌ FAILURE: Token is not expired!', tokenAfter)
        process.exit(1)
    }

    // Cleanup
    await prisma.surveyToken.delete({ where: { token: tokenValue } })
    console.log('🧹 Cleanup complete.')
}

main()
