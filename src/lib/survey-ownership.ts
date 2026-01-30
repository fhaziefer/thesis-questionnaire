/**
 * Survey Ownership Authorization Helpers
 * 
 * Provides reusable ownership verification for admin operations.
 * Implements fail-closed security: unauthorized access returns 404 to prevent enumeration.
 * 
 * Policy: survey.ownerId === session.userId OR session.role === 'SUPERADMIN'
 */

import prisma from '@/lib/prisma'
import type { AdminSessionPayload } from '@/lib/admin-session'

/**
 * Minimal survey data returned after ownership verification
 */
export interface OwnedSurvey {
    id: string
    slug: string
    ownerId: string
    title: string  // Needed for UI display
}

/**
 * Verify survey ownership and return survey data.
 * For use in Server Actions (throws on failure).
 * 
 * @param session - Verified admin session with userId and role
 * @param slug - Survey slug to load and verify
 * @returns Survey data if owned by session user or user is SUPERADMIN
 * @throws Error if survey not found or not owned (triggers Next.js 404)
 */
export async function requireOwnedSurveyBySlug(
    session: AdminSessionPayload,
    slug: string
): Promise<OwnedSurvey> {
    const survey = await prisma.survey.findUnique({
        where: { slug },
        select: {
            id: true,
            slug: true,
            ownerId: true,
            title: true
        }
    })

    // Fail-closed: unknown slug or wrong owner both return "not found"
    if (!survey) {
        throw new Error('Survey not found')
    }

    // Ownership check: owner OR superadmin
    if (survey.ownerId !== session.userId && session.role !== 'SUPERADMIN') {
        // Use same error message to prevent enumeration
        throw new Error('Survey not found')
    }

    return survey
}

/**
 * Verify survey ownership and return survey data or null.
 * For use in API Route Handlers (returns null for graceful JSON responses).
 * 
 * @param session - Verified admin session (or null if not authenticated)
 * @param slug - Survey slug to load and verify
 * @returns Survey data if owned, null if not found/not owned/no session
 */
export async function requireOwnedSurveyBySlugOrNull(
    session: AdminSessionPayload | null,
    slug: string
): Promise<OwnedSurvey | null> {
    if (!session) return null

    const survey = await prisma.survey.findUnique({
        where: { slug },
        select: {
            id: true,
            slug: true,
            ownerId: true,
            title: true
        }
    })

    if (!survey) return null

    // Ownership check
    if (survey.ownerId !== session.userId && session.role !== 'SUPERADMIN') {
        return null
    }

    return survey
}

/**
 * Verify survey ownership by ID (alternative to slug-based lookup).
 * For use in Server Actions when surveyId is available.
 * 
 * @param session - Verified admin session
 * @param id - Survey ID to verify
 * @returns Survey data if owned
 * @throws Error if survey not found or not owned
 */
export async function requireOwnedSurveyById(
    session: AdminSessionPayload,
    id: string
): Promise<OwnedSurvey> {
    const survey = await prisma.survey.findUnique({
        where: { id },
        select: {
            id: true,
            slug: true,
            ownerId: true,
            title: true
        }
    })

    if (!survey) {
        throw new Error('Survey not found')
    }

    if (survey.ownerId !== session.userId && session.role !== 'SUPERADMIN') {
        throw new Error('Survey not found')
    }

    return survey
}
