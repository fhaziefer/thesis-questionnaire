
import { RateLimiter } from '../src/lib/ratelimit'

// Simple mock test since we can't easily spin up the Next.js server context in a standalone script without more setup.
// We will test the RateLimiter logic directly.

async function main() {
    console.log('Testing RateLimiter Logic...')

    const IP = '127.0.0.1'
    const LIMIT = 5
    const WINDOW = 60

    console.log(`Setting up limits: ${LIMIT} reqs per ${WINDOW}s`)

    for (let i = 1; i <= 10; i++) {
        const result = await RateLimiter.limit(IP, LIMIT, WINDOW)
        console.log(`Req #${i}: Success=${result.success}, Remaining=${result.remaining}`)

        if (i <= LIMIT && !result.success) {
            console.error('FAILED: Should have succeeded but failed.')
            process.exit(1)
        }
        if (i > LIMIT && result.success) {
            console.error('FAILED: Should have failed but succeeded.')
            process.exit(1)
        }
    }

    console.log('RateLimiter Logic Test Passed.')
}

main()
