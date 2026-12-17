# Store listings — MuslimSalat Display

Prepared 11 Dec 2026.

**Amazon Appstore: LIVE since 16 Dec 2026** (Fire OS release, 100% rollout): https://www.amazon.com/dp/B0HVQTKS5D (also reached by https://www.amazon.com/gp/mas/dl/android?p=com.muslimsalat.display). Listed on muslimsalat.com/apps under "Mosque TV display".

**Status (11 Dec 2026):** Google Play — submitted for review on 11 Dec 2026 (Noora Labs account, `com.muslimsalat.display`, app id 4974630776570103012): production release 1.0.0 (1), 178 countries, phones/tablets and Android TV (opted in to TV review), content rating Everyone / all ages, no ads, no advertising ID. Google says reviews usually take up to seven days. 

Amazon Appstore — developer account Noora Labs Ltd created 11 Dec 2026; app "MuslimSalat Display" (Lifestyle › Religion & Spirituality, 15 listing languages) set up with listing, icons, tablet and Fire TV screenshots, Fire TV icon and background, free in all countries, 18+, content rating questionnaire (location-based services: yes; everything else none), user-data questionnaire (approximate location and search history for app functionality, not shared), signed APK uploaded (DRM off, Fire tablets + Fire TV, automotive off), testing instructions added. Submitted for review 11 Dec 2026 (release status: Submitted).

Package: `com.muslimsalat.display` · Version 1.0.0 (code 1) · Free, no ads, no in-app purchases.
Privacy policy URL: https://muslimsalat.github.io/muslimsalat-display/privacy.html (text in `privacy-policy.md`).
Contact: info@muslimsalat.com · Website: https://muslimsalat.github.io/muslimsalat-display/

## Google Play (Android TV and Google TV)

**App name** (30 max): `MuslimSalat Display` (19)

**Short description** (80 max, 77):
`Prayer times for the mosque TV: adhan, iqamah countdown, Jumu'ah and Ramadan.`

**Full description:**

```
MuslimSalat Display turns any TV into the prayer times screen of your mosque. Put it on an Android TV box, a Google TV or a Chromecast with Google TV, set it up once with the remote, and it runs by itself — even when the internet goes down.

YOUR MOSQUE'S OWN TIMES
Times come from muslimsalat.com. Where it knows the local mosque's timetable (London: Regent's Park Mosque; Manchester: Manchester Central Mosque; and many more), that is what you get; elsewhere the country's usual method. The screen always says whose times these are. A mosque that wants another method or Hanafi Asr can choose it.

ADHAN AND IQAMAH
• Today's adhan and iqamah for Fajr, Dhuhr, Asr, Maghrib and Isha, plus Sunrise
• Iqamah as minutes after the adhan, or a fixed time, for each prayer; rounding to 5, 10 or 15 minutes
• A big countdown to the next adhan, then to the iqamah
• A full-screen countdown in the last minutes before the iqamah, readable from the back of the hall
• At the iqamah: "Please switch off your mobile phones" and "Straighten the rows", then the screen dims during the prayer

JUMU'AH, HIJRI DATE AND RAMADAN
• Up to three Jumu'ah times, shown in place of Dhuhr on Fridays
• The Hijri date, adjustable for local moon sighting
• In Ramadan: the day of Ramadan, when Suhoor ends and Iftar time — it turns on by itself

ANNOUNCEMENTS
Text and picture slides for events, classes and appeals, in a band at the bottom or full screen every few minutes (never just before a prayer).

MADE FOR A MOSQUE HALL
• Three designs: the MuslimSalat astrolabe (dark), light, and plain dark
• Landscape or portrait, also for a TV mounted on its side
• Sharp on 1080p and 4K TVs
• 39 languages, including Arabic, Urdu, Persian, Bengali, Turkish, Malay, Indonesian, French and Somali, right to left where needed
• Works offline: a month of times is kept on the box
• Keeps the TV awake, and opens again after a power cut on boxes that allow it
• Setup with the remote, or set it up on a laptop and open the same link on the TV
• An optional PIN keeps the setup locked

FREE FOR EVERY MOSQUE
No ads, no account, no tracking. Each mosque uses its own free MuslimSalat key from docs.globalquran.com/keys. A demo mode shows the screen without a key.
```

**Category:** Lifestyle (alternative: Productivity). **Tags:** Religion & Spirituality.
**Content rating questionnaire:** Reference, news or educational → no violence, no user-generated content shared with
others, no location sharing, no purchases. Expected rating: Everyone / PEGI 3.
**Target audience:** 18 and over (it is set up by mosque staff); not designed for children.
**Ads:** No. **App access:** all functions without sign-in; for review, choose "Demo mode" in setup (no key needed), or
open the app and press OK, then set *Demo mode* to *On* and *Save and show*.

**Android TV specifics:** leanback launcher with a 320×180 banner (in the APK); no touchscreen required; D-pad only.
Play's Android TV review needs TV screenshots and the TV banner: use `graphics/tv-banner-1280x720.png` and
`screenshots/*.png` (1920×1080). Opt in under *Release → Advanced settings → Form factors → Android TV*.

### Data safety form

| Question | Answer |
|---|---|
| Does the app collect or share user data? | **No data collected**: the place typed in setup and the mosque's key are sent to muslimsalat.com only to get prayer times (processed ephemerally, not linked to a person). If Play's form requires it: *Location → Approximate location*, collected, not shared, processed ephemerally, required for the app's function (only if a mosque uses "Use this device's location"; otherwise a typed city name). |
| Is data encrypted in transit? | Yes (HTTPS only; cleartext traffic is off). |
| Can users request deletion? | Nothing is stored on a server about them; *Reset this screen* in setup erases everything on the device. |
| Account creation | None. |

### Graphics

| Asset | File |
|---|---|
| App icon 512×512 | `graphics/icon-512.png` |
| Feature graphic 1024×500 | `graphics/feature-graphic-1024x500.png` |
| Android TV banner 1280×720 | `graphics/tv-banner-1280x720.png` |
| TV screenshots 1920×1080 | `screenshots/astrolabe-1080p.png`, `light-design-1080p.png`, `dark-1080p.png`, `ramadan-arabic.png`, `countdown.png`, `iqamah.png` |

## Amazon Appstore (Fire TV)

**Title:** MuslimSalat Display · **Category:** Lifestyle (or Utilities) · **Price:** Free
**Short description:** same as Google Play's. **Long description:** same as Google Play's, with "an Android TV box, a
Google TV or a Chromecast with Google TV" replaced by "a Fire TV Stick or Fire TV Cube".
**Product feature bullets** (up to 5):
1. Your mosque's own adhan and iqamah times, with a big countdown
2. Full-screen iqamah countdown and a phones-off reminder
3. Jumu'ah, Hijri date and Ramadan Suhoor and Iftar
4. Announcements, three designs, landscape or portrait, 39 languages
5. Works offline; free, no ads, no account
**Keywords:** mosque, masjid, prayer times, salah, salat, adhan, azan, iqamah, jumuah, ramadan, islamic, muslim, signage
**Device support:** Fire TV devices only (uncheck phones and tablets, or leave tablets on — the app works there too).
**Upload:** a release APK (`./gradlew assembleRelease`, signed with your key) — Amazon re-signs it.

| Asset | File |
|---|---|
| Small icon 114×114 | `graphics/amazon-icon-114.png` |
| Large icon 512×512 | `graphics/icon-512.png` |
| Fire TV background 1920×1080 | `graphics/amazon-background-1920x1080.png` |
| Screenshots 1920×1080 (3–10) | `screenshots/*.png` |
| Fire TV banner / promo 1280×720 | `graphics/tv-banner-1280x720.png` |

**Content rating:** none of the listed themes. **Privacy:** same URL. **Children:** not directed at children.

## Steps that need the publisher's accounts (left for you)

1. **Upload key.** Create one (Android Studio → *Generate Signed Bundle*, or `keytool -genkey -v -keystore display-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`), or reuse the MuslimSalat/Global Quran upload key, and write `~/.muslimsalat/display-keystore.properties` (`storeFile=/full/path`, `storePassword`, `keyAlias`, `keyPassword`). Then `cd android && ./gradlew bundleRelease assembleRelease`.
2. **Google Play Console** (the MuslimSalat developer account): *Create app* → "MuslimSalat Display", free, app. Fill the store listing, the data safety form, content rating, target audience and ads from above; add the privacy policy URL. Turn on Play App Signing. Under *Advanced settings → Form factors* add **Android TV** and upload the TV banner and screenshots. Upload `app-release.aab` to an internal or closed test first, then production. TV apps get a separate review against Google's TV app quality guidelines.
3. **Amazon Developer Console** (sign in or create an account with the publisher's details): *Add new app → Android*, package `com.muslimsalat.display`, upload the release APK, choose Fire TV devices, fill the listing and images above, content rating and privacy URL, submit.
4. After both are live, put the store links in the README's "Put it on the TV" table.
