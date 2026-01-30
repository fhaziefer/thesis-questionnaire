
import { PrismaClient } from '@prisma/client'
import { auditEvent } from '../src/lib/logger'
import { joinSurvey, submitResponse } from '../src/app/actions/survey'
// We cannot easily mock headers() for server actions in this script, 
// so we will test the auditEvent function directly and check if it writes to DB.

const prisma = new PrismaClient()

async function main() {
    console.log('--- Audit Log Verification ---')

    // 1. Direct Audit Write
    console.log('1. Testing auditEvent()...')
    const testAction = 'TEST_AUDIT_ACTION'
    await auditEvent(testAction, 'SUCCESS', { foo: 'bar' })

    // 2. Verify DB
    console.log('2. Verifying DB...')
    const log = await prisma.auditLog.findFirst({
        where: { action: testAction },
        orderBy: { createdAt: 'desc' }
    })

    if (!log) {
        console.error('FAILED: Audit log not found in DB.')
        process.exit(1)
    }

    console.log('Found Log:', log)
    if (log.status !== 'SUCCESS' || (log.details as any).foo !== 'bar') {
        console.error('FAILED: Log content mismatch.')
        process.exit(1)
    }

    console.log('SUCCESS: Audit Log Verified.')
}

main()
    .catch(console.error)
    .finally(async () => await prisma.$disconnect())
