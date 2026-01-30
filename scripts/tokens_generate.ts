
import { PrismaClient } from '@prisma/client'
import { randomBytes } from 'crypto'

const prisma = new PrismaClient()

// Config
const URL_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

function generateTokenString(length = 20): string {
    // Base36: 0-9, A-Z (Uppercase for normalization compatibility)
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const maxByte = 256 - (256 % chars.length)
    let result = ''
    while (result.length < length) {
        const bytes = randomBytes(1)
        const byte = bytes[0]
        if (byte < maxByte) {
            result += chars[byte % chars.length]
        }
    }
    return result
}

async function main() {
    const args = process.argv.slice(2)

    if (args.length < 3) {
        console.error('Usage: npx tsx scripts/tokens_generate.ts <survey-slug> <count> <label-prefix> [max-uses=1] [days-valid=30]')
        process.exit(1)
    }

    const [slug, countStr, labelPrefix, maxUsesStr, daysValidStr] = args
    const count = parseInt(countStr, 10)
    const maxUses = maxUsesStr ? parseInt(maxUsesStr, 10) : 1
    const daysValid = daysValidStr ? parseInt(daysValidStr, 10) : 30

    if (isNaN(count) || count <= 0) {
        console.error('Invalid count')
        process.exit(1)
    }

    const survey = await prisma.survey.findUnique({
        where: { slug }
    })

    if (!survey) {
        console.error(`Survey with slug "${slug}" not found`)
        process.exit(1)
    }

    console.error(`Generating ${count} tokens for survey: ${survey.title} (${slug})...`)
    console.error(`Label: ${labelPrefix} | Max Uses: ${maxUses} | Valid: ${daysValid} days`)

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + daysValid)

    // URL points to Home (/) — users must manually input token.
    // /s/[slug] is deprecated as an entry point (redirects to Home).
    // CSV Header
    console.log('token,url,label,max_uses,expires_at')

    const generatedTokens = []

    for (let i = 0; i < count; i++) {
        // Retry loop for collision
        let tokenStr = ''
        let retries = 0
        while (retries < 5) {
            tokenStr = generateTokenString() // Default 20
            // Check existence
            const existing = await prisma.surveyToken.findUnique({ where: { token: tokenStr } })
            if (!existing) break
            retries++
        }

        if (retries >= 5) {
            console.error(`Failed to generate unique token after 5 attempts. Skipping #${i}`)
            continue
        }

        // Use a padded number for the label if count > 1, else just the prefix
        const uniqueLabel = count > 1
            ? `${labelPrefix}-${(i + 1).toString().padStart(3, '0')}`
            : labelPrefix

        const tokenRecord = await prisma.surveyToken.create({
            data: {
                surveyId: survey.id,
                token: tokenStr,
                label: uniqueLabel,
                maxUses: maxUses,
                expiresAt: expiresAt
            }
        })

        const url = `${URL_BASE}/` // Canonical entry: users manually input token
        console.log(`${tokenStr},${url},${uniqueLabel},${maxUses},${expiresAt.toISOString()}`)

        generatedTokens.push(tokenRecord)
    }

    console.error(`\nDone. Generated ${generatedTokens.length} tokens.`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
