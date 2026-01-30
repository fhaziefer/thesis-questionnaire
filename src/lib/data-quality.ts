import { SurveyResponse, SurveyResponseItem, SurveyItem } from '@prisma/client'

// Configuration for thresholds
const STRAIGHT_LINING_VARIANCE_THRESHOLD = 0.1
const MIN_DURATION_SECONDS = 120 // 2 minutes

type QualityAnalysisResult = {
    missingness: { [key: string]: number } // percentage missing per construct/subscale
    durationSec: number
    isSpeeding: boolean
    straightLiningScore: number // variance
    isStraightLining: boolean
    flagged: boolean
}

// Helper: Calculate Variance of an array of numbers
function calculateVariance(values: number[]): number {
    if (values.length === 0) return 0
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const squareDiffs = values.map(v => Math.pow(v - mean, 2))
    const variance = squareDiffs.reduce((a, b) => a + b, 0) / values.length // Population variance is fine here
    return variance
}

export function analyzeResponse(
    response: SurveyResponse & { items: SurveyResponseItem[] },
    allItems: SurveyItem[]
): QualityAnalysisResult {
    // 1. Map Answers
    const answerMap = new Map<string, number>()
    response.items.forEach(a => answerMap.set(a.itemId, a.value))

    // 2. Identify Groups (Constructs/Subscales)
    const groups: { [key: string]: { total: number, missing: number } } = {}

    // Also track all Likert-scale answers for straight-lining check
    const allScaleValues: number[] = []

    allItems.forEach(item => {
        const val = answerMap.get(item.id)
        const isMissing = val === undefined || val === null

        // Track groups
        const keys = []
        if (item.constructId) keys.push(item.constructId)
        if (item.subscaleId) keys.push(item.subscaleId)

        keys.forEach(key => {
            if (!groups[key]) groups[key] = { total: 0, missing: 0 }
            groups[key].total++
            if (isMissing) groups[key].missing++
        })

        // Track values for straight-lining (only if answered)
        if (!isMissing) {
            allScaleValues.push(val!)
        }
    })

    // 3. Compute Missingness
    const missingness: { [key: string]: number } = {}
    Object.keys(groups).forEach(key => {
        const g = groups[key]
        missingness[key] = g.total > 0 ? (g.missing / g.total) * 100 : 0
    })

    // 4. Compute Duration / Speeding
    const durationSec = response.durationSec || 0
    const isSpeeding = !!(response.submittedAt && durationSec < MIN_DURATION_SECONDS)

    // 5. Compute Straight-Lining (Variance)
    // Only meaningful if we have enough data (e.g. > 5 items)
    let straightLiningScore = 1.0 // Default high variance
    let isStraightLining = false

    if (allScaleValues.length > 5) {
        straightLiningScore = calculateVariance(allScaleValues)
        isStraightLining = straightLiningScore < STRAIGHT_LINING_VARIANCE_THRESHOLD
    }

    const flagged = isSpeeding || isStraightLining

    return {
        missingness,
        durationSec,
        isSpeeding,
        straightLiningScore,
        isStraightLining,
        flagged
    }
}
