# Source content (canonical)

These files are **snapshots of the pages the app's content comes from**. They are the single source of truth: don't edit them by hand, and don't add content to the app that isn't in them.

| File | Fetched from | Used by |
| --- | --- | --- |
| `games.en.html` | https://www.pedrovicente.pt/games | `scripts/extract_games.py` → `feature/inperson/src/commonMain/composeResources/files/games.en.json` |
| `games.pt.html` | https://www.pedrovicente.pt/pt/games | → `games.pt.json` |
| `my-games.en.html` | https://www.pedrovicente.pt/my-games | `feature/digital/.../data/DigitalGameCatalog.kt` (copied by hand: "Educational Games" + "Festivity Games") |
| `my-games.pt.html` | https://www.pedrovicente.pt/pt/my-games | same, Portuguese descriptions |

Snapshot date: 2026-11-22. To refresh, follow `.claude/skills/refresh-game-catalog/SKILL.md`.
