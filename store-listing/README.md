# Play Store listing assets

Everything needed to publish `org.neteinstein.gamebox` on Google Play: the **Main store listing**
(text, icon, feature graphic, screenshots), the **App content** forms (privacy policy, data safety,
app access, content rating, target audience) and the release steps.

## What's here

```
store-listing/
├── text/
│   ├── en-US/   title.txt, short_description.txt, full_description.txt, release_notes.txt
│   └── pt-PT/   same four files, in European Portuguese (matches the app's values-pt strings)
├── graphics/
│   ├── icon-512.png                        512x512 hi-res icon (32-bit PNG)
│   ├── en-US/feature-graphic-1024x500.png  feature graphic
│   └── pt-PT/feature-graphic-1024x500.png
├── screenshots/
│   ├── en-US/
│   │   ├── phone/            6 screenshots, 1080x1920
│   │   ├── sevenInchTablet/  same 6, 1920x1080
│   │   └── tenInchTablet/    same 6, 2560x1440
│   └── pt-PT/                same layout, Portuguese app and captions
├── scripts/store_assets/build.sh   regenerates graphics/ and screenshots/ from the real app
├── privacy-policy.md               the privacy policy (its URL goes in Play Console)
├── data-safety.md                  cheat-sheet for the Data safety questionnaire
└── testing-instructions.md         App access answer + internal-track QA checklist
```

## Text fields

| Play Console field | File | Limit | Length (en-US / pt-PT) |
|---|---|---|---|
| App name | `text/<locale>/title.txt` | 30 | 27 / 23 |
| Short description | `text/<locale>/short_description.txt` | 80 | 72 / 77 |
| Full description | `text/<locale>/full_description.txt` | 4000 | 2915 / 3103 |
| Release notes ("What's new") | `text/<locale>/release_notes.txt` | 500 | 178 / 177 |

Paste each file verbatim into the field for that locale. Add **pt-PT** under *Store presence →
Main store listing → Manage translations*. The store title is "GameBox: Family Party Games" ("GameBox:
Jogos de Grupo"); the name on the device stays "GameBox", which Play allows.

The category names and the digital games' descriptions are taken from the app's catalog, which
comes from pedrovicente.pt. Keep them in sync if the catalog changes.

Re-check lengths after editing:

```bash
cd store-listing && python3 -c "
import pathlib
limits = {'title.txt': 30, 'short_description.txt': 80, 'full_description.txt': 4000, 'release_notes.txt': 500}
for d in sorted(pathlib.Path('text').iterdir()):
    for name, limit in limits.items():
        n = len((d / name).read_text(encoding='utf-8').rstrip('\n'))
        print(f'{d.name}/{name}: {n}/{limit}', 'OK' if n <= limit else 'OVER!')
"
```

## Graphics and screenshots

All are ready to upload as they are, and meet Play's requirements:
- **Icon:** 512x512, 32-bit PNG. The real launcher icon
  (`androidApp/src/main/res/drawable/ic_launcher_{background,foreground}.xml`, path for path),
  full bleed: Play applies its own mask.
- **Feature graphic:** 1024x500, 24-bit PNG, one per locale.
- **Phone screenshots:** 1080x1920 (9:16), 24-bit PNG, 6 per locale (Play needs 2 to 8).
- **Tablet screenshots:** 1920x1080 for the **7-inch** slot and 2560x1440 for the **10-inch**
  slot, under "Large screens". Optional, but the app has no screen-size restriction in its
  manifest, so tablets can install it.

Upload in this order:

| # | File | Headline (en-US) | Screen |
|---|---|---|---|
| 1 | `01-home.png` | Game night, sorted. | Home |
| 2 | `02-categories.png` | A game for every room | In person: categories |
| 3 | `03-filters.png` | Filter by place, age and group | A category with the filter chips |
| 4 | `04-detail.png` | Rules, step by step | A game's detail |
| 5 | `05-digital.png` | Learn and play on one screen | Digital games |
| 6 | `06-settings.png` | Light or dark, English or Portuguese | Settings, dark theme |

**How they are made.** The app screens are **real captures** of the shared Compose UI, through
the web build (the same code Android runs): `capture.js` drives it in headless Chromium in each
locale. `store.html` frames each capture with a headline in the app's fonts (Bricolage Grotesque,
Nunito) and world colours, and `render.js` renders every size. To change copy or layout, edit
`store.html`, then:

```bash
store-listing/scripts/store_assets/build.sh                   # rebuild the web app, recapture, render everything
store-listing/scripts/store_assets/build.sh --skip-capture    # re-render from the last captures (raw/, git-ignored)
store-listing/scripts/store_assets/build.sh --skip-capture --only 04-detail
```

`build.sh` needs the Gradle build (see `AGENTS.md`), Node with Playwright (Chromium) and Python 3
with Pillow. The captures click proportional coordinates (Compose draws into a canvas); if a
screen's layout changes, adjust them in `capture.js`.

There is no promo video. The **Video** field is optional and takes a YouTube URL.

## Play Console fields not covered by a file

| Field | Suggested answer |
|---|---|
| App or game | **App** (it is a catalogue of games plus a launcher, not a game itself) |
| Category | **Entertainment** |
| Tags | Party games, Family, Board & party, Education |
| Privacy policy URL | `https://github.com/neteinstein/GameBox/blob/main/store-listing/privacy-policy.md` |
| Website | `https://github.com/neteinstein/GameBox` |
| Contact email | Required by Play. Use a dedicated address, not a personal one; it is shown publicly. |
| Ads | **No, my app does not contain ads.** |
| App access | All functionality available without special access (see `testing-instructions.md`) |
| Data safety | See `data-safety.md`: no data collected or shared |
| Government app / Financial features / Health | No / None / No |

### Content rating (IARC questionnaire)

Answer honestly for the content the app shows. Points that matter:
- A few games **reference alcohol** (drinking games, "shots"), and some mention kissing. (The
  source's Bachelor Parties category is excluded from the app.) Declare *references to alcohol*.
  Expect a rating around PEGI 12 / Teen rather than Everyone.
- No violence, no gambling, no user-generated content, no chat, no purchases.
- The digital games load web pages in a WebView. They are fixed, known pages (not open web
  browsing), so answer *No* to "unrestricted internet access".

### Target audience and content

Pick **13 and over** (or 18+ to be safe), and do **not** include children under 13. The app shows
adult party games and loads third-party web content, and opting into the under-13 groups would put
it under the Families policy (certified SDKs, teacher-approved content, stricter review).

## Publishing steps

1. **Signing:** set the four release secrets (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`,
   `KEY_PASSWORD`, see [`CI_CD.md`](../CI_CD.md)). Without them, `release.yml` publishes a
   **debug-signed** pre-release that Play rejects. Enrol in **Play App Signing** and register the
   upload key.
2. **Build:** every push to `main` creates a GitHub Release `v1.0.<run>` with the signed `.aab`
   and the R8 `mapping.txt`, and uploads the `.aab` to Play's **internal** track (see
   [`CI_CD.md`](../CI_CD.md), Release step 6).
3. **Create the app** in Play Console (`org.neteinstein.gamebox`, App, Free).
4. **Store listing:** paste `text/`, upload `graphics/` and `screenshots/` for en-US and pt-PT.
5. **App content:** privacy policy URL, ads, app access, content rating, target audience, data
   safety (this folder covers each one).
6. **Release:** upload the `.aab` to the **Internal testing** track, upload `mapping.txt` under
   *App bundle explorer → Downloads → ReTrace mapping file*, add testers, and run
   `testing-instructions.md`. Then promote to closed/open testing and production. New personal
   developer accounts must run a **closed test with at least 12 testers for 14 days** before
   production access.

After the first manual upload, `release.yml` uploads every signed build to the internal track
by itself (secret `PLAY_STORE_SERVICE_ACCOUNT_JSON`). To send a build to another track, run the
**Release** workflow by hand and pick `alpha`, `beta` or `production`, or promote it in Play
Console. The R8 `mapping.txt` still goes up by hand.
