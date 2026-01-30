import prisma from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { generateRawExportCsv } from '@/lib/export-service'
import { RateLimiter } from '@/lib/ratelimit'
import { auditEvent } from '@/lib/logger'
import { verifyAdminSession, ADMIN_COOKIE_NAME } from '@/lib/admin-session'
import { getBearerSecret } from '@/lib/env'
import { getClientIpFromHeaders } from '@/lib/ip'

export async function GET(req: NextRequest) {
    const authHeader = req.headers.get('authorization')

    // Rate Limit: 5 requests / 60s per IP
    const ip = getClientIpFromHeaders(req.headers)
    const limitResult = await RateLimiter.limit(`export:${ip}`, 5, 60)

    if (!limitResult.success) {
        return new NextResponse('Too Many Requests', { status: 429 })
    }

    if (authHeader !== getBearerSecret('EXPORT_SECRET')) {
        // Fallback: Check for Admin Cookie
        const adminToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value
        const session = await verifyAdminSession(adminToken)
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

        // 1. Validate Scoping
        if (!surveySlug) {
            return new NextResponse('Missing required query parameter: surveySlug', { status: 400 })
        }

        // 2. Audit successful export (after validation)
        await auditEvent('DATA_EXPORT', 'SUCCESS', { ip, surveySlug, type: 'RAW' })

        // 3. Generate CSV using shared service
        const csvContent = await generateRawExportCsv(surveySlug, includeDrafts)

        return new NextResponse(csvContent, {
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': `attachment; filename="export_${surveySlug}_${new Date().toISOString()}.csv"`,
                'Cache-Control': 'no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            }
        })

    } catch (error) {
        console.error('Export error:', error)
        if (error instanceof Error && error.message === 'Survey not found') {
            return new NextResponse('Survey not found', { status: 404 })
        }
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}


