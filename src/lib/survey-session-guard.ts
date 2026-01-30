import prisma from '@/lib/prisma'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

/**
 * Validates that the current session belongs to the expected survey slug.
 * 
 * This guard prevents cross-survey data corruption by ensuring:
 * 1. A valid session exists
 * 2. The session's token belongs to the survey with the expected slug
 * 3. The session has not expired
 * 
 * If any validation fails, redirects to /s/expired.
 * 
 * @param expectedSlug - The survey slug from the URL (e.g., from [slug] route param)
 * @returns Session with token and survey data included
 * 
 * @example
 * ```typescript
 * // In a page component
 * const session = await requireSurveySessionForSlug(slug)
 * const survey = session.token.survey
 * const responseId = session.responseId
 * ```
 */
export async function requireSurveySessionForSlug(expectedSlug: string) {
    // 1. Validate session cookie exists
    const cookieStore = await cookies()
    const sessionId = cookieStore.get('survey_session')?.value

    if (!sessionId) {
        redirect('/s/expired')
    }

    // 2. Load session with token and survey
    const session = await prisma.surveySession.findUnique({
        where: { id: sessionId },
        include: {
            token: {
                include: {
                    survey: true
                }
            }
        }
    })

    // 3. Validate session exists and not expired
    if (!session || session.expiresAt < new Date()) {
        redirect('/s/expired')
    }

    // 4. AUDIT-02: Enforce survey binding
    // The session's token must belong to the survey with the expected slug
    if (session.token.survey.slug !== expectedSlug) {
        // User is trying to access a different survey with this session
        // This prevents cross-survey data corruption
        redirect('/s/expired')
    }

    // All validations passed
    return session
}
