#!/bin/bash

# Comprehensive icon opacity fix script
# This script replaces all icon opacity patterns with solid color equivalents

set -e

echo "Starting comprehensive icon opacity fix..."
echo ""

# Counter for tracking changes
TOTAL_FILES=0
TOTAL_CHANGES=0

# Function to fix a file
fix_file() {
    local file="$1"
    local pattern="$2"
    local replacement="$3"
    local description="$4"

    if grep -q "$pattern" "$file" 2>/dev/null; then
        echo "  Fixing: $description in $(basename $file)"
        sed -i.bak "s/$pattern/$replacement/g" "$file"
        rm -f "${file}.bak"
        ((TOTAL_CHANGES++))
        return 0
    fi
    return 1
}

# Category 1: Interactive Icon Decorative States (opacity-60 to opacity-70)
echo "Category 1: Interactive decorative icons (opacity-60 to opacity-70)"
for file in $(find app -name "*.tsx" -type f); do
    changed=0

    # ChevronDown dropdown indicators
    if fix_file "$file" 'className="h-3 w-3 opacity-60"' 'className="h-3 w-3 text-base-content/60"' "ChevronDown opacity-60"; then changed=1; fi

    # GripVertical drag handles
    if fix_file "$file" 'className="h-5 w-5 opacity-70' 'className="h-5 w-5 text-base-content/70' "GripVertical opacity-70"; then changed=1; fi
    if fix_file "$file" 'className="h-4 w-4 text-primary opacity-70' 'className="h-4 w-4 text-primary/70' "Icon with text-primary opacity-70"; then changed=1; fi

    # Calendar/Date picker icons
    if fix_file "$file" 'className="h-4 w-4 opacity-60' 'className="h-4 w-4 text-base-content/60' "Small icon opacity-60"; then changed=1; fi

    # Section header icons
    if fix_file "$file" 'text-base-content opacity-70' 'text-base-content/70' "Section header opacity-70"; then changed=1; fi

    # Landing page icons
    if fix_file "$file" 'h-12 w-12 text-base-content opacity-70' 'h-12 w-12 text-base-content/70' "Large icon opacity-70"; then changed=1; fi

    if [ $changed -eq 1 ]; then ((TOTAL_FILES++)); fi
done
echo "  Files changed: $TOTAL_FILES"
echo ""

# Category 2: Empty State Icons (opacity-40 to opacity-50)
echo "Category 2: Empty state icons (opacity-40 to opacity-50)"
TOTAL_FILES=0
for file in $(find app -name "*.tsx" -type f); do
    changed=0

    # Large empty state icons (h-12 w-12)
    if fix_file "$file" 'h-12 w-12 mx-auto mb-4 opacity-50' 'h-12 w-12 mx-auto mb-4 text-base-content/50' "Large empty state opacity-50"; then changed=1; fi
    if fix_file "$file" 'h-12 w-12 mx-auto mb-3 opacity-30' 'h-12 w-12 mx-auto mb-3 text-base-content/30' "Large empty state opacity-30"; then changed=1; fi

    # Medium empty state icons (h-8 w-8)
    if fix_file "$file" 'h-8 w-8 mx-auto mb-2 opacity-50' 'h-8 w-8 mx-auto mb-2 text-base-content/50' "Medium empty state opacity-50"; then changed=1; fi
    if fix_file "$file" 'h-8 w-8 mx-auto mb-2 opacity-40' 'h-8 w-8 mx-auto mb-2 text-base-content/40' "Medium empty state opacity-40"; then changed=1; fi
    if fix_file "$file" 'h-8 w-8 text-base-content opacity-50' 'h-8 w-8 text-base-content/50' "Generic empty state opacity-50"; then changed=1; fi

    if [ $changed -eq 1 ]; then ((TOTAL_FILES++)); fi
done
echo "  Files changed: $TOTAL_FILES"
echo ""

# Category 3: Hover State Transitions (opacity-0 to opacity-100)
echo "Category 3: Hover state transitions"
TOTAL_FILES=0
for file in $(find app -name "*.tsx" -type f); do
    changed=0

    # Copy icons that appear on hover
    if fix_file "$file" 'opacity-0 transition-opacity group-hover:opacity-50' 'text-transparent transition-colors group-hover:text-base-content/50' "Copy icon hover opacity-50"; then changed=1; fi
    if fix_file "$file" 'opacity-0 group-hover:opacity-60 transition-opacity' 'text-transparent group-hover:text-base-content/60 transition-colors' "Copy icon hover opacity-60"; then changed=1; fi

    # Pin icon swaps
    if fix_file "$file" 'group-hover:opacity-0 transition-opacity' 'group-hover:text-transparent transition-colors' "Icon hide on hover"; then changed=1; fi
    if fix_file "$file" 'opacity-0 group-hover:opacity-100 transition-opacity' 'text-transparent group-hover:text-success transition-colors' "Pin show on hover"; then changed=1; fi

    if [ $changed -eq 1 ]; then ((TOTAL_FILES++)); fi
done
echo "  Files changed: $TOTAL_FILES"
echo ""

# Category 4: Calendar/Date Picker Icons
echo "Category 4: Calendar and date picker icons"
TOTAL_FILES=0
for file in app/shared/ui/calendar.tsx app/shared/ui/date-range-picker.tsx; do
    if [ -f "$file" ]; then
        changed=0

        # Navigation buttons
        if fix_file "$file" 'opacity-50 hover:opacity-100' 'text-base-content/50 hover:text-base-content' "Calendar nav opacity-50 hover"; then changed=1; fi
        if fix_file "$file" 'opacity-60 hover:opacity-100' 'text-base-content/60 hover:text-base-content' "Calendar nav opacity-60 hover"; then changed=1; fi

        # Calendar input prefix
        if grep -q 'Calendar.*opacity-60' "$file"; then
            echo "  Fixing: Calendar input icon in $(basename $file)"
            sed -i.bak 's/className="h-4 w-4 opacity-60"/className="h-4 w-4 text-base-content\/60"/g' "$file"
            rm -f "${file}.bak"
            changed=1
        fi

        # Clear button
        if grep -q 'opacity-60 hover:opacity-100 transition-opacity' "$file"; then
            echo "  Fixing: Clear button icon in $(basename $file)"
            sed -i.bak 's/opacity-60 hover:opacity-100 transition-opacity/text-base-content\/60 hover:text-base-content transition-colors/g' "$file"
            rm -f "${file}.bak"
            changed=1
        fi

        if [ $changed -eq 1 ]; then ((TOTAL_FILES++)); ((TOTAL_CHANGES++)); fi
    fi
done
echo "  Files changed: $TOTAL_FILES"
echo ""

# Category 5: Event Icons (Groups Page)
echo "Category 5: Event icons on groups page"
file="app/app/groups/[id]/page.tsx"
if [ -f "$file" ]; then
    changed=0

    # PartyPopper default event icon
    if grep -q 'PartyPopper.*opacity-60' "$file"; then
        echo "  Fixing: PartyPopper icon"
        sed -i.bak 's/className="h-6 w-6 text-base-content\/60 opacity-60"/className="h-6 w-6 text-base-content\/60"/g' "$file"
        rm -f "${file}.bak"
        changed=1
    fi

    if [ $changed -eq 1 ]; then ((TOTAL_CHANGES++)); fi
fi
echo ""

# Category 6: Settings Page Icons
echo "Category 6: Settings page icons"
file="app/app/groups/[id]/settings/page.tsx"
if [ -f "$file" ]; then
    changed=0

    # RefreshCw resend button
    if grep -q 'RefreshCw.*!canResend.*opacity-50' "$file"; then
        echo "  Fixing: RefreshCw icon conditional opacity"
        sed -i.bak 's/<RefreshCw className={`h-4 w-4 \${!canResend ? '"'"'opacity-50'"'"' : '"'"''"'"'}`} \/>/<RefreshCw className={`h-4 w-4 \${!canResend ? '"'"'text-base-content\/50'"'"' : '"'"''"'"'}`} \/>/g' "$file"
        rm -f "${file}.bak"
        changed=1
    fi

    if [ $changed -eq 1 ]; then ((TOTAL_CHANGES++)); fi
fi
echo ""

echo "===================="
echo "Fix Summary:"
echo "  Total changes made: $TOTAL_CHANGES"
echo ""
echo "Next steps:"
echo "1. Review changes: git diff"
echo "2. Test the application"
echo "3. Commit if satisfied"
echo ""
