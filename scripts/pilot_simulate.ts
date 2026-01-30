
import { PrismaClient } from '@prisma/client'
import { randomBytes } from 'crypto'

const prisma = new PrismaClient()

// Config
const SURVEY_SLUG = process.argv[2]
const COUNT = parseInt(process.argv[3] || '20', 10)
const LABEL = 'PILOT-SIM'

function generateTokenString(length = 8): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let result = ''
    const bytes = randomBytes(length)
    for (let i = 0; i < length; i++) {
        result += chars[bytes[i] % chars.length]
    }
    return result
}

async function main() {
    if (!SURVEY_SLUG) {
        console.error('Usage: npx tsx scripts/pilot_simulate.ts <survey-slug> [count=20]')
        process.exit(1)
    }

    const survey = await prisma.survey.findUnique({
        where: { slug: SURVEY_SLUG },
        include: { items: true }
    })

    if (!survey) {
        console.error(`Survey "${SURVEY_SLUG}" not found`)
        process.exit(1)
    }

    console.log(`Generating ${COUNT} simulated responses for "${survey.title}"...`)

    const items = survey.items

    for (let i = 0; i < COUNT; i++) {
        // 1. Create Token
        const tokenStr = generateTokenString()
        const token = await prisma.surveyToken.create({
            data: {
                surveyId: survey.id,
                token: tokenStr,
                label: `${LABEL}-${(i + 1).toString().padStart(3, '0')}`,
                maxUses: 1,
            }
        })

        // Determine profile
        const rand = Math.random()
        let type = 'VALID' // Normal distribution-ish
        if (rand > 0.85) type = 'STRAIGHT_LINER' // All same
        else if (rand > 0.75) type = 'INCOMPLETE' // Drop out

        // Create Response
        const response = await prisma.surveyResponse.create({
            data: {
                surveyId: survey.id,
                tokenId: token.id,
                status: 'DRAFT',
                startedAt: new Date(),
            }
        })

        // Generate Answers
        const answerData = []
        let answeredCount = 0
        const straightValue = Math.floor(Math.random() * 5) + 1 // 1-5

        for (const item of items) {
            // If incomplete, stop at random point (e.g. 30% chance to stop after 10 items?? No, simple logic: stop overlap)
            if (type === 'INCOMPLETE' && Math.random() > 0.8 && answeredCount > 5) {
                break
            }

            let value
            if (type === 'STRAIGHT_LINER') {
                value = straightValue
            } else {
                // Skewed random 1-5
                // Bias high (3,4,5) commonly
                const r = Math.random()
                if (r < 0.1) value = 1
                else if (r < 0.2) value = 2
                else if (r < 0.5) value = 3
                else if (r < 0.8) value = 4
                else value = 5
            }

            answerData.push({
                responseId: response.id,
                itemId: item.id,
                value: value
            })
            answeredCount++
        }

        if (answerData.length > 0) {
            await prisma.surveyResponseItem.createMany({
                data: answerData
            })
        }

        // Finalize status
        if (type !== 'INCOMPLETE' && answerData.length === items.length) {
            // Mark submitted
            // Duration: 5 mins + random var
            const duration = 300 + Math.floor(Math.random() * 600)
            await prisma.surveyResponse.update({
                where: { id: response.id },
                data: {
                    status: 'SUBMITTED',
                    submittedAt: new Date(Date.now() + duration * 1000),
                    durationSec: duration
                }
            })
            await prisma.surveyToken.update({
                where: { id: token.id },
                data: { usedCount: 1 }
            })
        }
    }

    console.log(`Done. Created ${COUNT} simulations.`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
