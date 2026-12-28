# AGENTS.md — GameBox

Guidance for coding agents (and humans) working in this repository. Read it before you change anything.

GameBox is one app with two big choices:
- **In person:** 346 physical party games from <https://www.pedrovicente.pt/games>, rendered natively (searchable, filterable, offline). The site keeps its adult/drinking games on a separate page, <https://www.pedrovicente.pt/adult-games>, which the app does not read, so they stay out.
- **Digital:** the browser games from <https://www.pedrovicente.pt/my-games> (Abecedário, Desvio Fatal, MathClash, Memory Clash, Pensatempo, plus Halloween Minder), listed by age and then alphabetically, played inside the app's web view. Offline they play from a copy on the device, which the app updates by itself ([docs/offline-games.md](docs/offline-games.md)).

It ships on Android, iOS and the web (a wasm PWA), in English and Portuguese.

## Stack

- Kotlin Multiplatform + Compose Multiplatform (Material 3). Targets: `android`, `iosArm64`, `iosSimulatorArm64`, `wasmJs`. **No `iosX64`**: it was removed upstream.
- MVVM: ViewModels (`org.jetbrains.androidx.lifecycle`) expose `StateFlow<XxxUiState>`, and Coroutines do the work.
- Koin 4 for DI, navigation-compose (JetBrains) with type-safe `@Serializable` routes, and shared-element transitions.
- kotlinx.serialization for the bundled catalog, Coil 3 + Ktor for remote illustrations, and multiplatform-settings for the theme preference.
- Gradle Kotlin DSL with **all versions in `gradle/libs.versions.toml`**. AGP 9, compile SDK 37.2 (AndroidX Compose 1.13 needs 37.1+), target SDK 37, minSdk 29 (Android 10).
- Tests use `kotlin.test` + kotlinx-coroutines-test in `commonTest`, run on the JVM. Coverage uses Kover; lint uses ktlint with Compose rules plus Android Lint.

## Module layout (and why)

```
core/model         Pure Kotlin domain models (InPersonGame, GameFilter, DigitalGame, ThemeMode…). No Compose, ever.
core/designsystem  Theme (light/dark × two "worlds"), fonts, motion tokens, shared composables.
core/webview       expect/actual GameWebView: Android WebView, iOS WKWebView, web <iframe> overlay; opens the
                   game's LocalGameCopy when the live site can't load.
feature/home       Landing screen (the two big choices).
feature/inperson   In-person catalog: domain/ (repo interface, use cases), data/ (bundled JSON), ui/.
feature/digital    Digital games: domain/, data/ (remote feed + cache + bundled fallback catalog; offline copies: bundled in composeResources/files/games,
                   downloaded with Ktor, kept with Okio), ui/ (list + player).
feature/settings   Settings (gear on Home): theme, in-app language, About. domain/ + data/ own the persisted
                   theme and language preferences (multiplatform-settings).
composeApp         App shell: App(), navigation, di/AppModule.kt, di/InitKoin.kt, AppLanguageProvider.
                   Also builds the iOS framework "ComposeApp".
androidApp         com.android.application: manifest, MainActivity, GameBoxApplication, R8 rules.
webApp             wasmJs executable: Main.kt, index.html, PWA manifest, service worker,
                   webpack.config.d (the Safari 27.2 workaround, see Gotchas).
iosApp             Hand-authored Xcode project + SwiftUI entry point.
```

Why it is split this way:
- **AGP 9 forbids** applying `org.jetbrains.kotlin.multiplatform` and `com.android.application` to the same module. Shared code therefore lives in KMP *library* modules (`com.android.kotlin.multiplatform.library`), and `androidApp` is a thin application module.
- **One module per feature**, each with its own clean-architecture layers: `domain/` (models, use cases, repository interfaces, no Compose types), `data/` (implementations, data sources), and `ui/{screens,components}`. Features never depend on each other. When one needs another's data, it declares an interface in its own domain and `composeApp` bridges it. Example: `feature/home/domain/PlayCountsProvider` is implemented by `composeApp/.../data/PlayCountsProviderImpl`.
- **commonMain first.** Platform source sets exist only where a platform genuinely can't share code: `core/webview` (web views), `composeApp/iosMain` (the `UIViewController` entry), `composeApp/{android,ios,wasmJs}Main/.../OfflineGameStorage.*.kt` (where downloaded game copies live), and `webApp`. The device language comes from Compose's common `Locale.current`, so it needs no expect/actual.

## Conventions

### MVVM
- Every screen has a `XxxViewModel` (in `ui/screens/<screen>/`) with an immutable `data class XxxUiState`, exposed as `StateFlow`. UI events go back as plain method calls (`onQueryChange`, `onSurpriseMe`, …).
- One-shot navigation requests are state fields (e.g. `openGameId`) that the screen consumes and acknowledges (`onNavigated()`).
- `XxxScreen(…, viewModel = koinViewModel())` collects the state and forwards events. `XxxContent(state, callbacks…)` is **stateless** and has a `@Preview`. Composables hold no business logic.
- Parameterised ViewModels use `koinViewModel(key = …) { parametersOf(id) }`.

### Koin
- **All** registrations live in `composeApp/src/commonMain/.../di/AppModule.kt`: data sources, repositories, use cases and ViewModels of every feature. Don't add per-platform modules.
- Bootstrap lives separately, in `di/InitKoin.kt`:
  - Android calls `initKoin { androidContext(...) }` in `GameBoxApplication`.
  - iOS calls `InitKoinKt.doInitKoin()` in `iOSApp.init()`.
  - Web calls `initKoin()` in `main()`.
- `AppModuleTest` resolves every ViewModel from the real graph. Add a line there when you add a ViewModel.

### Testing
- Every test goes in a module's `commonTest`, using `kotlin.test`. They run on the JVM through the Android host-test compilation: `./gradlew testAndroidHostTest` for all modules, or `:feature:inperson:testAndroidHostTest` for one. This is the KMP-library counterpart of `testDebugUnitTest`.
- **New domain/data code arrives with tests.** CI can verify them on every PR without an emulator.
- ViewModel tests use `Dispatchers.setMain(UnconfinedTestDispatcher())` and fakes. Don't use a mocking library.
- Coverage: Kover merges all modules at the root and excludes Compose UI. `koverVerify` enforces ≥ 80 % lines.

### Strings and UI
- User-visible text goes in each module's `composeResources/values/strings.xml` **and** `values-pt/strings.xml`. Never hardcode it.
- Apostrophes: write `’` (typographic). Compose resources do **not** unescape `\'`, so it would show literally.
- The theme is light and dark × two worlds (`World.IN_PERSON` coral → tangerine, `World.DIGITAL` indigo → teal). Take colours from `GameBoxTheme.world(...)` / `MaterialTheme`, never literals in feature code.
- Layout is edge to edge. Headers pad with `WindowInsets.safeDrawing`, and lists pad the navigation bar.

## Source content (authoritative — do not invent)

The game content is **derived from pedrovicente.pt**, not written for this app. The canonical sources are committed:

| Canonical file | What it is | Feeds |
| --- | --- | --- |
| `docs/source/games.en.html` | Snapshot of <https://www.pedrovicente.pt/games>; each `<section aria-labelledby="<id>-title">` is a category, each `<article data-spotlight>` a game | `feature/inperson/src/commonMain/composeResources/files/games.en.json` |
| `docs/source/games.pt.html` | Snapshot of <https://www.pedrovicente.pt/pt/games> (same ids/order) | `games.pt.json` |
| `docs/source/my-games.en.html`, `my-games.pt.html` | Snapshot of <https://www.pedrovicente.pt/my-games>; the "Educational Games" and "Festivity Games" sections | `feature/digital/.../data/DigitalGameCatalog.kt` (copied by hand): only the bundled fallback; the live list comes from the feed (see "Digital games feed") |
| Each digital game's own site (`<playUrl>offline.json`), or its built `dist/` | The game's files, for offline play | `feature/digital/src/commonMain/composeResources/files/games/<id>/` via `scripts/bundle_games.py` (checked by `--check` in CI). Never edit by hand. |

Rules:
- The JSON is **generated** by `scripts/extract_games.py` and checked by `--check` in CI. Never edit it by hand.
- Copy titles, rules, materials, descriptions and video links **verbatim**. Don't "clean up", shorten, translate, merge or invent games, rules or copy that aren't in the source. Typos and odd phrasing in the source stay as they are.
- The only derived data is the filter `facets` (indoor/outdoor, min age, max players, pairs, needs materials), computed from the English card in `extract_games.py`.
- To refresh the content, use the skill `.claude/skills/refresh-game-catalog`.
- Illustrations aren't bundled. They load from `https://www.pedrovicente.pt/_astro/*.webp`, and fall back to an emoji placeholder offline. The web build needs CORS on those images, because Coil downloads them with `fetch()`. pedrovicente.pt doesn't send the header itself: a Cloudflare response-header Transform Rule on the `pedrovicente.pt` zone sets `Access-Control-Allow-Origin: *` for `/_astro/*`. If web images show only placeholders, check that rule first (DevTools shows "blocked by CORS policy"). The digital games' icons are bundled (`feature/digital/composeResources/drawable`) as the offline fallback, and the feed's copies on `/_astro/` are drawn over them.
- **Digital games feed:** the Digital tab's list comes from `https://www.pedrovicente.pt/gamebox/digital-games.json`, which neteinstein/neteinstein.org builds from its /my-games data (`src/pages/[showcase]/digital-games.json.ts`).
  - A game is in the feed only when its listing in that repo's `src/data/apps.ts` has `showIn: { gamebox: '<section>' }` and a `web` link, so Bachelor Party Box and GameBox itself stay out. `<section>` is the app's own section, `education` or `festive`, independent of how /my-games groups games (by age). Player counts come from the listing's `players` field. `minAge` comes from the /my-games age section the game is in (`age-5`), and `maxAge` from the listing's `maxAge` (absent means "and up"). Releasing a new web game to the app means only opting it in there and deploying the site. No app release is needed.
  - `DigitalGameRepositoryImpl` serves the newest good list: the feed fetched this run, else the last one cached (multiplatform-settings, `SettingsDigitalCatalogCache`), else the bundled `DigitalGameCatalog`. The list screen shows what it has first, then refreshes. A feed that is malformed, a newer `version`, or has no valid game never replaces a good list.
  - The feed's section ids (`education`, `festive`) map to `DigitalSection` in `RemoteDigitalCatalog.kt`. A game in a section the app doesn't know is ignored, so a new section on the site needs an app release. Bump `SUPPORTED_FEED_VERSION` only together with the site's `GAMEBOX_FEED_VERSION`.
  - `KeepOfflineGamesFreshUseCase` refreshes the list before the offline copies, so a game added on the site also gets its offline copy (from its own `offline.json`) without an app release.
  - Icons load from the feed's `iconUrl` over the bundled icon. A game with no bundled icon shows a gamepad on the digital gradient until its icon loads.
  - The web build fetches the feed cross-origin. The site's `public/_headers` sends `Access-Control-Allow-Origin: *` on it. If the web app keeps the bundled list, check that first.
- **Reachability:** pedrovicente.pt and `*.github.io` were reachable from the cloud agent container when this repo was set up. Other sandboxes may block them. If yours does, work from the committed snapshots and say so in the PR.

## Build and verify

```bash
./scripts/setup-android-sdk.sh --maven-mirror   # fresh container: Android SDK + Maven Central mirror
python3 scripts/extract_games.py --check        # catalog JSON matches docs/source
python3 scripts/bundle_games.py --check         # bundled game copies match their offline.json
./gradlew ktlintCheck                           # style (ktlintFormat fixes most)
./gradlew :androidApp:lintDebug                 # Android Lint
./gradlew testAndroidHostTest                   # all unit tests (JVM)
./gradlew testAndroidHostTest koverVerify       # + coverage gate
./gradlew assembleDebug                         # Android debug APK
./gradlew assembleRelease && ./scripts/verify-obfuscation.sh   # R8 release + assertions
./gradlew :webApp:wasmJsBrowserDistribution     # web build → webApp/build/dist/wasmJs/productionExecutable
```

Play Store listing (text, graphics, screenshots, privacy policy, Play Console answers) lives in `store-listing/`; see its README. Regenerate the graphics with `store-listing/scripts/store_assets/build.sh` after a visible UI change.

To check UI changes without a device, use the skill `.claude/skills/check-web-ui`: serve the web build and screenshot it with Playwright (`scripts/web-screenshots.js`).

### What a cloud/sandboxed agent can and cannot check

- **Can (verified in the setup session):**
  - the catalog check
  - ktlint and Android Lint
  - all unit tests and Kover
  - `assembleDebug`, `assembleRelease` + obfuscation check
  - the wasm build, screenshotted in headless Chromium

  These need Google Maven, Maven Central (through the mirror), services.gradle.org and the Android SDK download. A container that blocks those can't build at all. Then the only thing you can check offline is `python3 scripts/extract_games.py --check`.
- **Cannot:**
  - anything iOS (Kotlin/Native Apple targets and Xcode need macOS)
  - running the Android app (no emulator)

  The **CI on the PR is the real build signal**. The `Build iOS` job is disabled for now (`if: false` in `.github/workflows/pr.yml`), so iOS isn't linked or run anywhere; the Compile Web job only type-checks the iOS sources (`:composeApp:compileKotlinIosSimulatorArm64` with `-Pkotlin.native.enableKlibsCrossCompilation=true`, on Linux). Say this in the PR's "Not run, and why".

## Gotchas

- **Name:** the app is **GameBox**, with package, Android application id and iOS bundle id `org.neteinstein.gamebox`. It was first called GatherBox (package `com.neteinstein.gatherbox`), and the GitHub repository was renamed from `neteinstein/GatherBox` to `neteinstein/GameBox`. Old clones and cloud checkouts may still sit in a `GatherBox/` folder, and GitHub redirects the old URL. Don't reintroduce the old name in code.
- **AGP 9 module split:** don't add `com.android.application` to a KMP module, or the KMP plugin to `androidApp`. KMP library modules configure Android inside `kotlin { android { … } }` (namespace, SDKs, `withHostTest {}`, `androidResources.enable`).
- **Version catalog only:** no version strings in any `build.gradle.kts`. Before bumping, check the new version supports every target (android, iosArm64, iosSimulatorArm64, wasmJs) and matches the Compose Multiplatform/lifecycle line. Koin comes in through its BOM. `composeApp` exports the BOM with `api(platform(...))` because `koin-core` is `api`. Without that, webApp fails with "Could not find io.insert-koin:koin-core:."
- **Compose resources:** every module with resources sets `generateResClass = always` and its own `packageOfResClass`. Without that, feature modules (which get `components-resources` transitively) generate no `Res`.
- **iOS Koin init name:** Kotlin/Native exports `initKoin()` as `doInitKoin()`, because Obj-C reserves `init*`. Default arguments aren't exported, which is why `InitKoin.kt` has a no-arg overload for Swift.
- **Hand-authored Xcode project:** `iosApp/iosApp.xcodeproj/project.pbxproj` was written by hand, not exported from Xcode, and there's no CocoaPods or xcodegen.
  - It's a single app target with a "Compile Kotlin Framework" Run Script phase that runs `./gradlew :composeApp:embedAndSignAppleFrameworkForXcode`.
  - `FRAMEWORK_SEARCH_PATHS` points at `composeApp/build/xcode-frameworks/$(CONFIGURATION)/$(SDK_NAME)`, and `OTHER_LDFLAGS` has `-framework ComposeApp` (a static framework).
  - Swift sources live in the *synchronized* folder `iosApp/iosApp`, so adding a file needs no pbxproj edit.
  - If you edit the pbxproj, keep object IDs unique 24-hex strings, and remember `x86_64` is excluded.
- **In-app language:** Settings stores an optional language override. `AppLanguageProvider` (composeApp) feeds it to the catalogs, and `ProvideAppLanguage` (`core/designsystem/locale`) makes `stringResource` follow it by swapping compose-resources' `internal` `LocalComposeEnvironment` (hence `@file:Suppress("INVISIBLE_REFERENCE")`). If a Compose Multiplatform bump breaks that file, re-check `ResourceEnvironment.kt` in that version's components-resources.
- **Web view per platform:** the web build draws games as an HTML `<iframe>` overlay above the Compose canvas (`drawsOwnChrome = true`), with its own close and "open in new tab" pills. Compose for web already maps **Esc to Back**, so don't add a key listener, or Back fires twice. Offline, the overlay isn't added, so the Compose error state with Retry stays visible.
- **Web Speech in the Android WebView:** Android's WebView has no working `speechSynthesis` or `SpeechRecognition`, which Chrome has. Without them Abecedário can't read letters aloud or hear them. `core/webview/.../SpeechPolyfill.kt` replaces both at document start, for the game's origin only, and `WebSpeechBridge` serves them with Android's TextToSpeech and SpeechRecognizer (androidx.webkit `addDocumentStartJavaScript` + `addWebMessageListener`). Abecedário asks for the microphone itself (getUserMedia) when a game that listens starts, and won't start without it. `MicrophoneChromeClient` (`GameWebView.android.kt`) answers that request with Android's RECORD_AUDIO prompt, for the game's origin and the microphone only. WebView denies such requests unless the app grants them, and it also needs `MODIFY_AUDIO_SETTINGS` to capture audio. The `<queries>` for `RecognitionService` and `TTS_SERVICE` in the manifest are what let Android 11+ find those services. iOS's WKWebView has both APIs itself and only needs the microphone and speech-recognition usage descriptions (`INFOPLIST_KEY_NS…UsageDescription` in the pbxproj), or iOS kills the app when it listens. The web build's iframe needs `microphone` in its `allow` list.
- **Offline game copies** ([docs/offline-games.md](docs/offline-games.md)): every digital game ships a copy in `composeResources/files/games/<id>/` with an `offline.json` (files + SHA-256). While in the foreground, `AppViewModel` runs `KeepOfflineGamesFreshUseCase`: it reads each game's `<playUrl>offline.json` and `OfflineGameRepositoryImpl` downloads changed files into `staging/`, verifies them and only then switches `current`. `GameWebView` opens the live site and falls back to the copy:
  - **Android** answers the game's **real origin** from the copy (`LocalCopyServer` in `shouldInterceptRequest`, plus a service worker client for games that installed one), so saved progress is shared with online play.
  - **iOS** can't intercept https, so it serves `gamebox-game://<id>/` through a `WKURLSchemeHandler` (separate origin, separate progress).
  - **Web** frames the bundled copy on GameBox's own origin, which the service worker precaches (it's in `precache.json`). That's why copies never include a game's `sw.js`: its `activate` would delete GameBox's caches on the shared origin. A 4 s no-cors probe picks live or copy.
  - A new digital game needs a bundled copy (`bundle_games.py import` or `fetch`), and its site should publish `offline.json` with `scripts/offline-manifest.mjs`. Settings lists each copy's `label` and `updated` through `OfflineGamesProvider` (bridged in composeApp).
- **`Dispatchers.IO` doesn't exist on wasm.** Use `Dispatchers.Default` in common code.
- **npm lock file:** the wasm build's npm dependencies (Skiko, Ktor, js-joda… pulled in by the Kotlin libraries) are pinned in the committed `kotlin-js-store/wasm/package-lock.json`. Every wasm build runs `kotlinWasmStorePackageLock`, which fails with "Lock file was changed" when the resolved packages no longer match it. That happens after a bump of Kotlin, Compose Multiplatform or another library with npm dependencies, Dependabot PRs included. Run `./gradlew kotlinWasmUpgradePackageLock` and commit the updated lock in the same PR. Don't put `kotlin-js-store/` back in `.gitignore`.
- **Safari 27.2 white page:** `webApp/webpack.config.d/skiko-no-tail-call.js` works around WebKit bug 329421 (JetBrains CMP-10986). In Safari 27.2, which every iPhone browser uses, an f32/f64 argument of 0 or 1 reaches Wasm as NaN once the JIT has optimised a JS function that tail-calls into Wasm. Skiko sends every Skia call through such a wrapper. Without the workaround, the app draws its first frames, then only Skiko's white clear. The plugin rewrites the wrappers in the emitted bundle so that the call is not a tail call. The build fails if it finds no wrappers, or if one is left. Playwright's WebKit (26.6) doesn't have the bug, so only a device on 27.2 can show it. Delete the file once the Safari versions in use have the WebKit fix. The same file is in neteinstein/BatchelorPartyBox.
- **Service worker and the HTTP cache:** `sw.js` must fetch the build's files with `cache: 'reload'` when it fills a new cache. On gamebox.pedrovicente.pt the `pedrovicente.pt` Cloudflare zone lets browsers keep `.js` files for 4 hours (the pages.dev address sends `max-age=0`), and `gamebox.js` keeps its name from build to build. A plain `cache.addAll()` would store the previous build's bundle in the new cache, and cache-first would then serve it until the next deploy. That is how phones kept the white-page bug after its fix had shipped.
- **System bars follow the app's theme, not the phone's:** Settings → Theme can differ from the device's dark mode. `App(onDarkThemeChange = …)` reports the theme it draws, and `MainActivity` re-calls `enableEdgeToEdge()` with `SystemBarStyle.auto { darkTheme }`. Plain `enableEdgeToEdge()` follows the device, which gives dark status-bar icons on the app's dark theme. iOS and web don't pass the hook.
- **Android 10 and 11 (minSdk 29):** two Android resources split at API 31, so Lint's `NewApi` stays quiet:
  - The system splash-screen attributes exist only from API 31. They live in `androidApp/src/main/res/values-v31/themes.xml`, on top of `Base.Theme.GameBox` (`values` / `values-night`). Below API 31 the starting window is the plain `windowBackground`.
  - Backups: Android 12+ reads `xml/data_extraction_rules.xml`, and Android 10 and 11 read `xml/backup_rules.xml` (`fullBackupContent`). Change both together.
- **R8:** the keep rules are minimal on purpose (see `androidApp/proguard-rules.pro`). `scripts/verify-obfuscation.sh` asserts app classes are renamed and the manifest classes and `@Serializable` serializers (catalog DTOs, nav routes) survive. Extend its lists when you add something reached by name.
- **Sandbox and CI Maven:** Maven Central can return 429/404 through the agent proxy. `scripts/setup-android-sdk.sh --maven-mirror` installs an init script that tries Google's mirror first. CI's `scripts/gradle-retry.sh` passes the same script with `--init-script` on its last attempt, because runners occasionally can't reach Central or the Plugin Portal for minutes ("Plugin org.jetbrains.kotlin.multiplatform … was not found"). Never commit the mirror into the build files.
- **Kover + AGP 9:** run the test tasks explicitly before `koverXmlReport`/`koverVerify`, as CI does.

## Commits and PRs

- Use Conventional Commits, e.g. `feat(inperson): …`, `fix(webview): …`, `docs(agents): …`, `ci: …`. The PR title is checked by `.github/workflows/pr-title.yml`.
- Fill in `.github/pull_request_template.md`. The **Test plan must state what couldn't be run and why.**
- CI/CD topology, secrets and signing are documented in [`CI_CD.md`](CI_CD.md).
