# CI/CD

GitHub Actions, modelled on the owner's standard KMP pipeline (neteinstein/Tempus-Remedium).
PR checks run as parallel jobs. A signed Android release comes from `main`, goes to GitHub Releases and Google Play, and the web build goes to Cloudflare Pages.

## Workflows

| Workflow | File | Trigger |
| --- | --- | --- |
| PR Checks | `.github/workflows/pr.yml` | PRs into `main` or `develop` (opened, synchronised, reopened). Superseded runs are cancelled. |
| PR title | `.github/workflows/pr-title.yml` | PRs (opened, edited, synchronised, reopened) |
| Release | `.github/workflows/release.yml` | Push to `main`; manual run (picks the Google Play track) |
| Deploy Web | `.github/workflows/deploy-web.yml` | Push to `main`; manual run. Builds every time; deploys to Cloudflare Pages once its two secrets are set. |
| Dependabot | `.github/dependabot.yml` | Weekly `gradle` and `github-actions` update PRs |

Every Gradle job uses Temurin JDK 21, `actions/setup-java` with the Gradle cache, and `gradle/actions/setup-gradle`. Gradle runs with `--no-daemon --stacktrace`.

In PR Checks, every Gradle step goes through `scripts/gradle-retry.sh`. It tries up to 3 times, waiting 30 s and then 60 s, and adds `--refresh-dependencies` on retries. The **last attempt also adds Google's mirror of Maven Central** (`scripts/sandbox/maven-mirror.init.gradle.kts`, passed with `--init-script`). Before each retry, the script prints the HTTP status of the Kotlin plugin marker on Maven Central, the Plugin Portal and the mirror. On PR #2, a runner couldn't reach Central or the Portal for over 90 s, which beat retries against the same sources. Downloads from Maven Central, the Plugin Portal and GitHub releases sometimes fail on a single runner (PR #1's first run lost Unit Tests to "Plugin org.jetbrains.kotlin.multiplatform … was not found" while six other jobs resolved it). A real compile or test failure fails all three attempts, so it still fails the job. Build iOS isn't wrapped: Gradle runs inside `xcodebuild` there.

Every `upload-artifact` step in PR Checks keeps its files for 7 days and has `continue-on-error: true`. The reports and builds are only for download, and a full Actions artifact storage quota (shared by the account's private repos) used to fail checks that had passed.

### PR Checks (parallel jobs)

| Job | Runner | What it runs | Artifacts |
| --- | --- | --- | --- |
| `Lint` | ubuntu | `python3 scripts/extract_games.py --check`, the Play upload script's unit tests, then `ktlintCheck` (with Compose rules), then `:androidApp:lintDebug` | `lint-reports` |
| `Compile Android` | ubuntu | `assembleDebug` | `debug-apk` |
| `Minified Release` | ubuntu | `assembleRelease` + `scripts/verify-obfuscation.sh` | `r8-mapping` |
| `Unit Tests` | ubuntu | `testAndroidHostTest`: every module's `commonTest` on the JVM | `unit-test-results`; summary comment "🧪 Unit Test Results" |
| `Compile Web` | ubuntu | `:webApp:wasmJsBrowserDistribution` | `web-dist` |
| `Build iOS` (**disabled for now**: `if: false` in `pr.yml`) | **macos** | `xcodebuild build` of `iosApp/iosApp.xcodeproj` (scheme `iosApp`) for the simulator, `CODE_SIGNING_ALLOWED=NO`. Its Run Script phase builds the Kotlin framework through Gradle. | — |
| `Code Coverage` | ubuntu | `testAndroidHostTest koverXmlReport koverHtmlReport koverLog koverVerify` (≥ 80 % lines, Compose UI excluded) | `coverage-reports`; uploaded to Codecov |

Notes:
- **Minified Release** exists because `assembleDebug` never runs R8, so a broken keep rule would otherwise only surface after merge. It's debug-signed, since PRs get no secrets.
- **Lint** fails if the bundled catalog JSON no longer matches `docs/source/*.html` (see AGENTS.md, "Source content").
- **Build iOS** is currently disabled (`if: false`), so nothing in CI compiles iOS. When enabled, it is the only job that compiles the `iosArm64`/`iosSimulatorArm64` code and the Swift entry point. Agent containers can't run it. The job caches `~/.konan`.

### PR title

The title must be a Conventional Commit: `type(scope)!: subject`, where the type is one of feat, fix, docs, style, refactor, perf, test, build, ci, chore or revert.

### Release (Android)

On every push to `main` (or a manual run):
1. It checks for the four signing secrets.
2. It re-runs `ktlintCheck testAndroidHostTest`, because a squash merge lands a commit PR Checks never built.
3. It builds `assembleRelease bundleRelease`, with `versionCode` = run number and `versionName` = `1.0.<run>`. With the secrets, it decodes the keystore and signs with the upload key. **Without them, it falls back to debug signing** (androidApp/build.gradle.kts).
4. It runs `verify-obfuscation.sh`.
5. It creates a GitHub Release `v1.0.<run>` with the APK, the AAB and the R8 `mapping.txt`. A debug-signed build is marked as a **pre-release** and says so in its notes: fine to sideload for testing, not for Google Play. Re-running the same run refreshes the assets instead of failing.
6. If the build is signed **and** `PLAY_STORE_SERVICE_ACCOUNT_JSON` is set, it uploads the `.aab` to Google Play with `.github/scripts/play_publish.py` (the uploader from neteinstein/sms-redirect): the **internal** track on a push to `main`, or the track chosen when the workflow is run by hand (Actions → Release → Run workflow → `internal`/`alpha`/`beta`/`production`). A manual run is a new run number, so a new `versionCode` and a new GitHub Release too. Debug-signed builds are never uploaded; a missing key skips the upload with a notice. The script commits the Play edit and, when Play rejects the `changesNotSentForReview` setting, retries with the other one; while the app is still a draft in Play Console it creates a draft release. Errors only Play Console can fix (versionCode already used, missing permission, app not created/first upload not done) are explained in the job log.

### Deploy Web

On every push to `main` (or a manual run), it builds the wasm distribution and uploads it to the Cloudflare Pages project **`gamebox`** (free plan) with `cloudflare/wrangler-action` (`wrangler pages deploy`, direct upload, production branch `main`). The site is <https://gamebox-72s.pages.dev>. Without `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` it skips the deploy with a notice instead of failing. After the deploy it also keeps the build as the `web-dist` artifact for 7 days; that upload can't fail the job, so a full Actions artifact quota no longer blocks a deploy.

One-time setup (already done for the project itself; `cf pages create --name gamebox --production-branch main`):
1. Cloudflare dashboard → My Profile → API Tokens → Create token → *Custom*, permission **Account → Cloudflare Pages → Edit**, scoped to your account.
2. GitHub → Settings → Secrets and variables → Actions: add `CLOUDFLARE_API_TOKEN` (that token) and `CLOUDFLARE_ACCOUNT_ID` (the dashboard's account ID).

The site is a PWA: the service worker precaches the build (`precache.json` is written by `webApp/build.gradle.kts`), so it opens offline once installed. The digital games' copies (`composeResources/…/files/games/`) are part of the build, so they play offline too; they update with each deploy (see `docs/offline-games.md`).

## Secrets and variables

| Name | Kind | Used by | Purpose |
| --- | --- | --- | --- |
| `KEYSTORE_BASE64` | secret | release.yml | Upload keystore, base64 (`base64 -w0 release.jks`) |
| `KEYSTORE_PASSWORD` | secret | release.yml | Keystore password |
| `KEY_ALIAS` | secret | release.yml | Key alias |
| `KEY_PASSWORD` | secret | release.yml | Key password |
| `PLAY_STORE_SERVICE_ACCOUNT_JSON` | secret | release.yml | Full JSON key of a Google Cloud service account invited in Play Console (Users and permissions) with release permissions for `org.neteinstein.gamebox`. Without it, the Play upload is skipped. |
| `CLOUDFLARE_API_TOKEN` | secret | deploy-web.yml | API token with *Cloudflare Pages: Edit*. Without it, the web deploy is skipped. |
| `CLOUDFLARE_ACCOUNT_ID` | secret | deploy-web.yml | Cloudflare account ID that owns the `gamebox` Pages project |
| `CODECOV_TOKEN` | secret (optional) | pr.yml | Codecov upload; the job doesn't fail without it |

**Platform secret files.** The app uses no Firebase or other config files today. `.gitignore` already ignores `google-services.json` and `GoogleService-Info.plist`. If one is added:
1. Commit a placeholder next to it as `*.ci` (e.g. `androidApp/google-services.json.ci`, with fake ids). `!**/*.ci` keeps it tracked.
2. Have each CI job that builds copy it into place before Gradle runs, for build validation only. There's a commented hint in pr.yml's Compile job.
3. Have release.yml write the real file from a secret instead.

## Signing status per platform

| Platform | Status |
| --- | --- |
| Android | Release signing is ready but **inactive until the four secrets are set**; until then each push to `main` publishes a debug-signed pre-release. Locally and on PRs, `assembleRelease` falls back to debug signing (androidApp/build.gradle.kts). Signed builds are uploaded to Google Play automatically (internal track on every push to `main`), once `PLAY_STORE_SERVICE_ACCOUNT_JSON` is set. Google requires the very first bundle to be uploaded by hand. |
| iOS | **Unsigned.** CI builds for the simulator only. `iosApp/Configuration/Config.xcconfig` has an empty `TEAM_ID`. App Store signing and TestFlight upload aren't set up (they'd need an Apple Developer team, a certificate and a provisioning profile as secrets). |
| Web | No signing. Deployed to Cloudflare Pages (<https://gamebox-72s.pages.dev>) on every push to `main` once the Cloudflare secrets are set. |
