
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const args = process.argv.slice(2)

    if (args.length < 2) {
        console.error('Usage: npx tsx scripts/seed_response.ts <response-id> <"all" | "missing_one">')
        process.exit(1)
    }


    const [idOrToken, mode] = args

    let responseId = idOrToken

    // If starts with t:, treat as token lookup
    if (idOrToken.startsWith('token:')) {
        const tokenStr = idOrToken.replace('token:', '')
        const tokenRecord = await prisma.surveyToken.findUnique({
            where: { token: tokenStr },
            include: { responses: true }
        })
        if (!tokenRecord || tokenRecord.responses.length === 0) {
            console.error('Token or response not found')
            process.exit(1)
        }
        // Use the most recent response
        responseId = tokenRecord.responses[tokenRecord.responses.length - 1].id
    }

    if (mode !== 'all' && mode !== 'missing_one') {
        console.error('Invalid mode. Use "all" or "missing_one"')
        process.exit(1)
    }

    const response = await prisma.surveyResponse.findUnique({
        where: { id: responseId }
    })

    if (!response) {
        console.error(`Response with ID "${responseId}" not found`)
        process.exit(1)
    }

    console.error(`Seeding answers for response ${responseId} (Survey: ${response.surveyId})...`)

    // Fetch all items for the survey
    const items = await prisma.surveyItem.findMany({
        where: { surveyId: response.surveyId },
        orderBy: { globalOrder: 'asc' }
    })

    if (items.length === 0) {
        console.error('No items found for this survey.')
        process.exit(1)
    }

    // Determine items to answer
    let itemsToAnswer = items
    if (mode === 'missing_one') {
        // Skip the very last item
        itemsToAnswer = items.slice(0, -1)
        console.error(`Skipping item ${items[items.length - 1].itemCode} for "missing_one" mode.`)
    }

    // Prepare batch data or loop upserts (Prisma createMany is simpler if we assume fresh, but upsert is safer)
    // createMany is much faster. Since we are likely seeding a fresh response in tests, createMany is fine.
    // However, if we re-run, createMany might fail. Let's strict delete existing for these items then create.

    // 1. Delete existing answers for these items (idempotency)
    const itemIds = itemsToAnswer.map(i => i.id)
    await prisma.surveyResponseItem.deleteMany({
        where: {
            responseId,
            itemId: { in: itemIds }
        }
    })

    // 2. Create answers
    const data = itemsToAnswer.map(item => ({
        responseId,
        itemId: item.id,
        value: 5, // Just give everyone a 5 (Strongly Agree)
        answeredAt: new Date()
    }))

    await prisma.surveyResponseItem.createMany({
        data
    })

    console.log(`Successfully seeded ${data.length} answers.`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
