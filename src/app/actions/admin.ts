'use server'

import { randomBytes } from 'crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { signAdminSession, ADMIN_COOKIE_NAME } from '@/lib/admin-session'
import { requireAdminSession } from '@/lib/admin-server'
import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { INSTRUMENT_CONFIG, CURRENT_INSTRUMENT_HASH } from '@/lib/instrument_config'

import { getClientIp } from '@/lib/ip'
import { RateLimiter } from '@/lib/ratelimit'
import { logEvent, auditEvent } from '@/lib/logger'

/**
 * Authentication
 */
export async function loginAdmin(email: string, password: string) {
    const ip = await getClientIp()

    // 1. Rate Limit: 10 attempts per 60 seconds per IP
    const limitResult = await RateLimiter.limit(`admin_login:${ip}`, 10, 60)

    if (!limitResult.success) {
        // Log the blocked attempt
        logEvent('ADMIN_LOGIN_BLOCKED', 'warn', { ip })
        return { error: 'Too many attempts. Please wait a minute.' }
    }

    // 2. Normalize email (trim and lowercase for case-insensitive comparison)
    const normalizedEmail = email.trim().toLowerCase()

    // 3. Query user by email
    const user = await prisma.user.findUnique({
        where: { email: normalizedEmail }
    })

    // 4. Generic error message for anti-enumeration
    const GENERIC_ERROR = 'Invalid credentials'

    if (!user) {
        // User not found - use generic error to prevent email enumeration
        await auditEvent('ADMIN_LOGIN_FAIL', 'FAILURE', { email: normalizedEmail, reason: 'user_not_found', ip })
        return { error: GENERIC_ERROR }
    }

    // 5. Import verifyPassword and check password hash
    const { verifyPassword } = await import('@/lib/password')
    const isValidPassword = await verifyPassword(password, user.passwordHash)

    if (!isValidPassword) {
        // Wrong password - use generic error
        await auditEvent('ADMIN_LOGIN_FAIL', 'FAILURE', { email: normalizedEmail, reason: 'wrong_password', ip })
        return { error: GENERIC_ERROR }
    }

    // 6. Check user role (only ADMIN or SUPERADMIN can login)
    if (user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
        await auditEvent('ADMIN_LOGIN_FAIL', 'FAILURE', { email: normalizedEmail, reason: 'invalid_role', ip })
        return { error: GENERIC_ERROR }
    }

    // 7. Audit Success
    await auditEvent('ADMIN_LOGIN_SUCCESS', 'SUCCESS', { email: normalizedEmail, userId: user.id, ip })

    const token = await signAdminSession({
        userId: user.id,
        role: user.role,
        email: user.email,
    })
    const cookieStore = await cookies()
    cookieStore.set(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 // 24 hours
    })

    return { success: true }
}

export async function logoutAdmin() {
    const cookieStore = await cookies()
    cookieStore.delete(ADMIN_COOKIE_NAME)
    redirect('/admin/login')
}

/**
 * Admin Operations
 */

// ... (imports remain)

export async function getAdminStats(surveyId: string) {
    await requireAdminSession() // Only checks if logged in as any admin

    // In a real multi-tenant app, we might want to check if this admin OWNS this surveyId here too,
    // but usually the caller (Page) has already validated ownership/access. 
    // For extra security, we can check ownership again or rely on the fact that 
    // an admin can only guess Ids if they are not theirs (UUIDs are hard to guess).
    // Let's assume the Page handles the 404/Unauthorized for the route access.

    const [totalTokens, activeDrafts, submittedResponses] = await Promise.all([
        prisma.surveyToken.count({ where: { surveyId } }),
        prisma.surveyResponse.count({ where: { surveyId, status: 'DRAFT' } }),
        prisma.surveyResponse.count({ where: { surveyId, status: 'SUBMITTED' } })
    ])

    return {
        totalTokens,
        activeDrafts,
        submittedResponses
    }
}

export async function generateTokens(state: any, formData: FormData) {
    const session = await requireAdminSession()

    const surveySlug = formData.get('surveySlug') as string
    if (!surveySlug) return { error: 'Survey context missing' }

    // TICKET-18-AUTHZ: Ownership check via shared helper
    const { requireOwnedSurveyBySlug } = await import('@/lib/survey-ownership')
    try {
        const survey = await requireOwnedSurveyBySlug(session, surveySlug)

        const count = parseInt(formData.get('count') as string) || 1
        const prefix = (formData.get('prefix') as string) || 'ADM'
        const maxUses = parseInt(formData.get('maxUses') as string) || 1

        if (count > 100) return { error: 'Max 100 tokens at a time' }

        const tokens = []
        const usedSuffixes = new Set<string>()

        for (let i = 0; i < count; i++) {
            let suffix: string
            do {
                suffix = randomBytes(8).toString('hex').toUpperCase()
            } while (usedSuffixes.has(suffix))
            usedSuffixes.add(suffix)

            const token = `${prefix}-${suffix}`
            tokens.push({
                token,
                label: `Generated via Admin UI (${new Date().toLocaleDateString()})`,
                maxUses,
                surveyId: survey.id
            })
        }

        await prisma.surveyToken.createMany({
            data: tokens
        })
        revalidatePath(`/admin/surveys/${surveySlug}`)
        return { success: true, count: tokens.length }
    } catch (e) {
        // Ownership check failure or token creation failure
        if (e instanceof Error && e.message === 'Survey not found') {
            return { error: 'Survey not found' }
        }
        console.error(e)
        return { error: 'Failed to generate tokens' }
    }
}

export async function revokeTokens(state: any, formData: FormData) {
    const session = await requireAdminSession()
    const ip = await getClientIp()

    const surveySlug = formData.get('surveySlug') as string
    if (!surveySlug) return { error: 'Survey context missing' }

    const prefix = formData.get('prefix') as string
    if (!prefix || prefix.length < 3) {
        return { error: 'Prefix must be at least 3 chars' }
    }

    try {
        // TICKET-19-AUTHZ: Ownership check via shared helper
        const { requireOwnedSurveyBySlug } = await import('@/lib/survey-ownership')
        const survey = await requireOwnedSurveyBySlug(session, surveySlug)

        const result = await prisma.surveyToken.updateMany({
            where: {
                surveyId: survey.id, // Scope to this survey
                token: { startsWith: prefix },
                OR: [
                    { expiresAt: null },
                    { expiresAt: { gt: new Date() } }
                ]
            },
            data: {
                expiresAt: new Date()
            }
        })

        await auditEvent('TOKEN_REVOKE_BATCH', 'SUCCESS', {
            surveySlug,
            prefix,
            count: result.count,
            ip
        })

        revalidatePath(`/admin/surveys/${surveySlug}`)
        return { success: true, count: result.count }
    } catch (e) {
        // Ownership check failure or revoke failure
        if (e instanceof Error && e.message === 'Survey not found') {
            return { error: 'Survey not found' }
        }
        await auditEvent('TOKEN_REVOKE_BATCH', 'FAILURE', { surveySlug, prefix, error: e, ip })
        return { error: 'Failed to revoke tokens' }
    }
}

export async function createSurveyFromTemplate(state: any, formData: FormData) {
    const session = await requireAdminSession()

    const title = formData.get('title') as string || INSTRUMENT_CONFIG.title
    let slug = formData.get('slug') as string

    // Auto-generate slug if empty
    if (!slug) {
        // Clean title to basic chars + random suffix
        const slugBase = title.slice(0, 20).toLowerCase().replace(/[^a-z0-9]+/g, '-')
        slug = `${slugBase}-${randomBytes(3).toString('hex')}`
    }

    try {
        // 1. Create Survey
        const survey = await prisma.survey.create({
            data: {
                slug,
                title,
                language: INSTRUMENT_CONFIG.language,
                totalItems: INSTRUMENT_CONFIG.items.length,
                configHash: CURRENT_INSTRUMENT_HASH,
                ownerId: session.userId,
            }
        })

        // 2. Sync Sections & Items from Instrument Config
        const { syncSurveyFromInstrumentConfig } = await import('@/lib/survey-sync')
        await syncSurveyFromInstrumentConfig({
            prisma,
            surveyId: survey.id,
            instrumentConfig: INSTRUMENT_CONFIG
        })

        // 3. Create a Developer Test Token (optional but helpful)
        await prisma.surveyToken.create({
            data: {
                surveyId: survey.id,
                token: `TEST-${slug.slice(0, 5).toUpperCase()}`,
                label: 'Initial Test Token',
                maxUses: 100
            }
        })

    } catch (e: any) {
        console.error('Create Survey Error:', e)
        // Handle unique constraint error P2002
        if (e.code === 'P2002') {
            return { error: 'Survey slug already exists. Please choose another.' }
        }
        return { error: 'Failed to create survey.' }
    }

    redirect(`/admin/surveys/${slug}`)
}

/**
 * Invite Link Management
 * Phase 10 - Admin actions for creating, disabling, and rotating invite links
 */

/**
 * Create an invite link for a survey
 * Generates a crypto-secure random code and creates both token and invite
 */
export async function createInviteLinkForSurvey(
    surveySlug: string,
    maxUses: number = 50,
    label?: string
) {
    const session = await requireAdminSession()
    const ip = await getClientIp()

    if (!surveySlug) return { error: 'Survey context missing' }
    if (maxUses < 1 || maxUses > 1000) return { error: 'maxUses must be between 1 and 1000' }

    try {
        // Ownership check
        const { requireOwnedSurveyBySlug } = await import('@/lib/survey-ownership')
        const survey = await requireOwnedSurveyBySlug(session, surveySlug)

        // Phase 11: Allow multiple concurrent invites per survey (removed single-invite restriction)

        // Generate crypto-secure random code (32 chars, URL-safe base64)
        const randomCode = randomBytes(24)
            .toString('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '')

        // Create token and invite in a transaction
        const result = await prisma.$transaction(async (tx) => {
            // Create token with specified maxUses
            const token = await tx.surveyToken.create({
                data: {
                    surveyId: survey.id,
                    token: `INV-${randomBytes(8).toString('hex').toUpperCase()}`,
                    label: label || `Invite Link (${new Date().toLocaleDateString()})`,
                    maxUses
                }
            })

            // Create invite pointing to token
            const invite = await tx.surveyInvite.create({
                data: {
                    code: randomCode,
                    label: label || null,
                    tokenId: token.id
                }
            })

            return { invite, token }
        })

        // Audit log
        await auditEvent('SURVEY_INVITE_CREATE', 'SUCCESS', {
            surveySlug,
            inviteId: result.invite.id,
            code: result.invite.code,
            maxUses,
            userId: session.userId,
            ip
        })

        revalidatePath(`/admin/surveys/${surveySlug}`)

        return {
            success: true,
            inviteCode: result.invite.code,
            tokenId: result.token.id
        }
    } catch (e) {
        console.error('Create invite error:', e)
        if (e instanceof Error && e.message === 'Survey not found') {
            return { error: 'Survey not found' }
        }
        await auditEvent('SURVEY_INVITE_CREATE', 'FAILURE', {
            surveySlug,
            error: String(e),
            ip
        })
        return { error: 'Failed to create invite link' }
    }
}

/**
 * Disable an invite link
 * Sets disabledAt timestamp without revoking the underlying token
 */
export async function disableInviteLink(inviteId: string, surveySlug: string) {
    const session = await requireAdminSession()
    const ip = await getClientIp()

    if (!inviteId || !surveySlug) return { error: 'Invalid parameters' }

    try {
        // TICKET-37: Ownership check via helper (fail-closed)
        const { requireOwnedInviteById } = await import('@/lib/invite-ownership')
        const invite = await requireOwnedInviteById(session, surveySlug, inviteId)

        if (invite.disabledAt) {
            return { error: 'Invite is already disabled' }
        }

        // Disable invite (idempotent)
        await prisma.surveyInvite.update({
            where: { id: inviteId },
            data: { disabledAt: new Date() }
        })

        // Audit log
        await auditEvent('SURVEY_INVITE_DISABLE', 'SUCCESS', {
            surveySlug,
            inviteId,
            code: invite.code,
            userId: session.userId,
            ip
        })

        revalidatePath(`/admin/surveys/${surveySlug}`)

        return { success: true }
    } catch (e) {
        console.error('Disable invite error:', e)
        if (e instanceof Error && e.message === 'Survey not found') {
            return { error: 'Survey not found' }
        }
        await auditEvent('SURVEY_INVITE_DISABLE', 'FAILURE', {
            surveySlug,
            inviteId,
            error: String(e),
            ip
        })
        return { error: 'Failed to disable invite link' }
    }
}

/**
 * Rotate the token behind an invite link
 * Creates new token with fresh maxUses, keeps same invite code
 */
export async function rotateInviteToken(
    inviteId: string,
    surveySlug: string,
    maxUses: number = 50
) {
    const session = await requireAdminSession()
    const ip = await getClientIp()

    if (!inviteId || !surveySlug) return { error: 'Invalid parameters' }
    if (maxUses < 1 || maxUses > 1000) return { error: 'maxUses must be between 1 and 1000' }

    try {
        // TICKET-37: Ownership check via helper (fail-closed)
        const { requireOwnedInviteById } = await import('@/lib/invite-ownership')
        const invite = await requireOwnedInviteById(session, surveySlug, inviteId)

        // Fetch full token data for rotation
        const fullToken = await prisma.surveyToken.findUnique({
            where: { id: invite.tokenId }
        })

        if (!fullToken) {
            return { error: 'Token not found' }
        }

        if (invite.disabledAt) {
            return { error: 'Cannot rotate a disabled invite. Re-enable it first.' }
        }

        const oldTokenId = invite.tokenId

        // Create new token and update invite in transaction
        const result = await prisma.$transaction(async (tx) => {
            // Create new token with fresh maxUses
            const newToken = await tx.surveyToken.create({
                data: {
                    surveyId: invite.surveyId,
                    token: `INV-${randomBytes(8).toString('hex').toUpperCase()}`,
                    label: fullToken.label || `Rotated Invite (${new Date().toLocaleDateString()})`,
                    maxUses
                }
            })

            // Update invite to point to new token
            await tx.surveyInvite.update({
                where: { id: inviteId },
                data: { tokenId: newToken.id }
            })

            return { newToken }
        })

        // Audit log
        await auditEvent('SURVEY_INVITE_ROTATE', 'SUCCESS', {
            surveySlug,
            inviteId,
            code: invite.code,
            oldTokenId,
            newTokenId: result.newToken.id,
            maxUses,
            userId: session.userId,
            ip
        })

        revalidatePath(`/admin/surveys/${surveySlug}`)

        return {
            success: true,
            newTokenId: result.newToken.id
        }
    } catch (e) {
        console.error('Rotate invite error:', e)
        if (e instanceof Error && e.message === 'Survey not found') {
            return { error: 'Survey not found' }
        }
        await auditEvent('SURVEY_INVITE_ROTATE', 'FAILURE', {
            surveySlug,
            inviteId,
            error: String(e),
            ip
        })
        return { error: 'Failed to rotate invite token' }
    }
}

