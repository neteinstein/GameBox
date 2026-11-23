#!/usr/bin/env bash
# Runs ./gradlew with the given arguments, retrying up to 3 times.
#
# CI only. Plugin and dependency downloads from Maven Central / the Gradle Plugin Portal and
# GitHub release downloads (Node.js, Binaryen, ktlint) sometimes fail on a single runner
# ("Plugin ... was not found", 429/5xx) while the same build passes on other runners. On PR #2
# one runner could not reach either source for over 90 s, so:
#   - retries pass --refresh-dependencies, so Gradle doesn't reuse a cached "not found";
#   - the waits grow (30 s, then 60 s);
#   - the last attempt also adds Google's mirror of Maven Central (a separate CDN) through
#     scripts/sandbox/maven-mirror.init.gradle.kts, never committed into the build itself;
#   - before each retry, the HTTP status of the Kotlin plugin marker on each source is printed,
#     so the log shows whether it was a 429/5xx or a network failure.
# A real failure (compile error, failing test) fails every attempt and still fails the job.
#
#   ./scripts/gradle-retry.sh testAndroidHostTest
set -uo pipefail

attempts="${GRADLE_RETRY_ATTEMPTS:-3}"
delay="${GRADLE_RETRY_DELAY:-30}"
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
mirror_init="$root/scripts/sandbox/maven-mirror.init.gradle.kts"
marker="org/jetbrains/kotlin/multiplatform/org.jetbrains.kotlin.multiplatform.gradle.plugin"

diagnose() {
    local version
    version="$(sed -n 's/^kotlin *= *"\(.*\)"/\1/p' "$root/gradle/libs.versions.toml" | head -1)"
    local pom="$marker/$version/org.jetbrains.kotlin.multiplatform.gradle.plugin-$version.pom"
    local base
    for base in https://repo.maven.apache.org/maven2 https://plugins.gradle.org/m2 \
        https://maven-central.storage-download.googleapis.com/maven2; do
        echo "  Kotlin plugin marker $version at $base: HTTP $(curl -s -o /dev/null -m 20 -w '%{http_code}' "$base/$pom")"
    done
}

for attempt in $(seq 1 "$attempts"); do
    extra=()
    [ "$attempt" -gt 1 ] && extra+=(--refresh-dependencies)
    if [ "$attempt" -eq "$attempts" ] && [ "$attempts" -gt 1 ]; then
        echo "::notice::Last attempt: adding Google's mirror of Maven Central as a dependency source"
        extra+=(--init-script "$mirror_init")
    fi
    "$root/gradlew" -p "$root" "$@" "${extra[@]}" --no-daemon --stacktrace && exit 0
    if [ "$attempt" -lt "$attempts" ]; then
        wait=$((delay * attempt))
        echo "::warning::./gradlew $* failed (attempt $attempt/$attempts), retrying in ${wait}s"
        diagnose
        sleep "$wait"
    fi
done
echo "::error::./gradlew $* failed after $attempts attempts"
exit 1
