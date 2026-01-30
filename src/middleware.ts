import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyAdminSession, ADMIN_COOKIE_NAME } from '@/lib/admin-session'

export async function middleware(request: NextRequest) {
    // Only intercept /admin routes
    if (!request.nextUrl.pathname.startsWith('/admin')) {
        return NextResponse.next()
    }

    // Allow login page
    if (request.nextUrl.pathname === '/admin/login') {
        const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value
        const session = await verifyAdminSession(token)
        // If already logged in, redirect to dashboard
        if (session) {
            return NextResponse.redirect(new URL('/admin', request.url))
        }
        return NextResponse.next()
    }

    // Verify Session
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value
    const session = await verifyAdminSession(token)

    if (!session) {
        // No session, invalid session, or legacy session (missing userId) - redirect to login
        const loginUrl = new URL('/admin/login', request.url)
        return NextResponse.redirect(loginUrl)
    }

    // Additional validation: ensure session has required fields (already done in verifyAdminSession)
    // verifyAdminSession returns null for legacy sessions, so we're good here

    return NextResponse.next()
}

// export const config = {
//     matcher: ['/admin', '/admin/:path*'],
// }
