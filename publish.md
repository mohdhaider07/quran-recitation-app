# Publishing Sukoon on Google Play

Everything to fill in the Play Console, in the order the console asks for it. Copy each value as is.

Status legend: ✅ ready · ⬜ you need to do it

---

## 0. Before you start

| Item                                    | Status | Notes                                                                       |
| --------------------------------------- | ------ | --------------------------------------------------------------------------- |
| Release file (`.aab`)                   | ✅     | See [section 6](#6-release)                                                 |
| Privacy policy page                     | ⬜     | Set your email in `web/src/app/privacy/page.tsx`, then redeploy the website |
| App icon 512 × 512                      | ✅     | `web/public/icons/icon-512.png`                                             |
| Feature graphic 1024 × 500              | ⬜     | See [section 2.3](#23-graphics)                                             |
| Phone screenshots (2–8)                 | ⬜     | See [section 2.3](#23-graphics)                                             |
| Contact email                           | ⬜     | Fill in below                                                               |
| 12 testers (new personal accounts only) | ⬜     | See [section 6.1](#61-closed-testing-new-personal-accounts)                 |

---

## 1. Create app

| Field            | Value                                            |
| ---------------- | ------------------------------------------------ |
| App name         | `Sukoon`                                         |
| Default language | English (United States) – en-US                  |
| App or game      | App                                              |
| Free or paid     | Free (this cannot be changed to paid later)      |
| Declarations     | Tick: Developer Program Policies, US export laws |

---

## 2. Store listing (Grow → Store presence → Main store listing)

### 2.1 App details

**App name** (max 30)

```
Sukoon
```

**Short description** (max 80)

```
Quran recitation in Arabic, English, Urdu & French with calming nature sounds.
```

**Full description** (max 4000)

```
Sukoon brings you peace through the recitation of the Holy Quran, blended with calming sounds of nature.

Listen to the complete Quran Juz by Juz, and set the mood with gentle rain, distant thunder or birdsong playing softly in the background. Whether you are reflecting, studying, working or falling asleep, Sukoon creates a calm space around the words of Allah.

RECITATION IN MULTIPLE LANGUAGES
• Arabic – Mishary Rashid Alafasy
• English – Ibrahim Walk (Sahih International translation)
• Urdu – Shamshad Ali Khan
• Urdu – Farhat Hashmi
• French – Youssouf Leclerc

AMBIENT NATURE SOUNDS
• Rain, thunder and birds
• Mix them together and set each volume separately
• Play them with the recitation or on their own

DESIGNED FOR LISTENING
• All 30 Juz, with the current Surah and Ayah shown as you listen
• Seek to any Ayah in the Juz
• Keeps playing in the background and with the screen off
• Control playback from your lock screen, notifications or headphones
• Audio you have already listened to is saved on your device, so it replays without downloading again
• Remembers your last Juz, reciter and volume

SIMPLE AND PRIVATE
• Completely free
• No ads
• No sign-up or login
• No personal data collected

May Sukoon bring tranquility to your heart.
```

### 2.2 Category and contact

| Field              | Value                                                         |
| ------------------ | ------------------------------------------------------------- |
| App category       | Music & Audio                                                 |
| Tags               | Music & Audio, Books & Reference, Lifestyle (pick up to five) |
| Email address      | ⬜ `________________`                                         |
| Website            | `https://oursukoon.vercel.app`                                |
| Phone              | Optional (leave blank)                                        |
| External marketing | Leave on (default)                                            |

### 2.3 Graphics

| Asset                  | Spec                                                        | Status / file                      |
| ---------------------- | ----------------------------------------------------------- | ---------------------------------- |
| App icon               | 512 × 512 PNG, 32-bit, max 1 MB                             | ✅ `web/public/icons/icon-512.png` |
| Feature graphic        | 1024 × 500 PNG or JPG, no transparency, max 15 MB           | ⬜ make it                         |
| Phone screenshots      | 2–8 images, PNG or JPG, 16:9 or 9:16, each side 320–3840 px | ⬜ take them                       |
| 7" tablet screenshots  | Optional                                                    | Skip                               |
| 10" tablet screenshots | Optional                                                    | Skip                               |
| Video (YouTube URL)    | Optional                                                    | Skip                               |

**Feature graphic idea:** teal background (`#0d9488` → `#0891b2`), the Sukoon logo on the left, "Sukoon" in large text and the line _"Quran recitation with calming nature sounds"_ underneath. Keep important content away from the edges. Canva has a free "Google Play feature graphic" template at the right size.

**Screenshots to take** (on your phone, with the installed APK):

1. ⬜ Home screen with a Juz playing (player, Surah/Ayah name and progress visible)
2. ⬜ Reciter list open, showing Arabic, English, Urdu and French
3. ⬜ Juz list open
4. ⬜ Ambient mixer with rain, thunder and birds turned up
5. ⬜ Lock screen / notification media controls while playing
6. ⬜ (Optional) The launch screen

Tips: use light mode, full battery, and hide notifications from other apps before taking them. Optionally add a short caption to each in Canva ("Recite in 4 languages", "Rain, thunder and birdsong", "Listen in the background").

---

## 3. App content (Policy → App content)

### 3.1 Privacy policy

```
https://oursukoon.vercel.app/privacy
```

⬜ Before submitting: set `CONTACT_EMAIL` in `web/src/app/privacy/page.tsx` to your email and redeploy the website, then open the link to check it.

### 3.2 App access

- **All functionality in my app is available without any access restrictions**

### 3.3 Ads

- **No, my app does not contain ads**

### 3.4 Content rating

| Question                                                       | Answer                              |
| -------------------------------------------------------------- | ----------------------------------- |
| Email address                                                  | Your email                          |
| Category                                                       | **Reference, News, or Educational** |
| Violence, sexuality, language, controlled substances, gambling | **No** to all                       |
| Users can interact / share content with each other             | **No**                              |
| Shares user's location                                         | **No**                              |
| Allows purchases of digital goods                              | **No**                              |
| Web browser or search engine                                   | **No**                              |

Expected result: rated for everyone (e.g. IARC 3+, PEGI 3, ESRB Everyone).

### 3.5 Target audience and content

| Field                | Value                                                           |
| -------------------- | --------------------------------------------------------------- |
| Target age groups    | **18 and over** (also tick **16–17** and **13–15** if you want) |
| Appeals to children? | **No**                                                          |

Do not choose any group under 13. That brings in the stricter Families policy.

### 3.6 Data safety

| Question                                                              | Answer                         |
| --------------------------------------------------------------------- | ------------------------------ |
| Does your app collect or share any of the required user data types?   | **No**                         |
| Is all of the user data collected by your app encrypted in transit?   | **Yes** (all traffic is HTTPS) |
| Do you provide a way for users to request that their data is deleted? | **No** (no data is collected)  |

Data that stays only on the device (player settings, cached audio) doesn't count as "collected" by Google's definition, so the answer is **No**.

### 3.7 Other declarations

| Declaration              | Answer                                            |
| ------------------------ | ------------------------------------------------- |
| Government app           | **No**                                            |
| Financial features       | **My app doesn't provide any financial features** |
| Health apps              | **My app does not have any health features**      |
| News app                 | **No**                                            |
| COVID-19 contact tracing | **Not a publicly available COVID-19 app**         |
| Advertising ID           | **No** (the app doesn't use it)                   |

### 3.8 Foreground service permission

Only shown if the console asks (the app requests `FOREGROUND_SERVICE`).

| Field       | Value                                                                                                                                                                                                     |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type        | **Media playback**                                                                                                                                                                                        |
| Description | `Sukoon plays Quran recitation and ambient nature sounds. The foreground service keeps audio playing when the user leaves the app or turns off the screen, and shows media controls in the notification.` |
| Video link  | ⬜ Short screen recording uploaded to YouTube (unlisted): start playback, go to home screen, lock the phone, show it still plays and the notification controls                                            |

---

## 4. Store settings

| Field               | Value                                            |
| ------------------- | ------------------------------------------------ |
| Countries / regions | **All countries** (or India plus any you choose) |
| Pricing             | Free                                             |
| Contains ads        | No                                               |
| In-app purchases    | No                                               |

---

## 5. App signing

- Accept **Play App Signing** (Google manages the app signing key).
- Your upload key is the EAS keystore. Back it up:

```
cd app
npx eas-cli credentials -p android
```

→ choose the production profile → **Keystore** → **Download existing keystore**. Keep the file and its passwords safe. Every future update must be signed with it.

---

## 6. Release

**Current build**

| Field        | Value                                                                          |
| ------------ | ------------------------------------------------------------------------------ |
| File         | https://expo.dev/artifacts/eas/UmQdISLj10tLtN_-AjoPdOaXa3yfIHhT8rWj0gmPnmY.aab |
| Package name | `com.mohdhaider07.sukoon` (permanent, cannot be changed later)                 |
| Version name | `1.0.1`                                                                        |
| Version code | `2`                                                                            |

⚠️ This build was made before the privacy page was added. That's fine, the app only loads the website. Rebuild only if you change the `app/` code.

**Release name**

```
1.0.1 (2)
```

**Release notes** (en-US)

```
<en-US>
Welcome to Sukoon!
• Listen to the Quran Juz by Juz in Arabic, English, Urdu and French
• Blend in rain, thunder and birdsong
• Background playback with lock screen controls
</en-US>
```

### 6.1 Closed testing (new personal accounts)

New personal developer accounts (created after 13 November 2023) can't publish to production straight away:

1. Testing → **Closed testing** → create a track → upload the same `.aab`.
2. Add at least **12 testers** (Gmail addresses) in an email list.
3. Share the opt-in link. Every tester must join and keep the app installed.
4. Keep the test running for **14 days in a row** with at least 12 testers opted in.
5. Then go to Dashboard → **Apply for production** and answer the short questionnaire about the test.

Organisation accounts can skip this and release straight to **Production**.

### 6.2 Send for review

Dashboard → check every task shows a tick → **Publishing overview** → **Send changes for review**. Review usually takes from a few hours to 7 days.

---

## 7. For future updates

```
cd app
npx eas-cli build -p android --profile production
```

The version code goes up automatically. Raise `version` in `app/app.json` (e.g. `1.0.2`) for visible releases, then upload the new `.aab` as a new release.

---

## What's left for you

- [ ] Put your email in `web/src/app/privacy/page.tsx` (`CONTACT_EMAIL`) and redeploy the website
- [ ] Fill in the contact email in section 2.2
- [ ] Make the feature graphic (1024 × 500)
- [ ] Take 4–6 phone screenshots (list in section 2.3)
- [ ] Record the foreground service video, if the console asks for it
- [ ] Back up the keystore (section 5)
- [ ] Gather 12 testers for closed testing (personal accounts only)
