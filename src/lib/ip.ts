import { headers } from 'next/headers'

/**
 * Extracts normalized client IP from Headers object.
 * Useful for API Routes where Request object is available.
 */
export function getClientIpFromHeaders(headersList: Headers): string {
    // 1. x-forwarded-for (Standard Proxy Header)
    // Format: "client, proxy1, proxy2"
    // We MUST take the first IP to identify the original client.
    const forwardedFor = headersList.get('x-forwarded-for')
    if (forwardedFor) {
        return forwardedFor.split(',')[0].trim()
    }

    // 2. x-real-ip (Nginx/Alternative)
    const realIp = headersList.get('x-real-ip')
    if (realIp) {
        return realIp.trim()
    }

    // 3. Fallback (Localhost/Direct)
    return '127.0.0.1'
}

/**
 * Extracts the client IP address from current request headers (Server Components/Actions).
 */
export async function getClientIp(): Promise<string> {
    const headersList = await headers()
    return getClientIpFromHeaders(headersList)
}
