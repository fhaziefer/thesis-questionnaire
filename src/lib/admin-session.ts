/**
 * Edge-Safe Admin Session Module
 * 
 * JWT signing and verification utilities that can run in Edge runtime.
 * No dependency on next/headers - safe for middleware use.
 */

import { SignJWT, jwtVerify } from 'jose'
import { requireServerEnv } from '@/lib/env'

export const ADMIN_COOKIE_NAME = 'admin_session'

/**
 * Admin Session JWT Payload
 */
export interface AdminSessionPayload {
    userId: string
    role: 'ADMIN' | 'SUPERADMIN'
    email: string
}

/**
 * Get the secret key for JWT signing/verification.
 * Uses requireServerEnv from TICKET-026 for fail-closed validation.
 */
function getSecretKey() {
    const secret = requireServerEnv('ADMIN_SESSION_SECRET')
    return new TextEncoder().encode(secret)
}

/**
 * Sign a new admin session JWT with user identity.
 * Edge-compatible - can be used in middleware, edge functions, or server routes.
 * 
 * @param payload - User identity payload containing userId, role, and email
 * @returns JWT token string (without "Bearer" prefix)
 */
export async function signAdminSession(payload: AdminSessionPayload): Promise<string> {
    const key = getSecretKey()
    return await new SignJWT(payload as unknown as Record<string, unknown>)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('24h')
        .sign(key)
}

/**
 * Verify an admin session JWT.
 * Edge-compatible - can be used in middleware, edge functions, or server routes.
 * 
 * @param token - JWT token string to verify
 * @returns Decoded payload if valid and contains userId, null if invalid, missing, or legacy format
 */
export async function verifyAdminSession(token: string | undefined): Promise<AdminSessionPayload | null> {
    if (!token) return null

    try {
        const key = getSecretKey()
        const { payload } = await jwtVerify(token, key, {
            algorithms: ['HS256'],
        })

        // Validate that payload contains required fields (invalidates legacy sessions)
        if (
            typeof payload.userId !== 'string' ||
            (payload.role !== 'ADMIN' && payload.role !== 'SUPERADMIN') ||
            typeof payload.email !== 'string'
        ) {
            // Legacy session or malformed payload - treat as invalid
            return null
        }

        return {
            userId: payload.userId,
            role: payload.role as 'ADMIN' | 'SUPERADMIN',
            email: payload.email,
        }
    } catch {
        return null
    }
}
