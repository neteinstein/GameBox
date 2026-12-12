# Screen games offline

The screen (digital) games are web games on their own sites. GameBox makes them playable without
internet by keeping a **copy of each game on the device**:

1. **A copy ships inside the app.** `scripts/bundle_games.py` puts each game's built site in
   `feature/digital/src/commonMain/composeResources/files/games/<id>/`, with an `offline.json`.
2. **The app keeps it up to date.** While the app is in the foreground and online, it reads each
   game's `<playUrl>offline.json` at launch, again when it comes back to the foreground (at most
   once an hour), and every minute while it's offline, so a returning connection is noticed. When
   the version changed, it downloads the new files, checks each one's SHA-256 and switches to the
   new copy only once it's complete. Files the device already has (same SHA-256) aren't downloaded
   again. No app release is needed for a game update.
3. **The game opens live, or from the copy.** Online, the player opens the game's site as before.
   When the site can't load (offline, DNS, server error), it opens the newest copy instead.

Settings → "Screen games offline" lists each game's copy: its version, when it was published and
whether it's the copy that came with the app or a downloaded update.

## Per platform

| | Where the downloaded copies live | How the copy is opened |
| --- | --- | --- |
| Android | `noBackupFilesDir/offline-games` (not backed up) | The WebView answers the game's **own address** from the copy (`shouldInterceptRequest`, and the service worker client for a game that installed one), so the game keeps the progress it saved online. |
| iOS | `Caches/offline-games` (not backed up; if iOS clears it, the bundled copy is used) | `WKURLSchemeHandler` serves `gamebox-game://<id>/`. That's another origin, so offline progress is kept apart from online progress. |
| Web | none: the copies are published with the site | The frame shows `composeResources/…/files/games/<id>/index.html` on GameBox's own site, which the service worker precaches. A no-cors probe (4 s) decides between live and copy. The web copies update with each GameBox web deploy. |

Downloaded copies are laid out as `<id>/current` (the active folder's name), `<id>/v-<hash>/` and
`<id>/staging/` (see `OfflineGameRepositoryImpl`). A version a game is playing from is never
deleted under it; older versions go at the next update.

## offline.json

Every copy, bundled or downloaded, carries one, and every game publishes one next to its
`index.html`:

```json
{
  "version": "6b8a3880c66306ef",
  "files": [
    { "path": "index.html", "size": 1234, "sha256": "…64 hex…" },
    { "path": "assets/index-mQtcGO3_.js", "size": 56789, "sha256": "…" }
  ],
  "label": "1.0.0 (46c1db2)",
  "updated": "2026-12-10T18:25:09Z"
}
```

- `version` (required): the first 16 hex digits of the SHA-256 of the lines `"<path> <sha256>"`,
  sorted by path and joined with `\n`. Same files, same version.
- `files` (required): every file the game needs, with its size in bytes and SHA-256. Paths are
  relative, use `/`, and only `A–Z a–z 0–9 . _ ~ @ + -`. `index.html` must be there. A copy never
  holds `offline.json` itself, `sw.js`, `_headers`, `_redirects`, dotfiles or `*.map`.
- `label` (optional): the version people know, shown in Settings.
- `updated` (optional): when this version was published (ISO-8601), shown in Settings.
- Other keys are ignored (the bundle script adds `source`).

Limits: 500 files, 20 MiB per file, 50 MiB in all.

### Publishing it from a game

Copy `scripts/offline-manifest.mjs` into the game's repository and run it as the **last** step
before the deploy, on the folder that gets deployed:

```yaml
- name: List the files for GameBox's offline copy
  run: node scripts/offline-manifest.mjs dist
```

Pensatempo, MathClash, Memory Clash, Abecedário and Desvio Fatal publish it. Halloween Minder (Mindera's
repository) doesn't yet; until it does, its copy updates only with GameBox releases.

## Refreshing the bundled copies

```bash
python3 scripts/bundle_games.py fetch                 # every game that publishes offline.json
python3 scripts/bundle_games.py import halloween-minder ../Halloween-Minder/dist \
    --label "1.0.0 (6991d20)" --updated 2026-11-02T21:42:34Z --source mindera/Halloween-Minder@6991d20
python3 scripts/bundle_games.py --check               # CI runs this
```

`fetch` downloads exactly what the live site publishes. `import` is for a game that doesn't publish
`offline.json`: build it (`npm ci && npm run build`) and import its `dist/`.
