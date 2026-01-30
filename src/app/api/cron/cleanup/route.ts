import prisma from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { getBearerSecret } from '@/lib/env'

export async function GET(req: NextRequest) {
    // 1. Authenticate (Vercel Cron sends a specific header, or we use our own secret)
    const authHeader = req.headers.get('authorization')
    if (authHeader !== getBearerSecret('CRON_SECRET')) {
        return new NextResponse('Unauthorized', { status: 401 })
    }

    try {
        const now = new Date()

        // 2. Cleanup Expired Sessions
        // Policy: Delete immediately
        const deletedSessions = await prisma.surveySession.deleteMany({
            where: {
                expiresAt: {
                    lt: now
                }
            }
        })

        // 3. Cleanup Abandoned Drafts
        // Policy: Delete DRAFT started > 7 days ago
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

        const deletedDrafts = await prisma.surveyResponse.deleteMany({
            where: {
                status: 'DRAFT',
                startedAt: {
                    lt: sevenDaysAgo
                }
            }
        })

        return NextResponse.json({
            success: true,
            deletedSessions: deletedSessions.count,
            deletedDrafts: deletedDrafts.count
        })
    } catch (error) {
        console.error('Cleanup Cron Failed:', error)
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}
