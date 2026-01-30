/**
 * Unit tests for password hashing utilities
 * Run: npx tsx --test src/lib/__tests__/password.test.ts
 */

import { test } from 'node:test'
import assert from 'node:assert'
import { hashPassword, verifyPassword } from '../password'

test('hashPassword produces different hashes for the same password (salt randomness)', async () => {
    const password = 'test-password-123'
    const hash1 = await hashPassword(password)
    const hash2 = await hashPassword(password)

    // Hashes should be different due to random salt
    assert.notStrictEqual(hash1, hash2, 'Two hashes of the same password should differ')

    // Both should verify correctly
    assert.strictEqual(await verifyPassword(password, hash1), true)
    assert.strictEqual(await verifyPassword(password, hash2), true)
})

test('verifyPassword returns true for correct password', async () => {
    const password = 'correct-password'
    const hash = await hashPassword(password)

    const result = await verifyPassword(password, hash)
    assert.strictEqual(result, true, 'Correct password should verify successfully')
})

test('verifyPassword returns false for wrong password', async () => {
    const password = 'correct-password'
    const hash = await hashPassword(password)

    const result = await verifyPassword('wrong-password', hash)
    assert.strictEqual(result, false, 'Wrong password should fail verification')
})

test('verifyPassword handles empty password gracefully', async () => {
    const hash = await hashPassword('some-password')

    const result = await verifyPassword('', hash)
    assert.strictEqual(result, false, 'Empty password should not verify')
})

test('hashPassword and verifyPassword work with long passwords', async () => {
    // bcrypt has a 72-byte limit and truncates passwords beyond that
    // Test within the limit (should work correctly)
    const longPassword = 'a'.repeat(70)
    const hash = await hashPassword(longPassword)

    assert.strictEqual(await verifyPassword(longPassword, hash), true)
    // Slightly different password should fail
    assert.strictEqual(await verifyPassword('a'.repeat(69), hash), false)
})

test('hashPassword and verifyPassword work with special characters', async () => {
    const specialPassword = '!@#$%^&*()_+-=[]{}|;:\'",.<>?/~`'
    const hash = await hashPassword(specialPassword)

    assert.strictEqual(await verifyPassword(specialPassword, hash), true)
})

test('verifyPassword handles invalid hash format safely', async () => {
    // bcrypt.compare should handle invalid hashes gracefully and return false
    const password = 'test-password'

    // Invalid hash formats
    const result1 = await verifyPassword(password, 'not-a-valid-hash')
    const result2 = await verifyPassword(password, '')
    const result3 = await verifyPassword(password, 'random-string-123')

    assert.strictEqual(result1, false, 'Invalid hash should return false')
    assert.strictEqual(result2, false, 'Empty hash should return false')
    assert.strictEqual(result3, false, 'Malformed hash should return false')
})
