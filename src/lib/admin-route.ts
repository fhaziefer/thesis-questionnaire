/**
 * Admin Route Helpers
 * 
 * Auth helpers for API route handlers (Next.js route.ts files).
 * These work with NextRequest instead of next/headers cookies.
 */

import { NextRequest } from 'next/server'
import { verifyAdminSession, ADMIN_COOKIE_NAME, type AdminSessionPayload } from '@/lib/admin-session'

/**
 * Require a valid admin session from a NextRequest or return null.
 * Use this in API route handlers.
 * 
 * @param req - NextRequest object from route handler
 * @returns Admin session payload if valid, null otherwise
 */
export async function requireAdminSessionFromRequest(
    req: NextRequest
): Promise<AdminSessionPayload | null> {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value
    return await verifyAdminSession(token)
}
