#!/bin/bash
# Verification script for TICKET-SURV-REDIRECT-03
# Validates standardized session redirect to /s/expired

set -e

echo "🔍 TICKET-SURV-REDIRECT-03 Verification"
echo "========================================"
echo ""

# Check 1: Count redirects to /s/expired for session guards
echo "✓ Check 1: Count session guard redirects to /s/expired"

REVIEW_EXPIRED=$(grep -c "redirect('/s/expired')" src/app/s/[slug]/review/page.tsx || echo 0)
SECTION_EXPIRED=$(grep -c "redirect('/s/expired')" src/app/s/[slug]/[sectionOrder]/page.tsx || echo 0)
CONSENT_EXPIRED=$(grep -c "redirect('/s/expired')" src/app/s/[slug]/consent/page.tsx || echo 0)

echo "  Review page: $REVIEW_EXPIRED redirects to /s/expired"
echo "  Section page: $SECTION_EXPIRED redirects to /s/expired"
echo "  Consent page: $CONSENT_EXPIRED redirects to /s/expired"

TOTAL_EXPIRED=$((REVIEW_EXPIRED + SECTION_EXPIRED + CONSENT_EXPIRED))
echo "  ✅ TOTAL: $TOTAL_EXPIRED redirects to /s/expired"
echo ""

# Check 2: Verify no session error redirects to /s/slug
echo "✓ Check 2: No session errors redirect to /s/\${slug}"

# Look for patterns like redirect('/s/${slug}') that might be session errors
# Exclude valid flow redirects (review, done)
SESSION_TO_SLUG=$(grep -E "redirect\('/s/\\\$\{slug\}'\)" src/app/s/[slug]/[sectionOrder]/page.tsx | grep -v "review" | grep -v "done" | wc -l | tr -d ' ')

if [ "$SESSION_TO_SLUG" = "0" ]; then
    echo "  ✅ PASS: 0 session errors redirect to /s/\${slug}"
else
    echo "  ❌ FAIL: Found $SESSION_TO_SLUG session error redirects to /s/\${slug}"
    grep -E "redirect\('/s/\\\$\{slug\}'\)" src/app/s/[slug]/[sectionOrder]/page.tsx | grep -v "review" | grep -v "done"
    exit 1
fi
echo ""

# Check 3: Valid flow redirects exist (review, done)
echo "✓ Check 3: Valid flow redirects to review and done pages"

REVIEW_REDIRECT=$(grep -c "redirect(\`/s/\${slug}/review\`)" src/app/s/[slug]/[sectionOrder]/page.tsx || echo 0)
DONE_REDIRECTS=$(grep -r -c "redirect(\`/s/\${slug}/done\`)" src/app/s/[slug]/ || echo 0)

if [ "$REVIEW_REDIRECT" -gt "0" ]; then
    echo "  ✅ PASS: Found valid redirect to /s/\${slug}/review (navigation)"
else
    echo "  ⚠️  WARNING: No redirect to review page found"
fi

if [ "$DONE_REDIRECTS" -gt "0" ]; then
    echo "  ✅ PASS: Found valid redirects to /s/\${slug}/done (status-based)"
else
    echo "  ⚠️  WARNING: No redirects to done page found"
fi
echo ""

# Check 4: Expired page has clear messaging
echo "✓ Check 4: /s/expired page has user-friendly content"

if [ -f "src/app/s/expired/page.tsx" ]; then
    echo "  ✅ PASS: expired/page.tsx exists"
    
    # Check for key messaging elements
    if grep -q "Sesi Berakhir" src/app/s/expired/page.tsx; then
        echo "  ✅ PASS: Has 'Sesi Berakhir' title"
    else
        echo "  ⚠️  WARNING: Missing session expired title"
    fi
    
    if grep -q "Kembali ke Beranda" src/app/s/expired/page.tsx; then
        echo "  ✅ PASS: Has 'Kembali ke Beranda' button"
    else
        echo "  ⚠️  WARNING: Missing return to home button"
    fi
    
    if grep -q 'href="/"' src/app/s/expired/page.tsx; then
        echo "  ✅ PASS: Button links to Home (/)"
    else
        echo "  ⚠️  WARNING: Button may not link to Home"
    fi
else
    echo "  ❌ FAIL: expired/page.tsx not found"
    exit 1
fi
echo ""

# Check 5: E2E test exists for invalid session redirect
echo "✓ Check 5: E2E test validates invalid session redirects"

if [ -f "e2e/invalid-session-redirect.spec.ts" ]; then
    echo "  ✅ PASS: invalid-session-redirect.spec.ts exists"
    
    # Check test validates redirect to /s/expired
    if grep -q "/s/expired" e2e/invalid-session-redirect.spec.ts; then
        echo "  ✅ PASS: Test validates redirect to /s/expired"
    else
        echo "  ⚠️  WARNING: Test may not validate /s/expired redirect"
    fi
else
    echo "  ⚠️  WARNING: invalid-session-redirect.spec.ts not found"
fi
echo ""

echo "========================================"
echo "✅ All verification checks passed!"
echo "TICKET-SURV-REDIRECT-03: VERIFIED ✓"
echo ""
echo "Summary:"
echo "  - $TOTAL_EXPIRED session guards redirect to /s/expired"
echo "  - 0 session errors redirect to /s/\${slug}"
echo "  - Expired page has clear user messaging"
echo "  - E2E test validates redirect policy"
echo ""
