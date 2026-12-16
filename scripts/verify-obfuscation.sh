#!/usr/bin/env bash
#
# Asserts that the `release` build really is obfuscated, and that what must survive R8 did.
# Run after `./gradlew assembleRelease`; used by the "Minified Release" job in
# .github/workflows/pr.yml and by .github/workflows/release.yml.
#
# Why: isMinifyEnabled/isShrinkResources (androidApp/build.gradle.kts) and the rules in
# androidApp/proguard-rules.pro can regress silently (a stray blanket -keep, minification switched
# off) and the build still succeeds. Only the mapping file shows what R8 actually did.
set -euo pipefail

readonly APP_PACKAGE_PREFIX="org.neteinstein.gamebox."

# Instantiated by the system from the manifest: renaming them crashes the app on launch.
readonly KEPT_CLASSES=(
    "org.neteinstein.gamebox.android.GameBoxApplication"
    "org.neteinstein.gamebox.android.MainActivity"
)

# Generated serializers reached only through @Serializable lookups. Without the catalog's the
# in-person section is empty; without the remote digital catalog's the app silently keeps its
# bundled list; without the routes' navigation crashes.
readonly PRESENT_CLASSES=(
    "org.neteinstein.gamebox.feature.inperson.data.CatalogDto\$\$serializer"
    "org.neteinstein.gamebox.feature.inperson.data.GameDto\$\$serializer"
    "org.neteinstein.gamebox.feature.digital.data.RemoteCatalogDto\$\$serializer"
    "org.neteinstein.gamebox.feature.digital.data.RemoteGameDto\$\$serializer"
    "org.neteinstein.gamebox.app.ui.navigation.CategoryRoute\$\$serializer"
)

failures=0

fail() {
    echo "::error::$1"
    failures=$((failures + 1))
}

# A class line in mapping.txt is unindented: "<original> -> <obfuscated>:".
count_renamed_classes() {
    awk -F' -> ' -v prefix="$1" '
        index($0, prefix) == 1 && NF == 2 {
            obfuscated = $2
            sub(/:$/, "", obfuscated)
            if (obfuscated != $1) renamed++
        }
        END { print renamed + 0 }
    ' "$2"
}

verify_mapping() {
    local mapping="$1"
    local variant
    variant="$(basename "$(dirname "$mapping")")"

    local renamed
    renamed="$(count_renamed_classes "$APP_PACKAGE_PREFIX" "$mapping")"
    if [ "$renamed" -eq 0 ]; then
        fail "$variant: no ${APP_PACKAGE_PREFIX}* class was renamed - the release build is not obfuscated."
    else
        echo "  $variant: $renamed obfuscated app classes"
    fi

    local kept
    for kept in "${KEPT_CLASSES[@]}"; do
        if grep -qxF "$kept -> $kept:" "$mapping"; then
            echo "  $variant: kept $kept"
        else
            fail "$variant: $kept was renamed or removed - the system cannot instantiate it from the manifest."
        fi
    done

    local present
    for present in "${PRESENT_CLASSES[@]}"; do
        if grep -qF "$present -> " "$mapping"; then
            echo "  $variant: present $present"
        else
            fail "$variant: $present was removed. Check kotlinx.serialization's R8 rules."
        fi
    done
}

mappings=()
while IFS= read -r line; do
    mappings+=("$line")
done < <(find androidApp/build/outputs/mapping -mindepth 2 -maxdepth 2 -name mapping.txt -path '*elease/*' 2>/dev/null | sort)

if [ ${#mappings[@]} -eq 0 ]; then
    echo "::error::No release mapping.txt under androidApp/build/outputs/mapping/. Run './gradlew assembleRelease' first."
    exit 1
fi

for mapping in "${mappings[@]}"; do
    verify_mapping "$mapping"
done

if [ "$failures" -ne 0 ]; then
    echo "::error::Obfuscation verification failed with $failures problem(s)."
    exit 1
fi

echo "Obfuscation verified across ${#mappings[@]} release variant(s)."
