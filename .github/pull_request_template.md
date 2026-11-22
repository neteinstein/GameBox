## Summary

<!-- What does this change do, and why? One or two sentences. -->

## Changes

<!-- Notable changes, grouped by module (core/*, feature/*, composeApp, androidApp, webApp, iosApp, CI, docs). -->

-

## Test plan

<!-- What you ran and what it showed. -->

- [ ] `python3 scripts/extract_games.py --check` (catalog JSON matches docs/source)
- [ ] `./gradlew ktlintCheck :androidApp:lintDebug`
- [ ] `./gradlew testAndroidHostTest` (new domain/data code arrives with tests)
- [ ] `./gradlew assembleDebug :webApp:wasmJsBrowserDistribution`
- [ ] Release-affecting changes: `./gradlew assembleRelease && ./scripts/verify-obfuscation.sh`
- [ ] UI changes: checked in light **and** dark theme, EN **and** PT, phone and wide widths
- [ ] No hardcoded user-visible strings (all in `composeResources`), no secrets committed

**Not run, and why:**
<!-- Required. State every check above you could NOT run and the reason, e.g.
     "iOS build: no macOS/Xcode in the agent container — relying on the Build iOS CI job",
     "no emulator: Android UI checked only through the web build". Write "nothing" if all ran. -->

## Risk

<!-- What could break (catalog content, navigation, web view, signing)? How would we notice, and how do we roll back? -->
