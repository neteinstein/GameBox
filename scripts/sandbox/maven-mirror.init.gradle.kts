// Gradle init script that adds Google's mirror of Maven Central ahead of the build's own
// repositories (and points Robolectric's android-all downloader at it). Never committed into the
// build itself; used in two places:
//
// - Sandboxed/cloud agent containers, where Maven Central intermittently answers 404/429 through
//   the egress proxy and Gradle caches those misses. Installed into ~/.gradle/init.d by
//   `scripts/setup-android-sdk.sh --maven-mirror`.
// - CI's last retry: scripts/gradle-retry.sh passes it with --init-script when Maven Central and
//   the Plugin Portal were unreachable from a runner on the earlier attempts.
//
// Not needed on developer machines.
val mirror = "https://maven-central.storage-download.googleapis.com/maven2/"

beforeSettings {
    pluginManagement.repositories {
        maven(mirror) { name = "MavenCentralMirror" }
    }
    dependencyResolutionManagement.repositories {
        maven(mirror) { name = "MavenCentralMirror" }
    }
}

allprojects {
    tasks.withType<Test>().configureEach {
        systemProperty("robolectric.dependency.repo.url", mirror)
    }
}
