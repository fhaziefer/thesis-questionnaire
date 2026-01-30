'use server'

import prisma from '@/lib/prisma'
import { cookies, headers } from 'next/headers'
import { RateLimiter } from '@/lib/ratelimit'
import { logEvent } from '@/lib/logger'
import { CURRENT_INSTRUMENT_HASH, INSTRUMENT_CONFIG } from '@/lib/instrument_config'

/**
 * Validates token and sets a secure cookie for the session.
 * Used by the secure entry flow to "login" to the survey.
 */
import { getClientIp } from '@/lib/ip'

/**
 * Validates token and sets a secure cookie for the session.
 * Token-only entry: The survey is auto-resolved from the token's DB record.
 * This enables multi-survey support without hardcoding a single survey slug.
 */
export async function joinSurvey(token: string) {
    // Abuse Control: Rate Limit by IP
    const ip = await getClientIp()

    // Policy: 10 requests per 60 seconds (Relaxed in dev)
    const limit = process.env.NODE_ENV === 'development' ? 1000 : 10
    const limitResult = await RateLimiter.limit(ip, limit, 60)

    if (!limitResult.success) {
        return { error: 'Too many attempts. Please wait a minute.' }
    }

    // Validate token (no slug comparison - token is the sole authority)
    const result = await validateToken(token)
    if (result.error || !result.token) {
        return { error: result.error || 'Invalid token' }
    }

    // Resolve survey slug from token record
    const resolvedSlug = result.token.survey.slug

    // Create session (1 hour TTL)
    const session = await prisma.surveySession.create({
        data: {
            tokenId: result.token.id,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour
        }
    })

    // Set cookie
    const cookieStore = await cookies()
    cookieStore.set('survey_session', session.id, {
        httpOnly: true,
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 // 1 hour
    })

    // Cleanup old secure cookie if it exists
    cookieStore.delete('survey_token')

    // Redirect to the resolved survey's consent page
    const { redirect } = await import('next/navigation')
    redirect(`/s/${resolvedSlug}/consent`)
}

/**
 * Validates a survey token.
 * Returns the token record with survey details if valid.
 * Token-only mode: No longer validates against a specific survey slug.
 */
export async function validateToken(token: string) {
    if (!token) return { error: 'Token is missing' }

    const tokenRecord = await prisma.surveyToken.findUnique({
        where: { token },
        include: {
            survey: true,
            responses: true
        }
    })

    if (!tokenRecord) {
        return { error: 'Invalid token' }
    }

    // Check expiration if set
    if (tokenRecord.expiresAt && new Date() > tokenRecord.expiresAt) {
        return { error: 'Token expired' }
    }

    // Check usage limit
    if (tokenRecord.usedCount >= tokenRecord.maxUses) {
        return { error: 'Token already used' }
    }

    return { success: true, token: tokenRecord }
}

/**
 * Creates a DRAFT response or resumes an existing one for a given survey.
 * Identifies user via secure session cookie.
 */
export async function createOrResumeResponse(surveyId: string) {
    try {
        const cookieStore = await cookies()
        const sessionId = cookieStore.get('survey_session')?.value

        if (!sessionId) return { error: 'Session expired or invalid' }

        // Validate session
        const session = await prisma.surveySession.findUnique({
            where: { id: sessionId },
            include: { token: { include: { survey: true } } }
        })

        if (!session) return { error: 'Session invalid' }
        if (session.expiresAt < new Date()) {
            return { error: 'Session expired' }
        }

        const tokenRecord = session.token
        const tokenId = tokenRecord.id

        // AUDIT-02: Enforce survey binding
        // Client cannot create responses for a different survey than the token allows
        if (tokenRecord.survey.id !== surveyId) {
            logEvent('SURVEY_MISMATCH', 'error', {
                tokenSurveyId: tokenRecord.survey.id,
                requestedSurveyId: surveyId,
                sessionId
            })
            return { error: 'Invalid survey access. Session belongs to a different survey.' }
        }

        // 0. Intra-Session Resume Check
        // If this session is already bound to a response, verify it still exists and resume it.
        // This prevents refreshing the consent page from creating duplicates.
        if (session.responseId) {
            const boundResponse = await prisma.surveyResponse.findUnique({
                where: { id: session.responseId }
            })
            if (boundResponse && boundResponse.status === 'DRAFT') {
                // Backfill null snapshot fields (for old drafts created before stamping was implemented)
                if (!boundResponse.surveyVersion || !boundResponse.configHash) {
                    await prisma.surveyResponse.update({
                        where: { id: boundResponse.id },
                        data: {
                            surveyVersion: tokenRecord.survey.version,
                            configHash: CURRENT_INSTRUMENT_HASH
                        }
                    })
                    // Update local object for return
                    boundResponse.surveyVersion = tokenRecord.survey.version
                    boundResponse.configHash = CURRENT_INSTRUMENT_HASH
                }
                return { success: true, response: boundResponse, isResume: true }
            }
            // If bound response is SUBMITTED, we might want to block or allow new depending on logic.
            // For strictness, if maxUses=1 and submitted, we block.
            if (boundResponse && boundResponse.status === 'SUBMITTED' && tokenRecord.maxUses === 1) {
                return { error: 'Survey already submitted' }
            }
        }

        // Check usage limit again just in case
        if (tokenRecord.usedCount >= tokenRecord.maxUses) {
            return { error: 'Token total usage limit reached' }
        }

        // SHARED TOKEN PATH (maxUses > 1)
        // For shared tokens, we DO NOT resume sessions based on token interactions to prevent privacy leaks.
        // We treat every entry as a new session.
        if (tokenRecord.maxUses > 1) {
            // CLEANUP: Prevent infinite bloat. Delete abandoned DRAFTS > 24h old for this token.
            const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
            await prisma.surveyResponse.deleteMany({
                where: {
                    tokenId,
                    status: 'DRAFT',
                    startedAt: { lt: twentyFourHoursAgo }
                }
            })

            const newResponse = await prisma.surveyResponse.create({
                data: {
                    tokenId,
                    surveyId,
                    status: 'DRAFT',
                    startedAt: new Date(),
                    // Stamp snapshot fields
                    surveyVersion: tokenRecord.survey.version,
                    configHash: CURRENT_INSTRUMENT_HASH
                }
            })
            // Link session to response
            await prisma.surveySession.update({
                where: { id: sessionId },
                data: { responseId: newResponse.id }
            })
            return { success: true, response: newResponse, isResume: false }
        }

        // SINGLE USE TOKEN PATH (maxUses == 1)
        // Standard resume logic

        // Check if there is already an active (DRAFT) response for this token
        const existingResponse = await prisma.surveyResponse.findFirst({
            where: {
                tokenId,
                surveyId,
                status: 'DRAFT'
            },
            include: {
                items: true // We might need to preload answers
            }
        })

        if (existingResponse) {
            // Backfill null snapshot fields (for old drafts created before stamping was implemented)
            if (!existingResponse.surveyVersion || !existingResponse.configHash) {
                await prisma.surveyResponse.update({
                    where: { id: existingResponse.id },
                    data: {
                        surveyVersion: tokenRecord.survey.version,
                        configHash: CURRENT_INSTRUMENT_HASH
                    }
                })
                // Update local object for return
                existingResponse.surveyVersion = tokenRecord.survey.version
                existingResponse.configHash = CURRENT_INSTRUMENT_HASH
            }

            // Link session to response
            await prisma.surveySession.update({
                where: { id: sessionId },
                data: { responseId: existingResponse.id }
            })
            return { success: true, response: existingResponse, isResume: true }
        }

        // Check if already submitted (should be caught by validateToken logic, but double verify)
        const submittedResponse = await prisma.surveyResponse.findFirst({
            where: {
                tokenId,
                surveyId,
                status: 'SUBMITTED'
            }
        })

        if (submittedResponse) {
            return { error: 'Survey already submitted' }
        }

        // Create new DRAFT response
        const newResponse = await prisma.surveyResponse.create({
            data: {
                tokenId,
                surveyId,
                status: 'DRAFT',
                startedAt: new Date(),
                // P4-006: Version Stamping
                surveyVersion: tokenRecord.survey.version,
                configHash: CURRENT_INSTRUMENT_HASH
            }
        })

        // Link session to response
        await prisma.surveySession.update({
            where: { id: sessionId },
            data: { responseId: newResponse.id }
        })

        return { success: true, response: newResponse, isResume: false }
    } catch (error: unknown) {
        console.error('createOrResumeResponse Error:', error)
        return { error: `Server Error: ${(error as Error).message || 'Unknown error'}` }
    }
}

/**
 * Saves a single answer (item value). Upserts if exists.
 */
/**
 * Saves a single answer (item value). Upserts if exists.
 * Enforces DRAFT status and validates item ownership.
 */
export async function saveAnswer(itemId: string, value: number): Promise<
    | { success: true; answer: any }
    | { errorCode: string; error: string }
> {
    if (value < 1 || value > 5) {
        return { errorCode: 'VALIDATION_ERROR', error: 'Value must be between 1 and 5' }
    }

    // 0. Enforce Ownership & Get Session
    const sessionResult = await requireSession()
    if ('errorCode' in sessionResult) return sessionResult

    const session = sessionResult.session
    const responseId = session.responseId

    if (!responseId) {
        return { errorCode: 'SESSION_EXPIRED', error: 'No active response found in session' }
    }

    // 1. Fetch response to check status and survey ownership
    const response = await prisma.surveyResponse.findUnique({
        where: { id: responseId },
        select: { status: true, surveyId: true }
    })


    if (!response) {
        return { errorCode: 'VALIDATION_ERROR', error: 'Response not found' }
    }

    if (response.status !== 'DRAFT') {
        return { errorCode: 'VALIDATION_ERROR', error: 'Cannot modify a submitted response' }
    }

    // 2. Validate item belongs to the same survey
    const item = await prisma.surveyItem.findUnique({
        where: { id: itemId },
        select: { surveyId: true }
    })

    if (!item) {
        return { errorCode: 'VALIDATION_ERROR', error: 'Item not found' }
    }

    if (item.surveyId !== response.surveyId) {
        return { errorCode: 'VALIDATION_ERROR', error: 'Item mismatch' }
    }

    try {
        const answer = await prisma.surveyResponseItem.upsert({
            where: {
                responseId_itemId: {
                    responseId,
                    itemId
                }
            },
            update: {
                value,
                answeredAt: new Date()
            },
            create: {
                responseId,
                itemId,
                value
            }
        })
        return { success: true, answer }
    } catch (error) {
        logEvent('SAVE_ANSWER_ERROR', 'error', { responseId, itemId, error })
        console.error('Error saving answer:', error)
        return { errorCode: 'UNKNOWN', error: 'Failed to save answer' }
    }
}

/**
 * Submits the response. Validates completeness.
 */
export async function submitResponse(): Promise<
    | { success: true }
    | { errorCode: string; error: string; missingItemIds?: string[] }
> {
    // 0. Enforce Ownership & Get Session
    const sessionResult = await requireSession()
    if ('errorCode' in sessionResult) return sessionResult

    const session = sessionResult.session
    const responseId = session.responseId

    if (!responseId) {
        return { errorCode: 'SESSION_EXPIRED', error: 'No active response found in session' }
    }

    // 1. Fetch response with all answers and token
    const response = await prisma.surveyResponse.findUnique({
        where: { id: responseId },
        include: {
            items: true,
            token: true,
            survey: true
        }
    })

    if (!response) {
        return { errorCode: 'VALIDATION_ERROR', error: 'Response not found' }
    }

    if (response.status === 'SUBMITTED') {
        return { errorCode: 'VALIDATION_ERROR', error: 'Already submitted' }
    }

    // 2. Validate completeness
    // Fetch all required item IDs for this survey
    const allItems = await prisma.surveyItem.findMany({
        where: { surveyId: response.surveyId },
        select: { id: true }
    })

    const requiredItemIds = new Set(allItems.map(i => i.id))
    const answeredItemIds = new Set(response.items.map(i => i.itemId))

    const missingItemIds = allItems
        .map(i => i.id)
        .filter(id => !answeredItemIds.has(id))

    if (missingItemIds.length > 0) {
        return {
            errorCode: 'VALIDATION_ERROR',
            error: `Incomplete: ${missingItemIds.length} questions remaining.`,
            missingItemIds
        }
    }

    // 3. Atomically update status and increment token usage
    // We use a transaction to ensure integrity
    try {
        await prisma.$transaction(async (tx) => {
            // Mark response as submitted
            await tx.surveyResponse.update({
                where: { id: responseId },
                data: {
                    status: 'SUBMITTED',
                    submittedAt: new Date(),
                    durationSec: Math.floor((new Date().getTime() - response.startedAt.getTime()) / 1000),
                    // Store meta info about completeness/validation if needed, though here we assume valid
                }
            })

            // Atomic token consumption gate
            // Only increment if usedCount < maxUses AND token not expired
            if (response.tokenId && response.token) {
                const now = new Date()
                const tokenUpdate = await tx.surveyToken.updateMany({
                    where: {
                        id: response.tokenId,
                        usedCount: { lt: response.token.maxUses },
                        OR: [
                            { expiresAt: null },
                            { expiresAt: { gt: now } }
                        ]
                    },
                    data: {
                        usedCount: { increment: 1 }
                    }
                })

                // If no rows were updated, token is exhausted or expired
                if (tokenUpdate.count !== 1) {
                    throw new Error('TOKEN_EXHAUSTED')
                }
            }
        })
        logEvent('SUBMIT_SUCCESS', 'info', { responseId, surveyId: response.surveyId, durationSec: response.durationSec ?? 0 })
        return { success: true }
    } catch (error) {
        logEvent('SUBMIT_ERROR', 'error', { responseId, error })
        console.error('Submit transaction failed:', error)

        // Distinguish token exhaustion from other errors
        if ((error as Error).message === 'TOKEN_EXHAUSTED') {
            return {
                errorCode: 'VALIDATION_ERROR',
                error: 'Token has reached maximum uses.'
            }
        }

        return { errorCode: 'UNKNOWN', error: 'Submission failed. Please try again.' }
    }
}

/**
 * Fetches response with answers for resume functionality.
 */
export async function getResponseWithAnswers(responseId: string) {
    return await prisma.surveyResponse.findUnique({
        where: { id: responseId },
        include: { items: true }
    })
}


/**
 * Updates the progress (lastSectionOrder) for a response.
 * Used when navigating between sections to ensure resume works correctly.
 */
export async function updateProgress(sectionOrder: number): Promise<
    | { success: true }
    | { errorCode: string; error: string }
> {
    // 0. Enforce Ownership & Get Session
    const sessionResult = await requireSession()
    if ('errorCode' in sessionResult) return sessionResult

    const session = sessionResult.session
    const responseId = session.responseId

    if (!responseId) {
        return { errorCode: 'SESSION_EXPIRED', error: 'No active response found in session' }
    }

    // 1. Fetch response to check status
    const response = await prisma.surveyResponse.findUnique({
        where: { id: responseId },
        select: { status: true }
    })

    if (!response) {
        return { errorCode: 'VALIDATION_ERROR', error: 'Response not found' }
    }

    if (response.status !== 'DRAFT') {
        return { errorCode: 'VALIDATION_ERROR', error: 'Cannot update progress of submitted response' }
    }

    try {
        await prisma.surveyResponse.update({
            where: { id: responseId },
            data: {
                lastSectionOrder: sectionOrder
            }
        })
        return { success: true }
    } catch (error) {
        console.error('Failed to update progress:', error)
        return { errorCode: 'UNKNOWN', error: 'Failed to update progress' }
    }
}

/**
 * Internal helper to validate session cookie.
 * Returns session object with token included, or error with code.
 */
async function requireSession(): Promise<
    | { success: true; session: NonNullable<Awaited<ReturnType<typeof prisma.surveySession.findUnique>>> }
    | { errorCode: string; error: string }
> {
    const cookieStore = await cookies()
    const sessionId = cookieStore.get('survey_session')?.value

    if (!sessionId) {
        return { errorCode: 'SESSION_EXPIRED', error: 'Session expired or invalid' }
    }

    const session = await prisma.surveySession.findUnique({
        where: { id: sessionId },
        include: { token: true }
    })

    if (!session || session.expiresAt < new Date()) {
        return { errorCode: 'SESSION_EXPIRED', error: 'Session expired' }
    }

    return { success: true, session }
}

/**
 * Internal helper to ensure the current session owns the response.
 */
async function requireResponseOwnership(responseId: string) {
    const sessionResult = await requireSession()
    if ('errorCode' in sessionResult) return sessionResult

    const session = sessionResult.session
    const response = await prisma.surveyResponse.findUnique({
        where: { id: responseId },
        select: { tokenId: true }
    })

    if (!response) {
        return { errorCode: 'VALIDATION_ERROR', error: 'Response not found' }
    }

    if (response.tokenId !== session.tokenId) {
        return { errorCode: 'VALIDATION_ERROR', error: 'Unauthorized access to this response' }
    }

    return { success: true }
}
