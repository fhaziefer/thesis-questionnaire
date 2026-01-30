
import prisma from '@/lib/prisma'
import { createHash } from 'crypto'

type LogLevel = 'info' | 'warn' | 'error'

interface LogMeta {
    surveySlug?: string
    tokenLabel?: string
    responseId?: string
    ip?: string
    durationSec?: number
    error?: any
    [key: string]: any
}

/**
 * Standard Structured Logger (Console only)
 * Emits JSON for easier parsing by log aggregators (e.g. Vercel Logs, Datadog)
 */
export function logEvent(action: string, level: LogLevel, meta: LogMeta = {}) {
    const timestamp = new Date().toISOString()

    // Clean error object for logging if present
    if (meta.error && meta.error instanceof Error) {
        meta.error = {
            message: meta.error.message,
            stack: meta.error.stack,
            name: meta.error.name
        }
    }

    const payload = {
        ts: timestamp,
        level,
        action,
        ...meta
    }

    // JSON.stringify can fail on circular refs, handle gracefully
    try {
        console[level](JSON.stringify(payload))
    } catch (err) {
        console[level](payload) // Fallback to raw object
    }
}

/**
 * Audit Logger (Database + Console)
 * For high-value events that need permanent storage (e.g. DATA_EXPORT)
 */
export async function auditEvent(
    action: string,
    status: 'SUCCESS' | 'FAILURE',
    meta: LogMeta = {}
) {
    // 1. Log to console for realtime visibility
    logEvent(action, status === 'SUCCESS' ? 'info' : 'error', { ...meta, status })

    // 2. Persist to DB
    // We treat DB writes as "best effort" to not block critical flows excessively, 
    // unless it's a super critical compliance event. 
    // Here we wrap in try/catch to ensure logging failure doesn't crash the app.
    try {
        // 2a. Anonymize IP (Privacy by Design)
        // We never store raw IPs in the database to align with consent and privacy standards.
        let anonymizedIp: string | undefined = undefined
        if (meta.ip && typeof meta.ip === 'string') {
            // Simple SHA-256 hash. 
            // In a real app, maybe use a daily rotating salt or truncate (e.g. 192.168.x.x)
            // Here we hash it to be safe.
            anonymizedIp = `anon:${createHash('sha256').update(meta.ip).digest('hex').substring(0, 16)}`
        }

        await prisma.auditLog.create({
            data: {
                action,
                status,
                ip: anonymizedIp,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                details: meta as any // JSON can handle the meta object
            }
        })
    } catch (_err) {
        console.error('FAILED_TO_WRITE_AUDIT_LOG', _err)
    }
}
