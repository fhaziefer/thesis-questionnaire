import prisma from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSessionFromRequest } from '@/lib/admin-route'
import { analyzeResponse } from '@/lib/data-quality'
import { RateLimiter } from '@/lib/ratelimit'
import { getClientIpFromHeaders } from '@/lib/ip'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
    // 1. Auth Check (Admin Only) - using shared helper
    const session = await requireAdminSessionFromRequest(req)

    if (!session) {
        return new NextResponse('Unauthorized', { status: 401 })
    }

    // session.userId is now available for future ownership enforcement

    // 2. Rate Limit (light protection)
    const ip = getClientIpFromHeaders(req.headers)
    const limitResult = await RateLimiter.limit(`dq:${ip}`, 10, 60)
    if (!limitResult.success) {
        return new NextResponse('Too Many Requests', { status: 429 })
    }

    try {
        const { searchParams } = req.nextUrl
        const surveySlug = searchParams.get('surveySlug')

        if (!surveySlug) {
            return new NextResponse('Missing surveySlug', { status: 400 })
        }

        // 3. Ownership Check - TICKET-20-AUTHZ
        const { requireOwnedSurveyBySlugOrNull } = await import('@/lib/survey-ownership')
        const survey = await requireOwnedSurveyBySlugOrNull(session, surveySlug)

        if (!survey) {
            return new NextResponse('Not Found', { status: 404 })
        }

        // 4. Fetch Data (using verified survey)
        // We need all items to know constructs
        const surveyWithItems = await prisma.survey.findUnique({
            where: { id: survey.id },
            include: {
                items: true
            }
        })

        if (!surveyWithItems) {
            return new NextResponse('Survey not found', { status: 404 })
        }

        // Fetch SUBMITTED responses only
        const responses = await prisma.surveyResponse.findMany({
            where: {
                surveyId: survey.id,
                status: 'SUBMITTED'
            },
            include: {
                items: true,
                token: true
            },
            orderBy: { submittedAt: 'desc' }
        })

        // 4. Analyze
        const report = responses.map(r => {
            const quality = analyzeResponse(r, surveyWithItems.items)
            return {
                responseId: r.id,
                tokenLabel: r.token?.label || r.tokenId,
                submittedAt: r.submittedAt,
                durationSec: quality.durationSec,
                missingness: quality.missingness,
                isSpeeding: quality.isSpeeding,
                isStraightLining: quality.isStraightLining,
                straightLiningScore: quality.straightLiningScore.toFixed(4),
                flagged: quality.flagged
            }
        })

        return NextResponse.json({
            survey: survey.slug,
            totalAnalyzed: responses.length,
            flaggedCount: report.filter(r => r.flagged).length,
            responses: report
        })

    } catch (error) {
        console.error('Data Quality Error:', error)
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}
