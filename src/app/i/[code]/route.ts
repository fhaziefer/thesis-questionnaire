import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import prisma from '@/lib/prisma'
import { RateLimiter } from '@/lib/ratelimit'

/**
 * Public Invite Entry Route Handler
 * 
 * Resolves opaque invite codes to survey tokens server-side.
 * Tokens are never exposed to the client.
 * 
 * Flow:
 * 1. Normalize invite code
 * 2. Query SurveyInvite with associated SurveyToken
 * 3. Validate invite is not disabled or expired
 * 4. Validate token (same logic as joinSurvey)
 * 5. Create session and set cookie
 * 6. Redirect to /s/{slug}/consent
 */
export async function GET(
    request: NextRequest,
    context: { params: Promise<{ code: string }> }
) {
    // Extract and normalize code
    const { code: rawCode } = await context.params
    const code = decodeURIComponent(rawCode).trim()

    // Rate limiting by IP (same policy as joinSurvey)
    const ip = request.headers.get('x-forwarded-for') ||
        request.headers.get('x-real-ip') ||
        '127.0.0.1'
    const limit = process.env.NODE_ENV === 'development' ? 1000 : 10
    const limitResult = await RateLimiter.limit(ip, limit, 60)

    if (!limitResult.success) {
        return createErrorPage('Too Many Attempts', 'Please wait a minute before trying again.')
    }

    // Query invite with associated token and survey
    const invite = await prisma.surveyInvite.findUnique({
        where: { code },
        include: {
            token: {
                select: {
                    id: true,
                    token: true,
                    expiresAt: true,
                    maxUses: true,
                    usedCount: true,
                    survey: {
                        select: {
                            slug: true
                        }
                    }
                }
            }
        }
    })

    // Fail-closed: Invalid invite code → 404
    if (!invite) {
        return createErrorPage('Invite Not Found', 'This invite link does not exist.', 404)
    }

    // Validate invite is active
    const now = new Date()
    const isInviteDisabled = invite.disabledAt !== null
    const isInviteExpired = invite.expiresAt !== null && invite.expiresAt <= now

    if (isInviteDisabled) {
        return createErrorPage(
            'Link Disabled',
            'This invite link has been disabled and is no longer valid. Please contact the survey administrator for a new invite link.'
        )
    }

    if (isInviteExpired) {
        return createErrorPage(
            'Link Expired',
            'This invite link has expired and is no longer available. Please contact the survey administrator for a new invite link.'
        )
    }

    // Validate token (same logic as validateToken function)
    const tokenRecord = invite.token
    const isTokenExpired = tokenRecord.expiresAt && now > tokenRecord.expiresAt
    const isTokenExhausted = tokenRecord.usedCount >= tokenRecord.maxUses

    if (isTokenExpired) {
        return createErrorPage(
            'Token Expired',
            'This survey access has expired. Please contact the survey administrator for assistance.'
        )
    }

    if (isTokenExhausted) {
        return createErrorPage(
            'Token Already Used',
            'This survey access has already been used. Please contact the survey administrator for assistance.'
        )
    }

    // Create session (1 hour TTL, same as joinSurvey)
    const session = await prisma.surveySession.create({
        data: {
            tokenId: tokenRecord.id,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour
        }
    })

    // Set secure cookie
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
    // Token is NEVER exposed to client - it stays server-side only
    return NextResponse.redirect(new URL(`/s/${tokenRecord.survey.slug}/consent`, request.url))
}

/**
 * Helper function to create error response with HTML page
 */
function createErrorPage(title: string, message: string, status: number = 400) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-center;
            background: linear-gradient(to bottom right, #f9fafb, #e5e7eb);
            padding: 1rem;
        }
        .container {
            max-width: 28rem;
            width: 100%;
            background: white;
            border-radius: 1rem;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
            padding: 2rem;
            text-align: center;
        }
        .icon {
            width: 4rem;
            height: 4rem;
            background: #fee2e2;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-center;
            margin: 0 auto 1.5rem;
        }
        .icon svg {
            width: 2rem;
            height: 2rem;
            color: #dc2626;
        }
        h1 {
            font-size: 1.5rem;
            font-weight: 700;
            color: #111827;
            margin-bottom: 0.75rem;
        }
        p {
            font-size: 1rem;
            color: #6b7280;
            margin-bottom: 1.5rem;
        }
        .note {
            font-size: 0.875rem;
            color: #9ca3af;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
        </div>
        <h1>${title}</h1>
        <p>${message}</p>
    </div>
</body>
</html>
    `

    return new NextResponse(html, {
        status,
        headers: {
            'Content-Type': 'text/html',
        },
    })
}
