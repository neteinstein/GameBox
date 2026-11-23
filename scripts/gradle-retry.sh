#!/usr/bin/env bash
# Runs ./gradlew with the given arguments, retrying up to 3 times, 30 s apart.
#
# CI only. Plugin and dependency downloads from Maven Central / the Gradle Plugin Portal and
# GitHub release downloads (Node.js, Binaryen, ktlint) sometimes fail transiently on a runner
# ("Plugin ... was not found", 429/5xx) while the same build passes on the next runner. Retries
# after the first pass --refresh-dependencies so Gradle doesn't reuse a cached "not found".
# A real failure (compile error, failing test) fails all three attempts and still fails the job.
#
#   ./scripts/gradle-retry.sh testAndroidHostTest
set -uo pipefail

attempts="${GRADLE_RETRY_ATTEMPTS:-3}"
delay="${GRADLE_RETRY_DELAY:-30}"

for attempt in $(seq 1 "$attempts"); do
    extra=()
    [ "$attempt" -gt 1 ] && extra=(--refresh-dependencies)
    ./gradlew "$@" "${extra[@]}" --no-daemon --stacktrace && exit 0
    if [ "$attempt" -lt "$attempts" ]; then
        echo "::warning::./gradlew $* failed (attempt $attempt/$attempts), retrying in ${delay}s"
        sleep "$delay"
    fi
done
echo "::error::./gradlew $* failed after $attempts attempts"
exit 1
