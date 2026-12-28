---
name: refresh-game-catalog
description: Re-download the pedrovicente.pt game pages into docs/source/, regenerate the in-person catalog JSON with scripts/extract_games.py, and sync the digital games list. Use when the user asks to update, refresh or re-sync the games/content from pedrovicente.pt, or when a game is missing or outdated in the app.
---

# Refresh the game catalog from pedrovicente.pt

The app's game content is derived, verbatim, from four pages. Never type game content by hand.

## 1. Re-fetch the canonical snapshots

```bash
curl -sSL https://www.pedrovicente.pt/games       -o docs/source/games.en.html
curl -sSL https://www.pedrovicente.pt/pt/games    -o docs/source/games.pt.html
curl -sSL https://www.pedrovicente.pt/my-games    -o docs/source/my-games.en.html
curl -sSL https://www.pedrovicente.pt/pt/my-games -o docs/source/my-games.pt.html
```

If the host is unreachable from your sandbox, stop. Tell the user the snapshots couldn't be refreshed, and don't edit the JSON by hand.

Update the snapshot date in `docs/source/README.md`.

## 2. Regenerate the in-person catalog

```bash
python3 scripts/extract_games.py
python3 scripts/extract_games.py --check
```

The script asserts:
- 346 games per language in the source, all of which ship (`EXCLUDED_CATEGORIES` is empty — update
  `SOURCE_GAMES`/`EXCLUDED_GAMES` only if the site really gained or lost games, and say so). The
  adult/drinking games are no longer among them: since 2026-12 the site keeps them on its own
  page, <https://www.pedrovicente.pt/adult-games>, which this skill deliberately does not fetch,
  so they stay out of the app without being filtered
- the same ids and order in EN and PT
- the same optional fields present in both languages
- a title, group, age, duration, where, rules and an image for every game

If it fails on a new heading or label, map it in `SECTION_KEYS`/`FACT_KEYS`/`GOAL_HEADINGS`. Unknown headings already fall through to `extraSections`. Never drop content to make it pass.

Review `git diff --stat feature/inperson/src/commonMain/composeResources/files/`, and summarise added, removed and changed games for the user.

If a category was added, check that the UI copes: the category grid is data-driven, so usually nothing is needed.

## 3. Sync the digital games

The app fetches its digital games at runtime from `https://www.pedrovicente.pt/gamebox/digital-games.json` (see AGENTS.md, "Digital games feed"). A new game on the site reaches users without this step. Syncing only refreshes the **bundled fallback**, which a fresh install shows before its first successful fetch, and the icons drawn offline.

Open `docs/source/my-games.en.html` and `.pt.html`. In the sections "Educational Games"/"Jogos educativos" and "Festivity Games"/"Jogos festivos", compare each game's title, description (the paragraph under the title), web-version URL and GitHub link with `feature/digital/src/commonMain/kotlin/org/neteinstein/gamebox/feature/digital/data/DigitalGameCatalog.kt`. Copy changes verbatim.

For a new game (optional, since the feed already delivers it):
1. Download its icon from the page's `/_astro/<name>-icon.*.webp` into `feature/digital/src/commonMain/composeResources/drawable/icon_<key>.webp`.
2. Map the key in `ui/components/GameIcon.kt`.
3. Add it to the expected ids in `DigitalTest`.
4. Bundle its offline copy: `python3 scripts/bundle_games.py fetch <id>` if the game publishes `offline.json`, otherwise build it and `python3 scripts/bundle_games.py import <id> <its dist/>` (see `docs/offline-games.md`).

To refresh the offline copies of existing games (optional: the app also updates them by itself), run `python3 scripts/bundle_games.py fetch`.

Games under "In Concept" have no web build, so leave them out.

## 4. Verify

```bash
python3 scripts/bundle_games.py --check
./gradlew testAndroidHostTest ktlintCheck
```

Then commit as `feat(content): refresh catalog from pedrovicente.pt (<date>)`. Mention any games that changed in the PR summary.
