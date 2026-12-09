# GameBox launch video: plan

Made with [/brag](https://github.com/latent-spaces/brag) (`/brag-slim`).

**What it is:** one app with every game from pedrovicente.pt: 326 party games for the room you're in, and
5 web games to play together on one screen. Android, iOS and the web, in English and Portuguese.

**Who it's for:** whoever ends up running game night: parents at a family dinner, teachers, camp leaders, the
friend who said "let's play something".

**Angle:** the moment everyone has arrived and nobody knows what to play. GameBox is the box you open then.

**Hook (0–3 s):** "Everyone's here." / "So… what do we play?", with the app's own category emojis popping in
around the words.

**Highlights**
1. In person: Party games → the Outdoors filter (131 games) → scroll the real cards → 🎲 Surprise me →
   Volcanic Eruption → tick off its four materials.
2. Digital: Screen games → MathClash → a real two-player match on one phone, answers painting the board.
3. Everywhere: the web app on a desktop, the phone in English and light, the phone in Portuguese and dark.

**Punchline (20.5–24 s):** the icon, "Game night, sorted.", gamebox.pedrovicente.pt, "Google Play · Web".

**Tone:** `default`: punchy, playful, clean. Soft slides, things popping in on the beat.

**Visual identity:** the app's own design system (`core/designsystem`): Paper `#FFF8F1` and Ink `#1E1B2E`,
the in-person world Coral `#FF6B5A` → Tangerine `#FFA43A`, the digital world Indigo `#5B5BF7` → Teal
`#14C3B4`, Bricolage Grotesque for headings and Nunito for body (the app's bundled fonts), and the app icon.

**Real UI only:** every phone and desktop screen is the live web app (the same shared Compose UI as Android
and iOS), captured with `driver.mjs` at a 412×892 phone viewport. Nothing on them is mocked: the game
content is the public catalogue, and the MathClash match was played for real. No personal data appears.

**Music:** 120 BPM in C major (C G Am F). A beat is 0.5 s and a bar is 2 s. Every cut, tap and effect sits on
that grid.

## Storyboard (24 s, 1920×1080, 30 fps)

| # | Time | Scene | On screen |
|---|------|-------|-----------|
| 1 | 0.0–3.0 | Hook | "Everyone's here." (0.25), "So… what do we play?" (1.25). Ten emojis pop in on 8th notes from 0.5. |
| 2 | 3.0–6.5 | Reveal | On the drop the emojis fly into the app icon. The icon moves left as the phone rises with Home. "GameBox" / "Game night, sorted." / "One box, two big choices." |
| 3 | 6.5–12.5 | In person | Tap Party games (6.5), Outdoors (7.75), scroll the results (8.25–9.25), tap 🎲 Surprise me (9.5), tick four materials (10.5, 11, 11.5, 12). Left: IN PERSON, "326 party games for the room you're in." / "Filter by place, age or group size. Tick off materials as you gather them." |
| 4 | 12.5–17.5 | Digital | Back to Home, tap Screen games (12.75), scroll (13.5), Play MathClash (14.0), the match starts (14.75), answers on 8th notes from 15.0 to 16.5. Left: DIGITAL, "Or play together on one screen." / "5 web games to learn and play together. Right answers paint the board." |
| 5 | 17.5–20.5 | Everywhere | Desktop browser in the middle, the phone in English (light) on the left, in Portuguese (dark) on the right. "On Android, iOS and the web." / "English or Portuguese. Light or dark. Works offline." |
| 6 | 20.5–24.0 | Outro | Icon, "Game night, sorted.", gamebox.pedrovicente.pt, "Google Play · Web". |

**Share caption:** see `share-copy.txt`.

## Portuguese version

`brag-pt.mp4` has the same timeline and music, with Portuguese copy and the app's Portuguese screens
(`assets-pt/`). Its everywhere scene shows the phone in Portuguese (light) and in English (dark). The MathClash
frames are shared: the game is in Portuguese in both.

| Scene | Portuguese copy |
|-------|-----------------|
| Hook | "Já cá estão todos." / "E agora, jogamos a quê?" |
| Reveal | "Noite de jogos, resolvida." / "Uma caixa, duas grandes escolhas." |
| In person | PRESENCIAL, "326 jogos de grupo para a sala onde estás." / "Filtra por local, idade ou tamanho do grupo. Marca os materiais à medida que os juntas." |
| Digital | DIGITAL, "Ou joguem juntos num só ecrã." / "5 jogos web para aprender e jogar juntos. Acerta nas contas e pinta o tabuleiro." |
| Everywhere | "No Android, iOS e na web." / "Português ou inglês. Claro ou escuro. Funciona offline." |
| Outro | "Noite de jogos, resolvida." / gamebox.pedrovicente.pt / "Google Play · Web" |

## How it's built

Needs Node, ffmpeg, `uv` and a copy of Playwright with its Chromium.

1. `node docs/brag/driver.mjs en-US light` opens the web app in headless Chromium and takes commands over HTTP
   (`curl -s localhost:7788 -d '{"tap":[206,343],"wait":2500,"shot":"en-inperson"}'`). Run it with
   `PLAYWRIGHT=<path to node_modules/playwright>` if Playwright isn't installed globally. The screens in
   `assets/` and `assets-pt/` were captured this way (phone 412×892 at 2.5×, desktop 1440×900), then
   scaled down to JPEG. 🎲 Surprise me is random, so the English Volcanic Eruption screen was opened through the
   search box to match the Portuguese one.
2. `uv run --with numpy python docs/brag/music.py` writes `work/music.wav`.
3. `node docs/brag/render.mjs` renders `video.html` frame by frame (`render(t)` is a pure function of time)
   and muxes it with the music. `--pt` renders the Portuguese cut, and `--stills 3.2,8.1` writes stills only.
4. `docs/brag/finalize.sh brag|brag-pt` bakes the poster (t = 6 s) in as frame 0 and writes the MP4, the README GIF
   (English only, 640 px at 10 fps) and the 1280×720 MP4 + WebM that pedrovicente.pt/my-games plays (`work/web/`).
