# MuslimSalat Display

A free prayer times screen for the mosque TV. It shows today's adhan and iqamah times, a countdown to the next adhan and
iqamah, Jumu'ah, the Hijri date and, in Ramadan, Suhoor and Iftar. It runs on an Android TV box, a Fire TV stick, a
Chromecast with Google TV, a smart TV's browser or a small computer in kiosk mode, keeps going without the internet, and
speaks 39 languages.

**Open it:** https://muslimsalat.github.io/muslimsalat-display/ · **Demo (no key needed):**
https://muslimsalat.github.io/muslimsalat-display/#demo=1 · **Ramadan demo:**
https://muslimsalat.github.io/muslimsalat-display/#demo=ramadan

![The astrolabe design at 1920×1080](docs/screenshots/astrolabe-1080p.png)

| Light | Plain dark | Arabic, Ramadan |
|---|---|---|
| ![Light design](docs/screenshots/light-1080p.png) | ![Plain dark design](docs/screenshots/dark-1080p.png) | ![Arabic, right to left, in Ramadan](docs/screenshots/ramadan-arabic.png) |

| Iqamah countdown | At the iqamah | Setup (TV remote) | Portrait |
|---|---|---|---|
| ![Full-screen countdown](docs/screenshots/countdown.png) | ![Phones-off reminder](docs/screenshots/iqamah.png) | ![Setup screen](docs/screenshots/setup.png) | ![Portrait screen in Ramadan](docs/screenshots/portrait-ramadan.png) |

## What it does

- **Today's times from the local mosque.** With no method chosen, muslimsalat.com uses the place's own mosque timetable
  (London → Regent's Park Mosque, Manchester → Manchester Central Mosque, …) or else the country's usual method. The
  screen always says whose times these are ("Times: Manchester Central Mosque").
- **Adhan and iqamah** for Fajr, Dhuhr, Asr, Maghrib and Isha, plus Sunrise. Iqamah per prayer: minutes after the
  adhan, a fixed time, or none; optional rounding up to 5, 10 or 15 minutes. A fixed time that falls before the adhan
  (as the seasons move) is replaced by the adhan plus the minutes, so the screen never shows an iqamah before its adhan.
- **The next thing to happen is the hero:** "Asr adhan in 12:31", then "Asr iqamah in 04:10" between the adhan and the
  iqamah. The current prayer is gold, past ones are dimmed.
- **Full-screen countdown** in the last 1–5 minutes before the iqamah (default 1), readable from the back of the hall.
- **At the iqamah:** a full-screen reminder to switch off phones and straighten the rows (with استووا واعتدلوا), then the
  screen dims while the prayer is on (default 10 minutes; off, 5–30).
- **Jumu'ah:** up to three jama'at times. On Fridays they replace Dhuhr in the table and the countdown runs to each in
  turn; on other days they show in the footer.
- **Hijri date** from muslimsalat.com, with a −2…+2 day adjustment for local moon sighting.
- **Ramadan** turns on by itself from the Maghrib before the first fast: the day of Ramadan, when Suhoor ends (and
  Imsak where the timetable has a separate one) and Iftar. Can be forced on or off.
- **Announcements:** text and picture slides in the footer, cross-fading; optionally full screen every 5–60 minutes,
  never within 5 minutes of an adhan or iqamah.
- **Three designs:** the astrolabe (dark, the MuslimSalat brand: a brass astrolabe whose rete turns with the day, a
  24-hour ring with each prayer and the daylight arc), light, and plain dark. Landscape and portrait, and a TV mounted
  on its side without the box rotating the picture.
- **1080p and 4K alike:** the screen is laid out on a 1920×1080 (or 1080×1920) canvas and scaled, so text stays sharp and
  nothing moves between sizes.
- **39 languages** with right-to-left layout for Arabic, Urdu, Persian, Pashto, Kurdish, Punjabi (Shahmukhi) and Sindhi,
  native digits where the language has them, and the Arabic prayer names alongside other languages (switchable).
- **Offline:** after the first load the page itself comes from the device (service worker), and the month's timetable
  (and next month's from the 15th) is kept on the device. A network failure never blanks the screen; the screen only
  says "Saved times have run out" if it has been offline past the end of what it holds. It never guesses a time.
- **Built for a remote:** OK (or Menu) opens setup; arrows move between fields; left/right change a choice; Back closes.
  An optional PIN keeps curious fingers out. A mouse gets a gear button in the corner.
- Optional beep at each adhan and iqamah (off by default: the mosque has its own adhan).
- Keeps the TV awake (Wake Lock in the browser, a keep-screen-on flag in the Android TV app) and reloads itself once a
  day at a quiet moment, so it can run for months.

## Set up a screen

### 1. Get the mosque's key

Each mosque uses its own free MuslimSalat key, the same kind the [WordPress plugin](https://wordpress.org/plugins/muslimsalat-prayer-times/)
uses: **https://docs.globalquran.com/keys?for=salat**. Make it a MuslimSalat key. If you limit it to websites, add
`muslimsalat.github.io` (or your own domain, if you host the page yourself) and, for the Android TV app,
`appassets.androidplatform.net`.

### 2. Set it up — on the TV, or once on a laptop

**On the TV:** open the screen, press **OK** on the remote (or **Menu**), fill in the place and key, and choose
**Save and show**. Everything else has sensible defaults.

**On a laptop, then the TV:** open https://muslimsalat.github.io/muslimsalat-display/ on a computer, click the gear
(move the mouse), set everything up, and copy the link under **Use this setup on another screen**. Open that link on
the TV (or several TVs) and it is set up the same. The link holds the key, so share it only with the mosque's team.
You can also write a link by hand:

```
https://muslimsalat.github.io/muslimsalat-display/#place=Leeds&key=YOUR_KEY&name=Leeds%20Grand%20Mosque&iq=20,15,15,7,15&jumuah=13:15,14:00
```

| Parameter | Meaning | Example |
|---|---|---|
| `place` | City, or `latitude,longitude` of the mosque | `place=Leeds`, `place=53.80,-1.55` |
| `key` | The mosque's MuslimSalat key | |
| `name` | Mosque name at the top | `name=Masjid%20an-Noor` |
| `iq` | Iqamah for Fajr, Dhuhr, Asr, Maghrib, Isha: minutes after adhan, `HH:MM` fixed (`~N` = minutes to use if that is before the adhan), or `-` for none | `iq=06:30~20,15,15,7,-` |
| `round` | Round "minutes after" iqamahs up to 5, 10 or 15 | `round=5` |
| `jumuah` | Up to three Jumu'ah times | `jumuah=13:15,14:00` |
| `method`, `asr` | Only if the mosque wants something other than its local timetable: a method id from [/api/methods.json](https://muslimsalat.com/api/methods.json); `asr=hanafi` or `shafi` | `method=isna` |
| `lang` | Language code (see `web/i18n/index.json`); empty follows the device | `lang=ar` |
| `arabic` | Arabic prayer names alongside: `1`/`0` | |
| `digits` | `w` 0-9 or `n` the language's own | |
| `clock` | `12`, `12ampm` or `24` | |
| `theme` | `astrolabe`, `light`, `dark` | |
| `orient` | `auto`, or `right`/`left` for a TV turned on its side | |
| `ann` | Announcements: an empty line between them; the first line is the heading; a picture's web address shows the picture | `ann=Eid%20prayer%0ASaturday%208am` |
| `slide`, `full` | Seconds per announcement; full-screen announcements every N minutes (0 = never) | `slide=12&full=15` |
| `ram`, `hadj` | Ramadan box `auto`/`on`/`off`; Hijri adjustment −2…2 | |
| `count`, `phones`, `dim`, `beep` | Countdown seconds before iqamah (0 = off); phones reminder `1`/`0`; dim minutes; beep `1`/`0` | `count=120&dim=8` |
| `pin` | Setup PIN | |
| `demo` | `1` or `ramadan`: sample London times, no key | |

A link is a whole setup: what it leaves out goes back to the default. The screen applies a link once and then takes it
out of the address bar; opening the same link again (a kiosk's start page) does not undo changes made on the TV since.

### 3. Put it on the TV

| Device | How |
|---|---|
| **Android TV, Google TV, Chromecast with Google TV** | Install **MuslimSalat Display** from Google Play when it is listed, or sideload the APK (below). It opens full screen, keeps the TV awake and starts again after a power cut on boxes that allow it. |
| **Amazon Fire TV stick / cube** | Install from the Amazon Appstore when listed, or sideload the APK with the **Downloader** app. Or open the link in the **Silk** browser and choose full screen. |
| **Raspberry Pi or a mini PC** | Start Chromium in kiosk mode at boot: `chromium-browser --kiosk --noerrdialogs --disable-session-crashed-bubble --autoplay-policy=no-user-gesture-required "https://muslimsalat.github.io/muslimsalat-display/#place=...&key=..."` |
| **Smart TV browser** (Samsung, LG, …) | Open the link and go full screen. Most TV browsers are recent enough; some turn the screen off after a while, which only an app or a stick avoids. |
| **Windows PC** | `msedge --kiosk "https://…" --edge-kiosk-type=fullscreen` |

Turn off the TV's own screen saver and sleep timer.

#### Sideload the Android TV app

The built APK is attached to each [GitHub release](https://github.com/MuslimSalat/muslimsalat-display/releases)
(`muslimsalat-display.apk`), or build it (below).

- **Fire TV:** Settings → My Fire TV → Developer options → *Install unknown apps* → allow **Downloader**. In Downloader
  enter the release APK's address, install, open.
- **Android TV / Google TV:** Settings → System → About → click *Android TV OS build* seven times to enable developer
  options; turn on *USB debugging* / *network debugging*; then from a computer on the same network:
  `adb connect TV_IP:5555` and `adb install muslimsalat-display.apk`. Or allow *Install unknown apps* for a file manager
  and open the APK from a USB stick.

On the box, the app's **Menu** button opens setup, and **Back** twice leaves the app.

## Deploy the page

The page is plain static files in `web/` — no server code, no build step. It is published with GitHub Pages from this
repository (the workflow in `.github/workflows/pages.yml` publishes `web/` on every push to `main`).

To host it elsewhere (your own domain, Netlify, Cloudflare Pages, any web server): copy the contents of `web/` to the
site's root or a folder, served over HTTPS (service workers need it). Nothing else is needed. If you change any file in
`web/`, run `node tools/build-sw.mjs` so screens pick up the new version (they update at their next reload).

## How the data is fetched

Exactly as [apps/SPEC.md section 2](https://muslimsalat.com/api/) describes for MuslimSalat apps:

- `GET https://muslimsalat.com/{place}/monthly.json?date=YYYY-MM-01&ramadan=1` with the key in the `X-API-Key` header.
  `ramadan=1` adds `imsak` and `iftar`. From the 15th the next month is fetched too.
- **No `method` and no `asr` are sent unless chosen in setup**, so the server uses the local mosque's timetable. The
  screen shows `prayer_method_name` as "Times: …" and does not store or resend the server's choice.
- Times are wall-clock times in the place's `timezone_name` and are converted with that zone, never the device's (a
  TV box set to the wrong zone still shows the right times, and DST changes are handled).
- Refreshed every 6 hours and whenever fewer than 10 days are saved; failures retry every 5 minutes and never remove
  saved times.
- The key check in setup calls `GET /v1/key/check` (200 good, 401 unknown, 403 refused) like the WordPress plugin.
- The place search in setup calls `daily.json` and shows "Leeds, UK. Times: …" to confirm.
- Demo mode loads two bundled London months (`web/data/`, fetched from the API on 11 Dec 2026) laid over today's dates.

## Research: what mosques use (11 Dec 2026)

| Product | What it is | Notes |
|---|---|---|
| [Masjidbox Screens](https://masjidbox.com/screens) | Paid digital signage for mosque TVs | Free tier (1 playlist, 5 slides); Silver about €29 a month. Prayer and iqamah times from a method or an uploaded timetable, Athan/Iqamah alerts, countdown to the next prayer, a show/hide iqamah countdown banner, announcement and event slides, offline running. |
| [Masjidal](https://masjidal.com) — Al-Iqamah | Cloud bulletin board for the masjid, plus Masjidal athan clocks (about $190–600) | The mosque keeps its iqamah times on Masjidal; the free plan has the iqamah countdown, paid plans a full-screen countdown in the last minute. Needs the internet. |
| [Mawaqit](https://mawaqit.net) | Free (donation-funded) mosque platform with an Android TV app | Iqamah per prayer with a countdown, visual and sound signals at adhan and iqamah, reminders and du'as between adhan and iqamah, screen off during prayer and the Friday khutbah, remote control from a phone. |
| [MosqueOS Mosque-Prayer-Display-Screen](https://github.com/MosqueOS/Mosque-Prayer-Display-Screen) | Open source (TypeScript) PWA | Offline-capable in a browser, dims during the congregational prayer (default 13 minutes), slider of upcoming days, Raspberry Pi kiosk instructions. |
| [Mosque Screens](https://www.producthunt.com/products/mosque-screens) (East London Mosque) | Open source web screen | Times kept in a Google Sheet, hosted on Netlify. |

**What mosques expect**, and what this screen does about it:

| Expected | Here |
|---|---|
| Iqamah offsets or fixed iqamah per prayer | Both, plus rounding and a safe fallback when a fixed time falls before the adhan |
| Phones-off reminder at iqamah | Full screen at the iqamah, with "straighten the rows" and استووا واعتدلوا |
| Announcement slides | Text and picture slides, in the footer or full screen on a timer |
| Full-screen countdown | Before each iqamah (and each Jumu'ah), 1–5 minutes |
| Offline after the first load | Service worker for the page; the month (and next) saved on the device; the Android TV app has the page inside it |
| Landscape and portrait | Both, plus rotation for a TV mounted on its side |
| 1080p and 4K | One canvas scaled to the screen; tested at 1920×1080 and 3840×2160 |
| Readable from the back of a hall | Times 66 px on a 1080 canvas (132 px at 4K), countdown up to 420 px, high contrast in every design |
| Arabic and RTL | 39 languages, RTL layout, native digits, Arabic prayer names |
| Dim/blank during prayer | Dims for a set time after each iqamah |

**Chosen differently from the paid products:** no account or admin dashboard (the setup lives on the screen or in a
link, so there is nothing to sign up for and nothing to break when a server is down); times come from the local
mosque's own timetable through muslimsalat.com rather than a method chosen by whoever set the screen up; and it is free
and open source. Not done yet: a remote dashboard to change many screens at once, an iqamah timetable that changes by
date range (today: fixed times you update), and Qur'an/hadith slides between prayers.

## Develop

```
python3 tools/serve.py 8765          # http://127.0.0.1:8765/ with caching off
node --test test/core.test.mjs       # unit tests: time parsing, zones and DST, iqamah rules, phases, Ramadan, links
node test/offline-check.mjs          # loads in headless Chrome, cuts the network and the server, reloads, checks times
node tools/build-i18n.mjs            # rebuilds web/i18n/ from tools/plugin-words.json and tools/strings/*.json
node tools/build-sw.mjs              # rebuilds web/sw.js (file list and version); run after any change in web/
node tools/screenshots.mjs           # docs/screenshots from the demo, with the local server running
tools/graphics/render.sh             # Android TV banner, launcher icons and store graphics
```

**Fake the clock** to see a prayer change, an iqamah or midnight: `?now=2026-12-11T15:48:30&speed=30` runs the screen
from that moment at 30× (the screen shows "test clock"). `?setup=1` opens setup at once.

Files: `web/index.html` and `web/css/display.css` (the screen), `web/js/core.js` (pure logic: times, zones, iqamah,
phases, Ramadan, the link format), `web/js/data.js` (API and the saved timetable), `web/js/i18n.js`,
`web/js/setup.js` (setup and D-pad focus), `web/js/app.js` (clock, rendering, full-screen moments, keys).

**Languages.** Prayer names, months, Hijri months and weekdays come from the MuslimSalat WordPress plugin's
`words.json` (copied to `tools/plugin-words.json`). The display's own words are in `tools/strings/<code>.json`; English
is the source, and the other 38 were translated for this project (using the family's existing app translations for
shared terms). Corrections from native speakers are welcome: edit `tools/strings/<code>.json` and run
`node tools/build-i18n.mjs`.

### Android TV app

`android/` is a thin wrapper: one Activity with a full-screen WebView, the `web/` folder packed into the APK as assets
and served from `https://appassets.androidplatform.net` (so it starts with no internet and keeps its settings in the
WebView's storage), a leanback launcher banner, keep-screen-on, immersive full screen, Menu → setup, Back → close setup
or (twice) leave, and a boot receiver to come back after a power cut. Package `com.muslimsalat.display`, minSdk 24
(Android 7 / Fire OS 6+, which Google Play's automatic protection requires), targetSdk 36. The page needs a WebView based on Chromium 87 or later (any Android TV or Fire TV updated in
the last few years).

```
cd android
./gradlew assembleDebug      # app/build/outputs/apk/debug/app-debug.apk, for sideloading
./gradlew bundleRelease      # app/build/outputs/bundle/release/app-release.aab, for Google Play
./gradlew assembleRelease    # a release APK, for the Amazon Appstore
```

Release builds are signed when `keystore.properties` sits next to the repository or `~/.muslimsalat/display-keystore.properties`
exists (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`); the key never goes in the repository.

Checked on 11 Dec 2026: builds with AGP 8.13 / Gradle 8.14; the APK installs and opens on an Android 15 emulator, loads
the page from inside the APK and shows setup on first run. The keys of a real remote have not yet been tried on a TV box.

## Store listings

Everything for Google Play (Android TV) and the Amazon Appstore (Fire TV) is in [`store/`](store/): the listing text,
the privacy policy (also at https://muslimsalat.github.io/muslimsalat-display/privacy.html), the data-safety answers,
the TV banner (1280×720), feature graphic (1024×500), icons and 1920×1080 screenshots.

## Licence

Apache License 2.0 (see `LICENSE`). Fraunces, Inter and Amiri are under the SIL Open Font License
(`web/assets/fonts/LICENSE-*.txt`). The MuslimSalat name, logo and astrolabe art belong to MuslimSalat.
