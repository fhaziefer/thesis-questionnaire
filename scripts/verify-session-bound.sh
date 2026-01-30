#!/bin/bash
# Verification script for TICKET-SURV-SESSION-02
# Validates session-bound server actions contract

set -e

echo "🔍 TICKET-SURV-SESSION-02 Verification"
echo "========================================"
echo ""

# Check 1: No responseId in client component props
echo "✓ Check 1: No responseId in client component props"
PROPS_COUNT=$(grep -r "responseId" src/components/survey/ | grep -E "Props|interface" | wc -l | tr -d ' ')
if [ "$PROPS_COUNT" = "0" ]; then
    echo "  ✅ PASS: 0 client components with responseId props"
else
    echo "  ❌ FAIL: Found $PROPS_COUNT instances"
    grep -r "responseId" src/components/survey/ | grep -E "Props|interface"
    exit 1
fi
echo ""

# Check 2: Server actions are session-bound (no responseId params)
echo "✓ Check 2: Server actions don't accept responseId parameter"

# saveAnswer signature check
SAVE_ANSWER=$(grep "export async function saveAnswer" src/app/actions/survey.ts)
if echo "$SAVE_ANSWER" | grep -q "itemId: string, value: number"; then
    echo "  ✅ PASS: saveAnswer(itemId, value) - no responseId param"
else
    echo "  ❌ FAIL: saveAnswer signature incorrect"
    exit 1
fi

# submitResponse signature check
SUBMIT_RESPONSE=$(grep "export async function submitResponse" src/app/actions/survey.ts)
if echo "$SUBMIT_RESPONSE" | grep -q "submitResponse()"; then
    echo "  ✅ PASS: submitResponse() - no parameters"
else
    echo "  ❌ FAIL: submitResponse signature incorrect"
    exit 1
fi

# updateProgress signature check
UPDATE_PROGRESS=$(grep "export async function updateProgress" src/app/actions/survey.ts)
if echo "$UPDATE_PROGRESS" | grep -q "sectionOrder: number"; then
    echo "  ✅ PASS: updateProgress(sectionOrder) - no responseId param"
else
    echo "  ❌ FAIL: updateProgress signature incorrect"
    exit 1
fi
echo ""

# Check 3: Server actions use requireSession
echo "✓ Check 3: Server actions use requireSession() to get responseId"
for action in saveAnswer submitResponse updateProgress; do
    # Check for requireSession call after function declaration
    if grep -A10 "export async function $action" src/app/actions/survey.ts | grep -q "requireSession()"; then
        echo "  ✅ PASS: $action uses requireSession()"
    else
        echo "  ❌ FAIL: $action does not use requireSession()"
        exit 1
    fi
done
echo ""

# Check 4: E2E test exists for clean URLs
echo "✓ Check 4: E2E test validates clean URLs"
if [ -f "e2e/survey_clean_url.spec.ts" ]; then
    echo "  ✅ PASS: survey_clean_url.spec.ts exists"
    
    # Check test validates no ?r= param
    if grep -q "not.toContain('?r=')" e2e/survey_clean_url.spec.ts; then
        echo "  ✅ PASS: Test validates no ?r= parameter"
    else
        echo "  ⚠️  WARNING: Test may not validate ?r= parameter"
    fi
else
    echo "  ❌ FAIL: survey_clean_url.spec.ts not found"
    exit 1
fi
echo ""

echo "========================================"
echo "✅ All verification checks passed!"
echo "TICKET-SURV-SESSION-02: VERIFIED ✓"
echo ""
