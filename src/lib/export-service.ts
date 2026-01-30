import prisma from '@/lib/prisma'
import { escapeCsv } from '@/lib/csv'

export async function generateRawExportCsv(surveySlug: string, includeDrafts: boolean = false) {
    // 1. Validate Scoping
    const survey = await prisma.survey.findUnique({
        where: { slug: surveySlug }
    })

    if (!survey) {
        throw new Error('Survey not found')
    }

    // 2. Fetch survey items for headers (scoped to survey)
    const items = await prisma.surveyItem.findMany({
        where: { surveyId: survey.id },
        orderBy: { globalOrder: 'asc' }
    })

    const itemCodes = items.map(i => i.itemCode)

    // 3. Fetch responses (scoped + filtered)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {
        surveyId: survey.id
    }

    if (!includeDrafts) {
        whereClause.status = 'SUBMITTED'
    }

    const responses = await prisma.surveyResponse.findMany({
        where: whereClause,
        include: {
            items: true,
            token: true
        },
        orderBy: { startedAt: 'desc' }
    })

    // 4. Generate CSV
    const headers = [
        'responseId',
        'status',
        'tokenLabel',
        'startedAt',
        'submittedAt',
        'durationSec',
        'lastSectionOrder',
        'surveyVersion',
        'configHash',
        'flagsJson',
        'metaJson',
        ...itemCodes
    ]

    const csvRows = [headers.map(h => escapeCsv(h)).join(',')]

    for (const r of responses) {
        // Map answers for O(1) lookup
        const answerMap = new Map<string, number>()
        r.items.forEach(a => {
            answerMap.set(a.itemId, a.value)
        })

        const row = [
            r.id,
            r.status,
            r.token?.label || r.tokenId || '',
            r.startedAt.toISOString(),
            r.submittedAt?.toISOString() || '',
            r.durationSec?.toString() || '',
            r.lastSectionOrder?.toString() || '',
            r.surveyVersion?.toString() || '',
            r.configHash || '',
            JSON.stringify(r.flagsJson || {}),
            JSON.stringify(r.metaJson || {}),
            ...items.map(i => {
                const val = answerMap.get(i.id)
                return val !== undefined ? val.toString() : ''
            })
        ]

        csvRows.push(row.map(cell => escapeCsv(cell)).join(','))
    }

    return csvRows.join('\n')
}

export async function generateScoresExportCsv(surveySlug: string, includeDrafts: boolean = false) {
    const survey = await prisma.survey.findUnique({
        where: { slug: surveySlug }
    })

    if (!survey) {
        throw new Error('Survey not found')
    }

    // 1. Fetch items with metadata (construct, subscale, reverseKey)
    const items = await prisma.surveyItem.findMany({
        where: { surveyId: survey.id },
        select: {
            id: true,
            itemCode: true,
            constructId: true,
            subscaleId: true,
            reverseKey: true,
            scaleId: true // might be useful for debug, but not strictly needed for logic if we assume 1-5
        },
        orderBy: { globalOrder: 'asc' }
    })

    // Identify unique constructs and subscales for headers
    const constructs = Array.from(new Set(items.map(i => i.constructId).filter(Boolean))) as string[]
    const subscales = Array.from(new Set(items.map(i => i.subscaleId).filter(Boolean))) as string[]

    // 2. Fetch responses
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {
        surveyId: survey.id
    }
    if (!includeDrafts) {
        whereClause.status = 'SUBMITTED'
    }

    const responses = await prisma.surveyResponse.findMany({
        where: whereClause,
        include: {
            items: true,
            token: true
        },
        orderBy: { startedAt: 'desc' }
    })

    // 3. Prepare CSV Headers
    const headers = [
        'responseId',
        'tokenLabel',
        'status',
        'surveyVersion',
        'configHash',
        'startedAt',
        ...constructs.flatMap(c => [`${c}_mean`, `${c}_missing`]),
        ...subscales.flatMap(s => [`${s}_mean`, `${s}_missing`]),
        'TWB_total', // TWB explicit total
        'TWB_total_missing'
    ]

    const csvRows = [headers.map(h => escapeCsv(h)).join(',')]

    // 4. Processing
    for (const r of responses) {
        // Map answers: itemId -> value
        const answerMap = new Map<string, number>()
        r.items.forEach(a => answerMap.set(a.itemId, a.value))

        // Temporary storage for aggregation
        // key: constructId or subscaleId -> { sum: number, count: number, missing: number }
        const aggregations = new Map<string, { sum: number, count: number, missing: number }>()

        // Initialize aggregations for all known keys
        const initKey = (key: string) => {
            if (!aggregations.has(key)) aggregations.set(key, { sum: 0, count: 0, missing: 0 })
        }
        constructs.forEach(initKey)
        subscales.forEach(initKey)

        // Iterate all items in the survey to accumulate scores
        for (const item of items) {
            const rawValue = answerMap.get(item.id)
            const cId = item.constructId
            const sId = item.subscaleId

            if (rawValue !== undefined) {
                // Logic: Reverse if needed. Value is 1-5.
                // 1->5, 2->4, 3->3, 4->2, 5->1 => 6 - val
                const adjustedValue = item.reverseKey ? (6 - rawValue) : rawValue

                if (cId) {
                    const agg = aggregations.get(cId)!
                    agg.sum += adjustedValue
                    agg.count += 1
                }
                if (sId) {
                    const agg = aggregations.get(sId)!
                    agg.sum += adjustedValue
                    agg.count += 1
                }
            } else {
                // Missing
                if (cId) aggregations.get(cId)!.missing += 1
                if (sId) aggregations.get(sId)!.missing += 1
            }
        }

        // Build Row
        const row: string[] = [
            r.id,
            r.token?.label || r.tokenId || '',
            r.status,
            r.surveyVersion?.toString() || '',
            r.configHash || '',
            r.startedAt.toISOString()
        ]

        // Append Constructs
        constructs.forEach(c => {
            const agg = aggregations.get(c)!
            // Mean = sum / count (if count > 0)
            const mean = agg.count > 0 ? (agg.sum / agg.count).toFixed(4) : ''
            row.push(mean, agg.missing.toString())
        })

        // Append Subscales
        subscales.forEach(s => {
            const agg = aggregations.get(s)!
            // Mean = sum / count (if count > 0)
            const mean = agg.count > 0 ? (agg.sum / agg.count).toFixed(4) : ''
            row.push(mean, agg.missing.toString())
        })

        // Append TWB Total
        // TWB is also in constructs list (computed as mean above), but user specifically asked for TWB Total.
        // We'll add it explicitly at the end.
        const twbAgg = aggregations.get('TWB')
        if (twbAgg) {
            const total = twbAgg.count > 0 ? twbAgg.sum.toString() : ''
            row.push(total, twbAgg.missing.toString())
        } else {
            row.push('', '')
        }

        csvRows.push(row.map(cell => escapeCsv(cell)).join(','))
    }

    return csvRows.join('\n')
}
