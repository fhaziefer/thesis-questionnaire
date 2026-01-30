/**
 * Invite Ownership Authorization Helpers
 * 
 * Provides reusable ownership verification for invite admin operations.
 * Implements fail-closed security: unauthorized access returns 404 to prevent enumeration.
 * 
 * Policy: invite.token.survey.ownerId === session.userId OR session.role === 'SUPERADMIN'
 */

import prisma from '@/lib/prisma'
import type { AdminSessionPayload } from '@/lib/admin-session'
import { requireOwnedSurveyBySlug, type OwnedSurvey } from './survey-ownership'

/**
 * Minimal invite data returned after ownership verification
 */
export interface OwnedInvite {
    id: string
    code: string
    label: string | null
    tokenId: string
    createdAt: Date
    disabledAt: Date | null
    expiresAt: Date | null
    surveyId: string  // Denormalized for convenience
}

/**
 * Verify invite ownership by requireing owned survey first, then scoping invite query.
 * For use in Server Actions (throws on failure).
 * 
 * Strategy: "Survey first, then entity" — derive surveyId from requireOwnedSurveyBySlug,
 * then fetch invite by {id, surveyId}. This prevents cross-survey leakage.
 * 
 * @param session - Verified admin session with userId and role
 * @param surveySlug - Survey slug (must be owned by session user)
 * @param inviteId - Invite ID to verify
 * @returns Invite data if owned
 * @throws Error if survey/invite not found or not owned (triggers Next.js 404)
 */
export async function requireOwnedInviteById(
    session: AdminSessionPayload,
    surveySlug: string,
    inviteId: string
): Promise<OwnedInvite> {
    // Step 1: Verify survey ownership (throws if not owned)
    const survey = await requireOwnedSurveyBySlug(session, surveySlug)

    // Step 2: Fetch invite scoped to owned survey
    const invite = await prisma.surveyInvite.findFirst({
        where: {
            id: inviteId,
            token: {
                surveyId: survey.id  // Hard scope to owned survey
            }
        },
        select: {
            id: true,
            code: true,
            label: true,
            tokenId: true,
            createdAt: true,
            disabledAt: true,
            expiresAt: true,
            token: {
                select: {
                    surveyId: true
                }
            }
        }
    })

    // Fail-closed: invite not found in owned survey (same error as survey not found)
    if (!invite) {
        throw new Error('Survey not found')  // Generic message to prevent enumeration
    }

    return {
        ...invite,
        surveyId: invite.token.surveyId
    }
}

/**
 * Verify invite ownership and return invite data or null.
 * For use in API Route Handlers (returns null for graceful JSON responses).
 * 
 * @param session - Verified admin session (or null if not authenticated)
 * @param surveySlug - Survey slug to verify
 * @param inviteId - Invite ID to verify
 * @returns Invite data if owned, null if not found/not owned/no session
 */
export async function requireOwnedInviteByIdOrNull(
    session: AdminSessionPayload | null,
    surveySlug: string,
    inviteId: string
): Promise<OwnedInvite | null> {
    if (!session) return null

    try {
        return await requireOwnedInviteById(session, surveySlug, inviteId)
    } catch {
        return null
    }
}
