
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Config
const SURVEY_SLUG = process.argv[2]
const LABEL_FILTER = process.argv[3] || 'PILOT'

async function main() {
    if (!SURVEY_SLUG) {
        console.error('Usage: npx tsx scripts/pilot_report.ts <survey-slug> [label-filter="PILOT"]')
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

    // 1. Fetch Responses matches label filter
    const tokens = await prisma.surveyToken.findMany({
        where: {
            surveyId: survey.id,
            label: { contains: LABEL_FILTER }
        },
        include: {
            responses: {
                include: {
                    items: true
                }
            }
        }
    })

    const responses = tokens.flatMap(t => t.responses.map(r => ({ ...r, tokenLabel: t.label })))
    const totalResponses = responses.length
    const submittedResponses = responses.filter(r => r.status === 'SUBMITTED')
    const completedCount = submittedResponses.length

    if (totalResponses === 0) {
        console.log(`No responses found with label filter "${LABEL_FILTER}" for survey "${SURVEY_SLUG}"`)
        return
    }

    // 2. Stats Calculation

    // Completion Rate
    const completionRate = (completedCount / totalResponses) * 100

    // Median Duration (Completed only)
    const durations = submittedResponses
        .map(r => r.durationSec || 0)
        .sort((a, b) => a - b)
    const medianDuration = durations.length > 0
        ? (durations.length % 2 !== 0 ? durations[Math.floor(durations.length / 2)] : (durations[durations.length / 2 - 1] + durations[durations.length / 2]) / 2)
        : 0

    // Missing Values Distribution
    const totalItems = survey.items.length
    const missingDist: Record<number, number> = {} // count of missing -> num responses

    responses.forEach(r => {
        const missing = totalItems - r.items.length
        missingDist[missing] = (missingDist[missing] || 0) + 1
    })

    // Straight-Lining Detection
    // Calculate variance of answers for each response
    const straightLiners = responses.filter(r => {
        if (r.items.length < 5) return false // Too short to judge
        const values = r.items.map(i => i.value)
        const mean = values.reduce((a, b) => a + b, 0) / values.length
        const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length
        return variance < 0.1 // Threshold: almost zero variance
    })

    // 3. Generate Markdown Report

    console.log(`# Pilot Report: ${survey.title}\n`)
    console.log(`**Filter**: \`${LABEL_FILTER}\` | **Total Responses**: ${totalResponses} | **Timestamp**: ${new Date().toLocaleString()}\n`)

    console.log(`## Key Metrics\n`)
    console.log(`- **Completion Rate**: ${completionRate.toFixed(1)}% (${completedCount}/${totalResponses})`)
    console.log(`- **Median Duration**: ${Math.round(medianDuration / 60)} min ${medianDuration % 60} sec`)
    console.log(`- **Straight-Lining Suspects**: ${straightLiners.length} (${((straightLiners.length / totalResponses) * 100).toFixed(1)}%)`)

    console.log(`\n## Missing Data Distribution\n`)
    console.log(`| Missing Items | Response Count |`)
    console.log(`|---------------|----------------|`)
    Object.entries(missingDist)
        .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
        .forEach(([missing, count]) => {
            console.log(`| ${missing} | ${count} |`)
        })

    console.log(`\n## Straight-Lining Analysis\n`)
    if (straightLiners.length > 0) {
        console.log(`Potential low-quality responses detected (variance < 0.1):`)
        straightLiners.forEach(r => {
            // Show first few answers
            const snippet = r.items.slice(0, 5).map(i => i.value).join(', ')
            console.log(`- Response ID: \`${r.id.substring(0, 8)}\` (Label: ${r.tokenLabel}) - Answers: [${snippet}...]`)
        })
    } else {
        console.log(`> No obvious straight-lining detected.`)
    }
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
