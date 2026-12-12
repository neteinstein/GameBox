# Privacy Policy — GameBox

**Last updated: 2026-12-10**

GameBox (`org.neteinstein.gamebox`) is a catalogue of party games and a launcher for a few web
games. This policy covers the Android app (Google Play and GitHub Releases), the iOS app and the
web version.

## Data collection

GameBox does not collect, store or transmit any personal data. There is no account, no sign-in,
no analytics SDK, no crash-reporting SDK and no advertising SDK in the app.

The only things the app remembers are your **theme** (light, dark or system) and your **app
language** (automatic, English or Portuguese). They are stored on your device only (Android
SharedPreferences, iOS NSUserDefaults, or your browser's localStorage). On Android they are
included in your device's own backup and device-to-device transfer, which you control in your
system settings. The developer never receives them.

## Microphone and voice

Abecedário reads letters aloud and, in its "say the letter" mode, listens for the letter the
child says. In the apps this uses your device's own text-to-speech and speech-recognition
services (on Android, the system speech recognizer, usually Google's; on iOS, Apple's), and in
the web version your browser's. The game asks for the microphone when you start a game that
listens, and doesn't start without it. It doesn't record, store or send the audio: the device's speech service turns it into
text for the game, under that service's own privacy policy. You can turn the permission off at
any time in your system settings, and a grown-up can then check the answer instead.

## Network access

The 326 in-person games are bundled in the app and work offline. The digital games come with a
copy in the app too, so they also play offline. The app goes online only to:

- **Load game illustrations** from `www.pedrovicente.pt`, the site the games come from.
- **Run the digital games** (Abecedário, Desvio Fatal, MathClash, Memory Clash, Pensatempo, Halloween Minder)
  inside the app's web view. They are web pages on their own sites
  (`abecedario.pedrovicente.pt`, `desviofatal.pedrovicente.pt`, `mathclash.pedrovicente.pt`, `memoryclash.pedrovicente.pt`,
  `pensatempo.pedrovicente.pt` and `mindera.github.io`).
- **Keep the digital games' offline copies up to date.** While the app is open, it checks those
  same sites for a newer version of each game and downloads it to the device. The copies stay on
  the device and are deleted with the app.
- **Open links you tap** (original game videos, pedrovicente.pt) in your browser or
  the matching app.

These are ordinary web requests. Like any website, those servers may see your IP address and
device/browser details in their access logs. GameBox adds no identifiers and sends no usage data.
The policies of [GitHub](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement)
and the linked sites apply to what they serve.

## Third parties

GameBox does not share data with third parties, because it does not collect any.

## Children

GameBox does not knowingly collect data from anyone, including children, because it does not
collect data at all. A few in-person games are meant for adults or mention alcohol; the app's age
filter shows each game's recommended age.

## Your choices

Change the theme or language any time in Settings. Clearing the app's storage or uninstalling it
removes both preferences.

## Changes to this policy

Changes are published in this file, in the app's repository, with a new "Last updated" date.

## Contact

Questions: open an issue at <https://github.com/neteinstein/GameBox/issues>.
