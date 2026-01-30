
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const args = process.argv.slice(2)
    const slug = args[0]
    const format = args.includes('--csv') ? 'csv' : 'table'

    if (!slug) {
        console.error('Usage: npx tsx scripts/tokens_stats.ts <survey-slug> [--csv]')
        process.exit(1)
    }

    const survey = await prisma.survey.findUnique({
        where: { slug },
        include: {
            tokens: {
                include: {
                    responses: {
                        select: { status: true }
                    }
                }
            }
        }
    })

    if (!survey) {
        console.error(`Survey "${slug}" not found`)
        process.exit(1)
    }

    const stats = survey.tokens.map(t => {
        const submitted = t.responses.filter(r => r.status === 'SUBMITTED').length
        const inProgress = t.responses.filter(r => r.status === 'DRAFT').length

        const isExpired = t.expiresAt && t.expiresAt < new Date()
        // If expired, remaining is effectively 0 unless we want to separate "expired" from "used up".
        // But for ops, "Active Remaining" is key.
        const effectiveRemaining = isExpired ? 0 : Math.max(0, t.maxUses - t.usedCount)

        return {
            label: t.label || '(no label)',
            token: t.token,
            max: t.maxUses,
            used: t.usedCount,
            inProgress,
            submitted,
            remaining: effectiveRemaining,
            isExpired
        }
    })

    if (format === 'csv') {
        console.log('label,token,max_uses,used_count,in_progress,submitted,remaining,is_expired')
        stats.forEach(s => {
            console.log(`${s.label},${s.token},${s.max},${s.used},${s.inProgress},${s.submitted},${s.remaining},${s.isExpired}`)
        })
        return
    }

    // Table mode - Cluster by label prefix
    const clusters: Record<string, { total: number, max: number, used: number, submitted: number, inProgress: number, remaining: number, expired: number }> = {}

    stats.forEach(s => {
        // Simple heuristic: if label contains '-', take part before last dash. Else take whole.
        // E.g. "SchoolA-001" -> "SchoolA"
        // E.g. "VIP" -> "VIP"
        const lastDash = s.label.lastIndexOf('-')
        const group = lastDash > 0 ? s.label.substring(0, lastDash) : s.label

        if (!clusters[group]) {
            clusters[group] = { total: 0, max: 0, used: 0, submitted: 0, inProgress: 0, remaining: 0, expired: 0 }
        }
        clusters[group].total += 1
        clusters[group].max += s.max
        clusters[group].used += s.used
        clusters[group].submitted += s.submitted
        clusters[group].inProgress += s.inProgress
        clusters[group].remaining += s.remaining
        if (s.isExpired) clusters[group].expired += 1
    })

    console.log(`\nSurvey: ${survey.title} (${slug})`)
    console.log(`Total Tokens: ${stats.length}`)
    const totalRemaining = stats.reduce((acc, s) => acc + s.remaining, 0)
    console.log(`Total Capacity Remaining: ${totalRemaining}`)
    console.log(`Total Responses: ${stats.reduce((acc, s) => acc + s.used, 0)} (Submitted: ${stats.reduce((acc, s) => acc + s.submitted, 0)})\n`)

    console.log('Cluster'.padEnd(30) + ' | Tkn | Cap | Used | Sub | Drft | Rem | Exp | % Sub')
    console.log('-'.repeat(30) + '-+-----+-----+------+-----+------+-----+-----+-------')

    Object.entries(clusters).sort(([, a], [, b]) => b.total - a.total).forEach(([name, data]) => {
        const completion = data.used > 0 ? Math.round((data.submitted / data.used) * 100) : 0
        console.log(
            name.padEnd(30) + ' | ' +
            data.total.toString().padEnd(3) + ' | ' +
            data.max.toString().padEnd(3) + ' | ' +
            data.used.toString().padEnd(4) + ' | ' +
            data.submitted.toString().padEnd(3) + ' | ' +
            data.inProgress.toString().padEnd(4) + ' | ' +
            data.remaining.toString().padEnd(3) + ' | ' +
            data.expired.toString().padEnd(3) + ' | ' +
            `${completion}%`
        )
    })
    console.log('')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
