import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Simple In-Memory fallback store
const memoryStore = new Map<string, { count: number; expiresAt: number }>()

// Singleton Redis instance
let redisInstance: Redis | undefined

// Cache for Ratelimit instances (keyed by "limit_window")
// e.g. "10_60" -> Ratelimit instance configured for 10 reqs / 60s
const limiters = new Map<string, Ratelimit>()

function getRedis() {
    if (redisInstance) return redisInstance

    if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
        redisInstance = new Redis({
            url: process.env.UPSTASH_REDIS_REST_URL,
            token: process.env.UPSTASH_REDIS_REST_TOKEN,
        })
        return redisInstance
    }
    return undefined
}

function getRatelimiter(limitCount: number, windowSeconds: number): Ratelimit | undefined {
    const key = `${limitCount}_${windowSeconds}`

    if (limiters.has(key)) {
        return limiters.get(key)
    }

    const redis = getRedis()
    if (!redis) return undefined

    // Create new limiter for this policy
    const limiter = new Ratelimit({
        redis,
        // @ts-ignore - 's' is valid unit but types might be strict string literal
        limiter: Ratelimit.slidingWindow(limitCount, `${windowSeconds} s`),
        analytics: true,
        prefix: 'ratelimit',
    })

    limiters.set(key, limiter)
    return limiter
}

export interface RateLimitResult {
    success: boolean
    limit: number
    remaining: number
    reset: number
}

export class RateLimiter {
    /**
     * Check if a key has exceeded the rate limit.
     * Uses Singleton Redis/Ratelimit instances for performance.
     * 
     * @param key Identifier (e.g., IP address, User ID)
     * @param limit Max requests allowed in the window
     * @param windowSeconds Duration of the window in seconds
     */
    static async limit(key: string, limitCount: number, windowSeconds: number): Promise<RateLimitResult> {
        // 1. Try Redis first (Singleton)
        const ratelimit = getRatelimiter(limitCount, windowSeconds)

        if (ratelimit) {
            try {
                const { success, limit, remaining, reset } = await ratelimit.limit(key)
                return { success, limit, remaining, reset }
            } catch (err) {
                console.error('Redis RateLimit failed, falling back to memory', err)
                // Fallback to memory below
            }
        }

        // 2. In-Memory Fallback
        const now = Date.now()
        const entry = memoryStore.get(key)

        // Clean expired
        if (entry && now > entry.expiresAt) {
            memoryStore.delete(key)
        }

        const currentEntry = memoryStore.get(key)

        if (!currentEntry) {
            const expiresAt = now + (windowSeconds * 1000)
            memoryStore.set(key, { count: 1, expiresAt })
            return {
                success: true,
                limit: limitCount,
                remaining: limitCount - 1,
                reset: expiresAt
            }
        }

        if (currentEntry.count >= limitCount) {
            return {
                success: false,
                limit: limitCount,
                remaining: 0,
                reset: currentEntry.expiresAt
            }
        }

        currentEntry.count++
        return {
            success: true,
            limit: limitCount,
            remaining: limitCount - currentEntry.count,
            reset: currentEntry.expiresAt
        }
    }
}
