
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const slug = "tesis-jdr-ie-teachers-v1"
    const tokenValue = "REVIEW-TEST-TOKEN"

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

    // Ensure Survey with Content
    const survey = await prisma.survey.upsert({
        where: { slug },
        update: {},
        create: {
            slug,
            title: "Test Survey",
            version: 1,
            language: "id",
            ownerId: testAdmin.id, // Required after Phase 1 migration
            sections: {
                create: {
                    sectionId: "S1",
                    title: "Section 1",
                    order: 1,
                    items: {
                        create: {
                            itemCode: "Q1",
                            prompt: "Test Question 1",
                            globalOrder: 1
                        }
                    }
                }
            }
        }
    })

    // Check if sections exist (if updated/found)
    const count = await prisma.surveySection.count({ where: { surveyId: survey.id } })
    if (count === 0) {
        await prisma.surveySection.create({
            data: {
                surveyId: survey.id,
                sectionId: "S1",
                title: "Section 1",
                order: 1,
                items: {
                    create: {
                        itemCode: "Q1",
                        prompt: "Test Question 1",
                        globalOrder: 1
                    }
                }
            }
        })
    }

    // Upsert Token
    await prisma.surveyToken.upsert({
        where: { token: tokenValue },
        update: {
            maxUses: 100,
            usedCount: 0,
            expiresAt: null
        },
        create: {
            surveyId: survey.id,
            token: tokenValue,
            maxUses: 100
        }
    })

    // Delete any existing response for this token to ensure clean start
    await prisma.surveyResponse.deleteMany({
        where: {
            token: { token: tokenValue }
        }
    })

    console.log(`Token Ready: ${tokenValue}`)
}

main()
    .catch(e => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
