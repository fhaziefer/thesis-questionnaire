import { requireServerEnv } from '../src/lib/env'

// Helper to mock env and run logical checks
function runTest() {
    console.log('🧪 Testing requireServerEnv Logic...')
    let failures = 0

    // Save original env
    const originalEnv = { ...process.env }

    try {
        // CASE 1: Production Mode - Strong Password containing 'admin'
        (process.env as any).NODE_ENV = 'production'
        process.env.ADMIN_PASSWORD = 'super-secure-admin-password'

        try {
            requireServerEnv('ADMIN_PASSWORD')
            console.log('✅ PASS: Allowed strong password with substring "admin"')
        } catch (e) {
            console.error('❌ FAIL: Rejected strong password with substring "admin"')
            failures++
        }

        // CASE 2: Production Mode - Exact Placeholder 'admin'
        process.env.ADMIN_PASSWORD = 'admin'
        try {
            requireServerEnv('ADMIN_PASSWORD')
            console.error('❌ FAIL: Allowed exact placeholder "admin"')
            failures++
        } catch (e) {
            if ((e as Error).message.includes('placeholder value')) {
                console.log('✅ PASS: Rejected exact placeholder "admin"')
            } else {
                console.error('❌ FAIL: Threw unexpected error for placeholder', e)
                failures++
            }
        }

        // CASE 3: Production Mode - Exact Placeholder 'changeme'
        process.env.ADMIN_PASSWORD = 'changeme'
        try {
            requireServerEnv('ADMIN_PASSWORD')
            console.error('❌ FAIL: Allowed exact placeholder "changeme"')
            failures++
        } catch (e) {
            console.log('✅ PASS: Rejected exact placeholder "changeme"')
        }

        // CASE 4: Missing Variable (All Envs)
        delete process.env.MISSING_VAR
        try {
            requireServerEnv('MISSING_VAR')
            console.error('❌ FAIL: Allowed missing variable')
            failures++
        } catch (e) {
            console.log('✅ PASS: Rejected missing variable')
        }

        // CASE 5: Development Mode - Allow Placeholder
        (process.env as any).NODE_ENV = 'development'
        process.env.ADMIN_PASSWORD = 'admin'
        try {
            requireServerEnv('ADMIN_PASSWORD')
            console.log('✅ PASS: Allowed placeholder in development')
        } catch (e) {
            console.error('❌ FAIL: Rejected placeholder in development logic')
            failures++
        }

    } finally {
        // Restore env
        process.env = originalEnv
    }

    if (failures > 0) {
        console.error(`\n💀 Validation Failed with ${failures} errors.`)
        process.exit(1)
    } else {
        console.log('\n🎉 All environment validation tests passed.')
    }
}

runTest()
