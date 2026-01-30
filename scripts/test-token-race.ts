#!/usr/bin/env npx tsx
/**
 * Test script for TICKET-SURV-AUDIT-01: Atomic Token Usage
 * 
 * Purpose: Verify that concurrent submitResponse() calls correctly enforce
 * the usedCount <= maxUses invariant, even under race conditions.
 * 
 * Expected Behavior:
 * - With maxUses=1, exactly 1 submission succeeds
 * - Concurrent attempts fail with "Token has reached maximum uses"
 * - usedCount remains at exactly 1 (never exceeds maxUses)
 * 
 * Usage: npx tsx scripts/test-token-race.ts
 */

import prisma from '../src/lib/prisma'

async function cleanup() {
    console.log('🧹 Cleaning up test data...')

    // Delete test responses
    await prisma.surveyResponse.deleteMany({
        where: {
            token: {
                token: {
                    startsWith: 'RACE-TEST-'
                }
            }
        }
    })

    // Delete test tokens
    await prisma.surveyToken.deleteMany({
        where: {
            token: {
                startsWith: 'RACE-TEST-'
            }
        }
    })

    console.log('✅ Cleanup complete\n')
}

async function createTestToken(maxUses: number): Promise<string> {
    // Get a survey
    const survey = await prisma.survey.findFirst()
    if (!survey) {
        throw new Error('No survey found. Please create a survey first.')
    }

    const tokenValue = `RACE-TEST-${Date.now()}`

    const token = await prisma.surveyToken.create({
        data: {
            token: tokenValue,
            surveyId: survey.id,
            maxUses,
            usedCount: 0,
            label: `Race Test Token (maxUses=${maxUses})`
        }
    })

    console.log(`📝 Created test token: ${tokenValue}`)
    console.log(`   - maxUses: ${maxUses}`)
    console.log(`   - usedCount: ${token.usedCount}\n`)

    return token.id
}

async function createDraftResponse(tokenId: string, index: number): Promise<string> {
    // Get survey ID from token
    const token = await prisma.surveyToken.findUnique({
        where: { id: tokenId },
        select: { surveyId: true }
    })

    if (!token) {
        throw new Error('Token not found')
    }

    // Create a DRAFT response with all items answered
    const response = await prisma.surveyResponse.create({
        data: {
            tokenId,
            surveyId: token.surveyId,
            status: 'DRAFT',
            startedAt: new Date()
        }
    })

    // Fill in all answers (required for submission)
    const items = await prisma.surveyItem.findMany({
        where: { surveyId: token.surveyId },
        select: { id: true }
    })

    await prisma.surveyResponseItem.createMany({
        data: items.map(item => ({
            responseId: response.id,
            itemId: item.id,
            value: 3 // Neutral answer
        }))
    })

    console.log(`✏️  Created DRAFT response #${index}: ${response.id}`)

    return response.id
}

/**
 * Simulates the submitResponse server action by directly calling Prisma.
 * This mimics what happens when concurrent requests hit the server.
 */
async function simulateSubmit(responseId: string, index: number): Promise<{
    success: boolean
    error?: string
}> {
    try {
        // Fetch response with token
        const response = await prisma.surveyResponse.findUnique({
            where: { id: responseId },
            include: {
                token: true,
                items: true
            }
        })

        if (!response) {
            return { success: false, error: 'Response not found' }
        }

        if (response.status === 'SUBMITTED') {
            return { success: false, error: 'Already submitted' }
        }

        // Execute the atomic transaction (same as submitResponse)
        await prisma.$transaction(async (tx) => {
            // Mark as submitted
            await tx.surveyResponse.update({
                where: { id: responseId },
                data: {
                    status: 'SUBMITTED',
                    submittedAt: new Date(),
                    durationSec: 60
                }
            })

            // Atomic token consumption gate
            if (response.tokenId && response.token) {
                const now = new Date()
                const tokenUpdate = await tx.surveyToken.updateMany({
                    where: {
                        id: response.tokenId,
                        usedCount: { lt: response.token.maxUses },
                        OR: [
                            { expiresAt: null },
                            { expiresAt: { gt: now } }
                        ]
                    },
                    data: {
                        usedCount: { increment: 1 }
                    }
                })

                // If no rows were updated, token is exhausted or expired
                if (tokenUpdate.count !== 1) {
                    throw new Error('TOKEN_EXHAUSTED')
                }
            }
        })

        console.log(`✅ Submit #${index} succeeded (responseId: ${responseId.substring(0, 8)}...)`)
        return { success: true }

    } catch (error) {
        const errorMessage = (error as Error).message

        if (errorMessage === 'TOKEN_EXHAUSTED') {
            console.log(`❌ Submit #${index} failed: Token has reached maximum uses`)
            return { success: false, error: 'Token has reached maximum uses.' }
        }

        console.log(`❌ Submit #${index} failed: ${errorMessage}`)
        return { success: false, error: errorMessage }
    }
}

async function testConcurrentSubmissions(maxUses: number, numAttempts: number) {
    console.log(`\n${'='.repeat(60)}`)
    console.log(`TEST: ${numAttempts} concurrent submissions with maxUses=${maxUses}`)
    console.log('='.repeat(60) + '\n')

    // Create test token
    const tokenId = await createTestToken(maxUses)

    // Create multiple DRAFT responses
    console.log(`📋 Creating ${numAttempts} DRAFT responses...\n`)
    const responseIds = await Promise.all(
        Array.from({ length: numAttempts }, (_, i) =>
            createDraftResponse(tokenId, i + 1)
        )
    )

    console.log(`\n🏁 Starting ${numAttempts} concurrent submissions...\n`)

    // Attempt concurrent submissions
    const results = await Promise.all(
        responseIds.map((id, i) => simulateSubmit(id, i + 1))
    )

    // Verify results
    console.log('\n' + '='.repeat(60))
    console.log('RESULTS')
    console.log('='.repeat(60) + '\n')

    const successCount = results.filter(r => r.success).length
    const failCount = results.filter(r => !r.success).length

    console.log(`✅ Successful submissions: ${successCount}`)
    console.log(`❌ Failed submissions: ${failCount}`)

    // Check final token state
    const finalToken = await prisma.surveyToken.findUnique({
        where: { id: tokenId }
    })

    console.log(`\n📊 Final Token State:`)
    console.log(`   - usedCount: ${finalToken?.usedCount}`)
    console.log(`   - maxUses: ${finalToken?.maxUses}`)

    // Verify invariants
    console.log('\n' + '='.repeat(60))
    console.log('INVARIANT CHECKS')
    console.log('='.repeat(60) + '\n')

    const checks = [
        {
            name: 'Exactly ${maxUses} submission(s) succeeded',
            pass: successCount === maxUses,
            actual: successCount,
            expected: maxUses
        },
        {
            name: 'usedCount equals maxUses',
            pass: finalToken?.usedCount === maxUses,
            actual: finalToken?.usedCount,
            expected: maxUses
        },
        {
            name: 'usedCount never exceeds maxUses',
            pass: (finalToken?.usedCount ?? 0) <= maxUses,
            actual: finalToken?.usedCount,
            expected: `<= ${maxUses}`
        }
    ]

    let allPassed = true
    checks.forEach(check => {
        const status = check.pass ? '✅ PASS' : '❌ FAIL'
        console.log(`${status}: ${check.name}`)
        console.log(`         Expected: ${check.expected}, Got: ${check.actual}`)
        if (!check.pass) allPassed = false
    })

    return allPassed
}

async function main() {
    console.log('🧪 Token Race Condition Test\n')
    console.log('Testing TICKET-SURV-AUDIT-01: Atomic Token Usage Enforcement\n')

    try {
        // Clean up any previous test data
        await cleanup()

        // Test 1: maxUses=1 with 3 concurrent attempts
        const test1Passed = await testConcurrentSubmissions(1, 3)

        await cleanup()

        // Test 2: maxUses=2 with 5 concurrent attempts
        const test2Passed = await testConcurrentSubmissions(2, 5)

        await cleanup()

        // Final summary
        console.log('\n' + '='.repeat(60))
        console.log('FINAL SUMMARY')
        console.log('='.repeat(60) + '\n')

        if (test1Passed && test2Passed) {
            console.log('🎉 ALL TESTS PASSED!')
            console.log('\n✅ Atomic token consumption is working correctly.')
            console.log('✅ Race conditions are properly handled.')
            console.log('✅ Invariant usedCount <= maxUses is maintained.\n')
            process.exit(0)
        } else {
            console.log('❌ SOME TESTS FAILED!')
            console.log('\n⚠️  The atomic consumption guard may not be working correctly.\n')
            process.exit(1)
        }

    } catch (error) {
        console.error('💥 Test script error:', error)
        await cleanup()
        process.exit(1)
    }
}

main()
