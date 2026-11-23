# R8 rules for the minified, obfuscated `release` build (androidApp/build.gradle.kts pairs this file
# with AGP's proguard-android-optimize.txt; full mode is pinned in gradle.properties).
#
# Rule of thumb: keep only what is reached *by name at runtime*. Everything called through normal
# Kotlin code (repositories, use cases, ViewModels, Compose UI) is renamed consistently at the
# definition and the call site, so keeping it would only make the APK bigger.
#
# Needs no rule here:
# - Manifest components (GatherBoxApplication, MainActivity): AGP keeps them from the merged manifest.
# - kotlinx.serialization (catalog DTOs, navigation routes): the library ships rules that keep each
#   @Serializable class's generated serializer. scripts/verify-obfuscation.sh checks they survive.
# - Koin: definitions are lambdas / constructor references, resolved by KClass, never by name.
# - Compose Multiplatform resources: read from assets by path.
# - Coil, Ktor, OkHttp, coroutines: consumer rules ship with the libraries.

# ── Crash readability ────────────────────────────────────────────────────────
# Keep line numbers but hide original file names; decode traces with the release's mapping.txt.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# ── Obfuscation strength / size ──────────────────────────────────────────────
-repackageclasses ''
-allowaccessmodification

# ── Ktor / OkHttp optional dependencies ──────────────────────────────────────
# Referenced from code paths the app never takes (SLF4J logging, alternative TLS providers).
-dontwarn org.slf4j.**
-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**
-dontwarn java.lang.management.**
