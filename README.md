# GameBox

<p align="center">
  <a href="docs/brag/brag.mp4"><img src="docs/brag/brag.gif" alt="Launch video: everyone's here, so what do we play? GameBox filters the party games to the outdoor ones, rolls Surprise me and ticks off the materials, then plays a MathClash match on one phone, and runs on Android, iOS and the web" width="800"></a>
  <br><sub><a href="docs/brag/brag.mp4">Watch with sound (MP4, 24 s)</a> · Em português: <a href="docs/brag/brag-pt.mp4">vídeo</a> · Made with <a href="https://github.com/latent-spaces/brag">/brag</a>.</sub>
</p>

**Game night, sorted.** One box, two big choices:

- 🎈 **In person**: 326 party games for the room you're in, from [pedrovicente.pt/games](https://www.pedrovicente.pt/games). Search, filter by place, age, group size or materials, roll a 🎲 "surprise me", and tick off materials as you gather them. Works offline.
- 🎮 **Digital**: educational web games to play together on one screen: Abecedário, Desvio Fatal, MathClash, Memory Clash and Pensatempo, plus Halloween Minder, listed by age and then alphabetically. From [pedrovicente.pt/my-games](https://www.pedrovicente.pt/my-games). Online they open live; offline they play from a copy on the device, which the app keeps up to date by itself ([how](docs/offline-games.md)).

It runs on Android, iOS and the web ([gamebox-72s.pages.dev](https://gamebox-72s.pages.dev), an installable PWA), in English and Portuguese, in light and dark themes.

| Home | In person | Game | Digital | Playing |
| --- | --- | --- | --- | --- |
| ![](docs/screenshots/home-light.png) | ![](docs/screenshots/category.png) | ![](docs/screenshots/detail.png) | ![](docs/screenshots/digital-dark-pt.png) | ![](docs/screenshots/player-mathclash.png) |

## How it's built

Kotlin Multiplatform + Compose Multiplatform, MVVM with Koin, one module per feature. The in-person catalog is a JSON snapshot extracted from the site's own pages (`docs/source/`). The digital games run in a native web view on mobile and in an `<iframe>` overlay on the web.

- [`AGENTS.md`](AGENTS.md): stack, module layout, conventions, build commands, gotchas.
- [`CI_CD.md`](CI_CD.md): pipelines, secrets, signing status.

```bash
./gradlew testAndroidHostTest                 # unit tests
./gradlew :androidApp:installDebug            # Android
./gradlew :webApp:wasmJsBrowserDevelopmentRun # web, with live reload
open iosApp/iosApp.xcodeproj                  # iOS (macOS + Xcode)
```

Game content © Pedro Vicente ([pedrovicente.pt](https://www.pedrovicente.pt)). Fonts: Bricolage Grotesque and Nunito (SIL OFL 1.1, see `licenses/`).
