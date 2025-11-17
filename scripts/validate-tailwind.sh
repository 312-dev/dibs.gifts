#!/bin/bash
# Tailwind CSS Best Practices Validation Script
# Checks for common anti-patterns in Tailwind usage

set -e

echo "🎨 Validating Tailwind CSS usage..."

ERRORS=0
WARNINGS=0

cd "$(dirname "$0")/../app" || exit 1

# Check for hardcoded colors (green-500, blue-600, etc.)
echo "Checking for hardcoded color utilities..."
if grep -r --include="*.tsx" --include="*.ts" -E 'className="[^"]*\b(red|green|blue|yellow|purple|pink|indigo|gray|zinc|slate|stone|neutral|orange|amber|lime|emerald|teal|cyan|sky|violet|fuchsia|rose)-[0-9]{3}\b' app/ shared/ lib/ 2>/dev/null | grep -v "// @allowed-color"; then
  echo "❌ ERROR: Found hardcoded color utilities (e.g., green-500, blue-600)"
  echo "   Use semantic colors: text-success, bg-primary, text-destructive, etc."
  echo "   Or add '// @allowed-color' comment if justified"
  ERRORS=$((ERRORS + 1))
fi

# Check for bg-white or text-black without dark mode variant
echo "Checking for bg-white/text-black without dark mode variants..."
if grep -r --include="*.tsx" -E 'className="[^"]*\b(bg-white|text-black)\b' app/ shared/ lib/ 2>/dev/null | grep -v "dark:" | grep -v "// @no-dark-mode"; then
  echo "⚠️  WARNING: Found bg-white/text-black without dark: variant"
  echo "   Add dark mode variant or use semantic colors (bg-background, text-foreground)"
  echo "   Or add '// @no-dark-mode' comment if justified"
  WARNINGS=$((WARNINGS + 1))
fi

# Check for focus: instead of focus-visible:
echo "Checking for focus: instead of focus-visible:..."
if grep -r --include="*.tsx" -E 'className="[^"]*\bfocus:' app/ shared/ lib/ 2>/dev/null | grep -v "focus-visible:" | grep -v "// @focus-ok"; then
  echo "⚠️  WARNING: Found 'focus:' variant (should use 'focus-visible:' for accessibility)"
  echo "   Replace focus:ring with focus-visible:ring for keyboard-only focus"
  echo "   Or add '// @focus-ok' comment if justified"
  WARNINGS=$((WARNINGS + 1))
fi

# Check for desktop-first responsive (lg: before unprefixed)
echo "Checking for desktop-first responsive patterns..."
if grep -r --include="*.tsx" -E 'className="[^"]*\b(lg|xl|2xl):[a-z-]+\s+[a-z-]+' app/ shared/ lib/ 2>/dev/null | head -5; then
  echo "⚠️  WARNING: Possible desktop-first responsive pattern detected"
  echo "   Use mobile-first: '<div className=\"text-center lg:text-left\">' not '<div className=\"lg:text-left text-center\">'"
  echo "   Review the above matches to verify"
  WARNINGS=$((WARNINGS + 1))
fi

# Check for arbitrary color values
echo "Checking for arbitrary color values..."
if grep -r --include="*.tsx" --include="*.ts" -E '\[(#|rgb|hsl|oklch)[^\]]*\]' app/ shared/ lib/ 2>/dev/null | grep -v "// @arbitrary-color"; then
  echo "⚠️  WARNING: Found arbitrary color values (e.g., bg-[#3b82f6])"
  echo "   Extend theme in tailwind.config.js or globals.css instead"
  echo "   Or add '// @arbitrary-color' comment if justified"
  WARNINGS=$((WARNINGS + 1))
fi

# Check for inline styles with theme-able properties
echo "Checking for inline styles..."
if grep -r --include="*.tsx" -E 'style=\{\{[^}]*(backgroundColor|color|padding|margin|borderRadius|fontSize)' app/ shared/ lib/ 2>/dev/null | grep -v "// @inline-style"; then
  echo "⚠️  WARNING: Found inline styles for theme-able properties"
  echo "   Use Tailwind utilities instead: bg-primary, p-4, rounded-lg, etc."
  echo "   Only use inline styles for dynamic values from DB/API"
  echo "   Or add '// @inline-style' comment if justified"
  WARNINGS=$((WARNINGS + 1))
fi

# Check for missing cn() utility in components with className prop
echo "Checking for className without cn() utility..."
if grep -r --include="*.tsx" -E 'className=\{[^}]*className[^}]*\}' app/shared/ui/ 2>/dev/null | grep -v "cn(" | head -5; then
  echo "⚠️  WARNING: Found className prop merging without cn() utility"
  echo "   Use: className={cn('base-classes', className)}"
  WARNINGS=$((WARNINGS + 1))
fi

# Summary
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
  echo "✅ Tailwind validation passed!"
  echo "   No errors or warnings found"
elif [ $ERRORS -eq 0 ]; then
  echo "✅ Tailwind validation passed with warnings"
  echo "   Errors: $ERRORS | Warnings: $WARNINGS"
  echo "   Review warnings above"
else
  echo "❌ Tailwind validation failed"
  echo "   Errors: $ERRORS | Warnings: $WARNINGS"
  echo "   Fix errors before committing"
  exit 1
fi
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
