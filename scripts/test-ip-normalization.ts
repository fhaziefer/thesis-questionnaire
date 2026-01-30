import { getClientIpFromHeaders } from '../src/lib/ip'

// Simple mock for Headers
class MockHeaders {
    private headers = new Map<string, string>()

    constructor(init?: Record<string, string>) {
        if (init) {
            Object.entries(init).forEach(([k, v]) => this.headers.set(k.toLowerCase(), v))
        }
    }

    get(name: string): string | null {
        return this.headers.get(name.toLowerCase()) || null
    }
}

async function test() {
    console.log('🧪 Testing IP Normalization...')

    const cases = [
        {
            name: 'Standard XFF',
            headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' },
            expected: '1.2.3.4'
        },
        {
            name: 'XFF with spaces',
            headers: { 'x-forwarded-for': '  10.0.0.1  , 192.168.1.1' },
            expected: '10.0.0.1'
        },
        {
            name: 'X-Real-IP fallback',
            headers: { 'x-real-ip': '8.8.8.8' },
            expected: '8.8.8.8'
        },
        {
            name: 'No headers (localhost)',
            headers: {},
            expected: '127.0.0.1'
        },
        {
            name: 'Priority (XFF over Real-IP)',
            headers: {
                'x-forwarded-for': '1.1.1.1',
                'x-real-ip': '2.2.2.2'
            },
            expected: '1.1.1.1'
        }
    ]

    let allPassed = true

    for (const c of cases) {
        // @ts-ignore - Mocking Headers interface
        const result = getClientIpFromHeaders(new MockHeaders(c.headers))

        if (result === c.expected) {
            console.log(`✅ PASS: ${c.name}`)
        } else {
            console.error(`❌ FAIL: ${c.name}`)
            console.error(`   Expected: '${c.expected}'`)
            console.error(`   Got:      '${result}'`)
            allPassed = false
        }
    }

    if (!allPassed) process.exit(1)
}

test()
