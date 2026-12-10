# Testing instructions for Google Play

Play Console asks for two things this covers: **App content → App access** (what a reviewer needs
to reach every feature) and a checklist for the **internal testing** track before promoting a
build.

## 1. App content → App access

**Answer: "All functionality is available without special access."** GameBox has no login, no
account, no paywall and no region lock. Optional note for the reviewer:

> GameBox has no account. The Home screen has two choices: "Party games" (326 in-person games,
> bundled, work offline) and "Screen games" (web games that open online and also play offline, from a copy in the app).
> The gear at the top right opens Settings: theme (System/Light/Dark), app language
> (Automatic/English/Português) and About.

## 2. Internal testing checklist

Install the build from the internal track on at least one phone (Android 10/API 29 or newer, the
app's minSdk) and, if possible, a tablet. Run each step in English, then switch to Português in
Settings and spot-check again.

**Home**
- [ ] Opens to "Game night, sorted." with the two cards; counts read 326 and 4.
- [ ] The gear (top right) opens Settings; Back returns to Home.

**In person**
- [ ] The 8 categories show with their game counts.
- [ ] Search finds a game by name, by a material (e.g. "balloon") and by age.
- [ ] Each filter chip narrows the list; "Clear filters" resets it.
- [ ] "Surprise me" opens a random game; "Another game" replaces it.
- [ ] A game shows its illustration (online) or the emoji placeholder (airplane mode).
- [ ] Materials can be ticked; "Watch original video" opens Instagram/the browser.
- [ ] With airplane mode on, every category and game still opens.

**Digital**
- [ ] The four games are listed; each "Play" opens it full screen in the app.
- [ ] With airplane mode on, every game still opens and plays (from its copy on the device).
- [ ] Settings → "Screen games offline" lists each game's version and date; after a game update
      (and the app opened online), it says "Update downloaded to this device".
- [ ] Back (gesture or button) leaves the game.

**Settings**
- [ ] Theme: System follows the device's dark mode; Light and Dark force it, also after a restart.
- [ ] Language: Português switches the UI *and* the game texts; Automatic follows the device; the
      choice survives a restart.
- [ ] About shows "Version 1.0.<run>" and the pedrovicente.pt and Pedro Vicente links open the site.

**General**
- [ ] Rotation and resizing (split screen, tablet) keep the screen and its state.
- [ ] Nothing is hidden behind the status or navigation bar (edge to edge).
- [ ] No crash in Play Console → Android vitals after a session.
