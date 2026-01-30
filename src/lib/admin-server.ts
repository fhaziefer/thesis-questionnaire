/**
 * Server-Only Admin Helpers
 * 
 * Cookie-based admin session utilities that depend on next/headers.
 * CANNOT be used in middleware or edge runtime.
 */

import { cookies } from 'next/headers'
import { verifyAdminSession, ADMIN_COOKIE_NAME, type AdminSessionPayload } from '@/lib/admin-session'

/**
 * Get the current admin session from cookies.
 * Server-only - uses next/headers to read cookies.
 * 
 * @returns Decoded session payload if valid, null otherwise
 */
export async function getAdminSession(): Promise<AdminSessionPayload | null> {
    const cookieStore = await cookies()
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value
    return await verifyAdminSession(token)
}

/**
 * Require a valid admin session or throw an error.
 * Use this in server actions that need authenticated admin access.
 * 
 * @returns Admin session payload with userId, role, and email
 * @throws Error if session is invalid or missing
 */
export async function requireAdminSession(): Promise<AdminSessionPayload> {
    const session = await getAdminSession()
    if (!session) {
        throw new Error('Unauthorized: Admin session required')
    }
    return session
}
