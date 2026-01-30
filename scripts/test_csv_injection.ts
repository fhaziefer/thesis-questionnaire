
import { escapeCsv } from '../src/lib/csv'

const check = (input: any, expected: string) => {
    const result = escapeCsv(input)
    if (result !== expected) {
        console.error(`[FAIL] Input: ${input} | Expected: ${expected} | Got: ${result}`)
        process.exit(1)
    } else {
        console.log(`[PASS] Input: ${input} -> ${result}`)
    }
}

console.log('Verifying CSV Injection Prevention...')

// Normal cases
check('Normal Text', 'Normal Text')
check(123, '123')
check(null, '')

// Injection cases
check('=SUM(1+1)', "'=SUM(1+1)")
check('+123', "'+123")
check('-123', "'-123")
check('@scary', "'@scary")

// Whitespace + Injection
check(' =SUM', "' =SUM")
check('  +1', "'  +1")

// Standard CSV escaping needed
check('Hello, World', '"Hello, World"')
check('Hello\nWorld', '"Hello\nWorld"')
check('Says "Hi"', '"Says ""Hi"""')

// Injection + Standard Escaping
// Note: If we wrap in quotes, we technically might not need the single quote prefix if Excel respects quotes,
// BUT Excel can still execute formulas inside quotes in some versions or if imported weirdly?
// Actually, standard guidance is to prefix with ' even if quoted, or just prefix.
// Our function adds ' THEN standard escapes.
// So =SUM -> '=SUM
// If it has comma: =SUM, -> '=SUM, -> "'=SUM,"
const injectionWithComma = '=SUM(1,2)'
// Step 1: '=SUM(1,2)
// Step 2: "''=SUM(1,2)" (Wait, is that right?)
// Let's trace code:
// stringValue = "'=SUM(1,2)"
// test matches comma -> `"${stringValue...}"`
// -> "'=SUM(1,2)"
check(injectionWithComma, `"'=SUM(1,2)"`)

console.log('All checks passed!')
