import { NextRequest, NextResponse } from 'next/server'
import { generateScoresExportCsv } from '@/lib/export-service'
import { RateLimiter } from '@/lib/ratelimit'
import { auditEvent } from '@/lib/logger'
import { requireAdminSessionFromRequest } from '@/lib/admin-route'
import { getBearerSecret } from '@/lib/env'
import { getClientIpFromHeaders } from '@/lib/ip'

export async function GET(req: NextRequest) {
    const authHeader = req.headers.get('authorization')

    // Rate Limit: 5 requests / 60s per IP (protects brute force & legit spam)
    const ip = getClientIpFromHeaders(req.headers)
    const limitResult = await RateLimiter.limit(`export:${ip}`, 5, 60)

    if (!limitResult.success) {
        return new NextResponse('Too Many Requests', { status: 429 })
    }

    if (authHeader !== getBearerSecret('EXPORT_SECRET')) {
        // Fallback: Check for Admin Cookie using shared helper
        const session = await requireAdminSessionFromRequest(req)
        if (!session) {
            return new NextResponse('Unauthorized', { status: 401 })
        }

        // TICKET-20-AUTHZ: Ownership check for admin session
        const { searchParams } = req.nextUrl
        const surveySlug = searchParams.get('surveySlug')
        if (!surveySlug) {
            return new NextResponse('Missing surveySlug parameter', { status: 400 })
        }

        const { requireOwnedSurveyBySlugOrNull } = await import('@/lib/survey-ownership')
        const survey = await requireOwnedSurveyBySlugOrNull(session, surveySlug)
        if (!survey) {
            return new NextResponse('Not Found', { status: 404 })
        }
    }

    try {
        const { searchParams } = req.nextUrl
        const surveySlug = searchParams.get('surveySlug')
        const includeDrafts = searchParams.get('includeDrafts') === 'true'

        if (!surveySlug) {
            return new NextResponse('Missing required query parameter: surveySlug', { status: 400 })
        }

        // Audit successful export (after validation)
        await auditEvent('DATA_EXPORT_SCORES', 'SUCCESS', { ip, surveySlug, type: 'SCORES' })

        // Generate CSV using shared service
        const csvContent = await generateScoresExportCsv(surveySlug, includeDrafts)

        return new NextResponse(csvContent, {
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': `attachment; filename="scores_${surveySlug}_${new Date().toISOString()}.csv"`,
                'Cache-Control': 'no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            }
        })

    } catch (error) {
        console.error('Export scores error:', error)
        if (error instanceof Error && error.message === 'Survey not found') {
            return new NextResponse('Survey not found', { status: 404 })
        }
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}
