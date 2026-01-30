
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const slug = "tesis-jdr-ie-teachers-v1" // Matches .env default
    console.log(`Ensuring survey exists: ${slug}`)

    // Create test admin user
    const testAdmin = await prisma.user.upsert({
        where: { email: 'test-admin@example.com' },
        update: {},
        create: {
            email: 'test-admin@example.com',
            passwordHash: '$2a$10$dummyhashfortestingonly',
            role: 'ADMIN',
        },
    })

    // Upsert Survey
    const survey = await prisma.survey.upsert({
        where: { slug },
        update: {},
        create: {
            slug,
            title: "Test Survey",
            version: 1,
            language: "id",
            ownerId: testAdmin.id, // Required after Phase 1 migration
        }
    })

    const tokenValue = "TEST-CONSENT-FLOW"

    // Upsert Token
    const token = await prisma.surveyToken.upsert({
        where: { token: tokenValue },
        update: {
            maxUses: 100, // Ensure it's usable
            usedCount: 0,
            expiresAt: null
        },
        create: {
            surveyId: survey.id,
            token: tokenValue,
            maxUses: 100
        }
    })

    console.log(`Token Ready: ${token.token}`)
}

main()
    .catch(e => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
