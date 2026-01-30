import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { generateRawExportCsv, generateScoresExportCsv } from '@/lib/export-service'
import { uploadToStorage } from '@/lib/storage'
import { auditEvent } from '@/lib/logger'
import { getBearerSecret } from '@/lib/env'

export async function GET(req: NextRequest) {
    const authHeader = req.headers.get('authorization')

    // Verify Cron Secret
    if (authHeader !== getBearerSecret('CRON_SECRET')) {
        return new NextResponse('Unauthorized', { status: 401 })
    }

    try {
        // 1. Fetch all surveys
        const surveys = await prisma.survey.findMany({
            select: { slug: true }
        })

        if (surveys.length === 0) {
            return NextResponse.json({ success: true, message: 'No surveys to backup' })
        }

        const date = new Date().toISOString().split('T')[0] // YYYY-MM-DD
        const results = []
        let hasFailure = false

        for (const survey of surveys) {
            const slug = survey.slug

            try {
                // Generate Raw CSV
                const rawCsv = await generateRawExportCsv(slug, true) // Include drafts for backup
                const rawKey = `backups/${date}/${slug}_raw.csv`
                const rawUpload = await uploadToStorage(rawKey, rawCsv, 'text/csv')

                // Generate Scores CSV
                const scoresCsv = await generateScoresExportCsv(slug, true) // Include drafts
                const scoresKey = `backups/${date}/${slug}_scores.csv`
                const scoresUpload = await uploadToStorage(scoresKey, scoresCsv, 'text/csv')

                const surveySuccess = rawUpload.success && scoresUpload.success
                if (!surveySuccess) hasFailure = true

                results.push({
                    slug,
                    raw: rawUpload.success,
                    scores: scoresUpload.success,
                    error: rawUpload.error || scoresUpload.error,
                    success: surveySuccess
                })

            } catch (err) {
                console.error(`[Backup] Error processing ${slug}:`, err)
                hasFailure = true
                results.push({ slug, error: String(err), success: false })
            }
        }

        // Determine overall status and audit
        if (hasFailure) {
            await auditEvent('SYSTEM_BACKUP', 'FAILURE', { date, results })
            return new NextResponse(JSON.stringify({ success: false, results }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        await auditEvent('SYSTEM_BACKUP', 'SUCCESS', { date, results })
        return NextResponse.json({ success: true, results })

    } catch (error) {
        console.error('[Backup] Job Failed:', error)
        await auditEvent('SYSTEM_BACKUP', 'FAILURE', { error: String(error) })
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}
