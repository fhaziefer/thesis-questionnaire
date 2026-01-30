
import { PrismaClient } from '@prisma/client'
import fs from 'fs'

const prisma = new PrismaClient()

async function main() {
    const args = process.argv.slice(2)

    const isLabelMode = args[0] === '--label'

    if (args.length < 1) {
        console.error('Usage: npx tsx scripts/tokens_revoke.ts [--label] <token-or-file-path-or-label-prefix> [more-tokens...]')
        process.exit(1)
    }

    if (isLabelMode) {
        if (args.length < 2) {
            console.error('Usage: npx tsx scripts/tokens_revoke.ts --label <label-prefix>')
            process.exit(1)
        }
        const labelPrefix = args[1]
        console.error(`Revoking all tokens with label starting with: "${labelPrefix}"...`)

        const result = await prisma.surveyToken.updateMany({
            where: {
                label: {
                    startsWith: labelPrefix
                }
            },
            data: {
                expiresAt: new Date()
            }
        })
        console.log(`Successfully revoked ${result.count} tokens.`)
        return
    }

    const tokensToRevoke: string[] = []

    for (const arg of args) {
        if (fs.existsSync(arg)) {
            // It's a file
            const content = fs.readFileSync(arg, 'utf-8')
            const lines = content.split(/\r?\n/)
            // Assume CSV or one per line. If CSV, first column is token.
            for (const line of lines) {
                if (!line.trim()) continue
                const parts = line.split(',')
                const token = parts[0].trim()
                // Skip header if it looks like one
                if (token.toLowerCase() === 'token') continue
                if (token) tokensToRevoke.push(token)
            }
        } else {
            // It's a token directly
            tokensToRevoke.push(arg)
        }
    }

    if (tokensToRevoke.length === 0) {
        console.error('No tokens found to revoke.')
        process.exit(1)
    }

    console.error(`Revoking ${tokensToRevoke.length} tokens...`)

    const result = await prisma.surveyToken.updateMany({
        where: {
            token: {
                in: tokensToRevoke
            }
        },
        data: {
            expiresAt: new Date() // Expire immediately
        }
    })

    console.log(`Successfully revoked ${result.count} tokens.`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
