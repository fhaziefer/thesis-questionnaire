
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function reset() {
    // 1. Clean up old TEST-TOKEN-123
    const oldToken = 'TEST-TOKEN-123'
    const oldTokenRecord = await prisma.surveyToken.findUnique({ where: { token: oldToken } })
    if (oldTokenRecord) {
        console.log(`Found old token ${oldToken}, cleaning up...`)
        // Delete responses first
        const deleted = await prisma.surveyResponse.deleteMany({ where: { tokenId: oldTokenRecord.id } })
        console.log(`Deleted ${deleted.count} responses for old token.`)

        await prisma.surveyToken.delete({ where: { id: oldTokenRecord.id } })
        console.log(`Deleted token record for ${oldToken}.`)
    } else {
        console.log(`Old token ${oldToken} not found, checking for orphaned data or skipping.`)
    }

    // 2. Setup new token '123'
    const newToken = '123'
    console.log(`Setting up token: ${newToken}...`)

    // Check if exists
    let tokenRecord = await prisma.surveyToken.findUnique({ where: { token: newToken } })

    if (tokenRecord) {
        // Reset existing '123'
        console.log(`Token ${newToken} exists. Clearing responses...`)
        const deleted = await prisma.surveyResponse.deleteMany({
            where: { tokenId: tokenRecord.id }
        })
        console.log(`Deleted ${deleted.count} responses for ${newToken}.`)

        await prisma.surveyToken.update({
            where: { id: tokenRecord.id },
            data: { usedCount: 0, maxUses: 100 }
        })
        console.log(`Reset usedCount for ${newToken}.`)
    } else {
        // Create new '123'
        // We need a valid surveyId to attach to. Assuming the first survey found or specific one.
        const survey = await prisma.survey.findFirst()
        if (!survey) {
            console.error("No survey found to attach token to!")
            return
        }

        tokenRecord = await prisma.surveyToken.create({
            data: {
                token: newToken,
                surveyId: survey.id,
                maxUses: 100,
                usedCount: 0,
                expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30) // 30 days
            }
        })
        console.log(`Created new token: ${newToken}`)
    }
}

reset()
    .catch(e => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
