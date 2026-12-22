# Build Plan — Version 1

Based on [PRD.md](PRD.md) · 2026-12-20

This plan splits version 1 into small milestones. Each milestone ends with:
- **Try it:** something a person can open and use on a phone.
- **Commit:** one commit with all the work for that milestone.

Tick the box when the milestone is tried and committed.

## 1. How the pieces fit

| Part | Tool | What it does |
|---|---|---|
| Phone app | React Native + Expo, TypeScript | One code base for iPhone and Android |
| Screens and navigation | Expo Router | One file per screen in `app/` |
| Testing on a phone | Expo Go, then a development build | Open the app on the owner's phone while we build |
| Local database | expo-sqlite, encrypted with SQLCipher | Stores the health record on the phone only |
| Secret keys on the phone | expo-secure-store | Holds the database key and the lock code hash |
| App state | Zustand | One store that every screen reads, so all screens stay in step |
| Languages | i18next + expo-localization | Arabic and English, right-to-left and left-to-right |
| Lock | expo-local-authentication | Fingerprint, face or code |
| Reminders | expo-notifications (local only) | Scheduled on the phone, no server |
| Doctor report | expo-print + expo-sharing | Makes a PDF and opens the share menu |
| Backup file | expo-file-system, expo-document-picker, @noble ciphers and hashes | Password-encrypted file she saves herself |
| Rule tests | Jest (jest-expo) | Checks prediction, make-up days and health limits |
| AI helper server | Small Node.js function on Vercel | Holds the OpenRouter key and calls free models (owner's choice) |
| AI | OpenRouter free models, fixed list of trusted sources | Answers general questions with sources |
| Store builds | EAS Build (cloud) | Builds the iPhone and Android apps without a Mac |

### Folder layout (one repo)
```
woman b/
├─ src/                 all app code (Expo SDK 58 layout; `@/` points here)
│ ├─ app/               screens (Expo Router)
│ │  ├─ (onboarding)/     welcome, privacy, first questions
│ │  ├─ (tabs)/           home, calendar, make-up days, helper, settings
│ │  └─ ...               log, history, report, reminders, backup, unlock
│ ├─ components/
│ │  ├─ ui/               reusable parts: Button, Card, Field, Screen, Text, Chip, StateView
│ │  └─ ...               feature parts: CycleRing, DayCell, SymptomPicker
│ ├─ lib/
│ │  ├─ rules/            pure logic + tests: prediction, makeup, health, dates
│ │  ├─ db/               schema, migrations, one repository file per table
│ │  ├─ store/            Zustand store
│ │  ├─ i18n/             ar.json, en.json, setup
│ │  ├─ theme/            colours, spacing, type sizes, responsive helpers
│ │  └─ services/         notifications, lock, backup, report, ai client
├─ server/              AI helper function for Vercel (no health record here)
├─ assets/              fonts, icons
└─ docs/                PRD.md, PLAN.md
```

### Rules for the whole build
- **Reusable components:** screens are built only from `components/ui`. No one-off buttons or cards inside a screen.
- **Responsive design:** sizes come from `lib/theme`. Test on a small phone, a large phone and a tablet, with large system text.
- **State:** the database is the source of truth. Screens read the Zustand store and change data only through store actions. Every screen that loads data uses `StateView` for loading, empty, error and success.
- **Maintenance:** rules in `lib/rules` are pure functions with no screen code, and every rule has tests. Each table has one repository file.
- **Languages:** every text the user sees is in `ar.json` and `en.json`. Use `start` and `end` in styles, never `left` and `right`. Changing language reloads the app so the direction changes.
- **Colours:** only the five approved colours plus dark purple #4A2B45, from `lib/theme`.
- **Dates:** stored as `YYYY-MM-DD` text with no time zone. Ramadan dates come from a checked list in `lib/rules/ramadan-dates.ts`.
- **Privacy:** the health record never leaves the phone. Never put health data in logs, crash reports or analytics. The only network call is the AI helper, and it sends only the question she typed.
- **Secrets:** the OpenRouter key lives only in `.env.local` and Vercel settings. Never in the phone app, in git or in chat.
- **Undecided third parties:** the AI helper starts with a fake answer service until its milestone.
- **Undecided numbers:** limits (AI questions per day, reminder days, health limits) live in one settings file, `lib/rules/limits.ts`.
- **Test data:** made-up cycles only. A "fill with sample data" button exists in development builds only.
- **Expo versions change:** read the current docs at docs.expo.dev before using any Expo API.
- **Folder path:** the project path has Arabic letters and a space, and sits in OneDrive. We use Expo Go and EAS cloud builds, not local Android builds, to avoid path problems.

## 2. Milestones

### Phase A — Foundations

- [x] **M1. Project setup and look**
  - Create the Expo app with TypeScript and Expo Router, Jest and a code checker (ESLint).
  - Theme: five colours, dark purple text, spacing, Arabic font.
  - First reusable parts: `Screen`, `Text`, `Button`, `Card`.
  - **Try it:** open the app in Expo Go on your phone. A cream screen shows "Woman B" and a pink card. Run the tests: one sample test passes.
  - **Commit:** `Set up Expo app with theme and base components`

- [x] **M2. Languages and direction**
  - Arabic and English texts, language choice, right-to-left switch.
  - Responsive helpers for phone and tablet sizes.
  - **Try it:** switch to English and back. The layout flips, nothing is cut off, also with the largest system text.
  - **Commit:** `Add Arabic and English with direction switch`

- [x] **M3. Local database and app state**
  - SQLite tables, migrations with a data version, repository files, the Zustand store, `StateView`.
  - Tables: `profile`, `app_setting`
  - **Try it:** change a setting, close the app fully, open it again. The setting is still there.
  - **Commit:** `Add local database and app store`

### Phase B — Tracking the cycle

- [x] **M4. First open**
  - Welcome, age group, privacy page, first questions with "I don't know".
  - **Try it:** choose "under 13": the app stops kindly. Choose 13–17: it continues.
  - **Commit:** `Add onboarding with age check`

- [x] **M5. Periods and calendar**
  - Mark start and end, edit past periods, month calendar.
  - Tables: `period`
  - **Try it:** add three periods. Try a future date and two overlapping periods: both are refused with a clear message.
  - **Commit:** `Add period logging and calendar`

- [x] **M6. Daily log**
  - Bleeding, pain, symptoms, mood, medicine, notes.
  - Tables: `daily_log`
  - **Try it:** log a day, edit it, clear it. Calendar dots update at once.
  - **Commit:** `Add daily symptom log`

- [x] **M7. Prediction and home screen**
  - Prediction rule with a range and "early estimate". Home screen.
  - **Try it:** with 1 period the home says "early estimate". With 6 regular periods the range is narrow; with irregular ones it is wider. Tests cover both.
  - **Commit:** `Add cycle prediction and home screen`

- [x] **M8. Pregnancy pause**
  - Tables: `pregnancy_pause`
  - **Try it:** start a pause: predictions and late messages stop. End it: the long gap does not count as a cycle.
  - **Commit:** `Add pregnancy pause`

- [x] **M9. History and charts**
  - Cycle lengths, period lengths, common symptoms.
  - **Try it:** with sample data, numbers on the chart match the calendar.
  - **Commit:** `Add history and charts`

### Phase C — Ramadan and health

- [x] **M10. Make-up days counter**
  - Ramadan dates list, the counting rules from the PRD table, first-day and last-day questions, manual days, older years first.
  - Tables: `ramadan_year`, `makeup_day`
  - **Try it:** a period from Ramadan day 10 to 16, started before Maghrib, ended after Fajr, gives 7. Bleeding for 12 days stops and asks her. "I made up a day" never goes below zero. Tests cover each PRD case.
  - **Commit:** `Add Ramadan make-up days counter`

- [x] **M11. Health advice**
  - Health limit rules, calm messages, 30-day pause between the same advice. Claude checks each limit against medical sources and writes them in `limits.ts`.
  - Tables: `advice_shown`
  - **Try it:** sample data with an 8-day period shows the advice once, and not again the next day.
  - **Commit:** `Add health advice rules`

### Phase D — Reminders and report

- [x] **M12. Reminders**
  - Five reminders, at most 2 a day, notice about the locked screen. Rescheduled after every change.
  - Tables: `reminder_setting`
  - **Try it:** set the daily reminder for 2 minutes from now and lock the phone. It arrives with the clear text.
  - **Commit:** `Add local reminders`
  - Added on the owner's request: a test reminder button, and "Delete all periods" (with a warning) on the calendar screen. The monthly backup reminder comes with M16.

- [x] **M13. Doctor report**
  - PDF for 3, 6 or 12 months, preview, warning before sharing.
  - **Try it:** make a 3-month report. Notes are missing until you tick them. Make-up days never appear.
  - **Commit:** `Add doctor report PDF`

### Phase E — Privacy and safety

- [x] **M14. App lock**
  - Code and fingerprint or face, lock after 1 minute in the background, short wait after 5 wrong codes.
  - **Try it:** enter 5 wrong codes: the app waits, and no data is lost.
  - **Commit:** `Add app lock`
  - Face ID needs a development build (Expo Go asks for the phone passcode instead). Tested on the iPhone: lock screen, 5 wrong codes, 30-second wait, right code.

- [ ] **M15. Encrypted storage**
  - Move to a development build (needs a free Expo account, made by the owner). Turn on SQLCipher. Keep app data out of phone cloud backups.
  - **Try it:** install the development build on your phone. All old data is still there after the switch.
  - **Commit:** `Encrypt the local database`
  - Code done (owner chose to test later): SQLCipher on, key in expo-secure-store (this device only), old plain data moved into the encrypted file once, Android cloud backup off. Expo Go and web keep the plain file. Not ticked until tried in a development build (an iPhone build needs the paid Apple Developer Program).

- [x] **M16. Backup and restore**
  - Password-encrypted file, monthly reminder, restore with warning.
  - **Try it:** save a backup, delete all data, restore. Everything is back. A wrong password changes nothing.
  - **Commit:** `Add encrypted backup and restore`
  - Tested on the iPhone: backup saved, all periods deleted, wrong password refused, restore brought everything back. Monthly backup reminder added (migration v9). The lock is not in the backup.

- [x] **M17. Settings and delete all data**
  - Settings screen, delete all data with a clear warning, privacy policy and terms pages.
  - **Try it:** delete all data: the app returns to the welcome screen and old data is gone.
  - **Commit:** `Add settings and delete all data`
  - Tested on the iPhone: warning with counts, delete all, back to the welcome screen with no lock and no old data. Privacy policy and terms are drafts for the owner to review.

### Phase F — AI helper

- [x] **M18. AI helper screens with a fake service**
  - Agreement page, questions and answers, sources, warning line, danger-sign message, 20 a day limit, offline message, delete history.
  - Tables: `ai_message`, `ai_agreement`
  - **Try it:** without agreeing, no question can be sent. Question 21 in a day is refused. With flight mode on, the helper says it needs internet.
  - **Commit:** `Add AI helper screens with fake answers`
  - Tested on the iPhone: agreement first, danger message, fake answer with source and warning line, 20 a day count, offline message, delete history with warning. Daily count lives in app_setting (ai_day, ai_count), so deleting history does not reset it. Only the question and the language are sent.

- [x] **M19. Real AI helper** (ask the owner first)
  - Server function on Vercel (`api/ask.ts`, logic in `server/`), OpenRouter free models (owner's choice, 2026-12-20), trusted source list (`server/sources.ts`) instead of paid web search, Zero Data Retention. Costs nothing. On 2026-12-20 only one free chat model (z-ai/glm-5.3:free) had a zero-retention provider, and it is often busy. Owner chose to keep it free and private and accept the "busy" message.
  - **Try it:** ask in Arabic "متى أراجع الطبيبة بسبب ألم الدورة؟". The answer is in Arabic, has source links and the warning line. The server keeps no question.
  - **Commit:** `Connect AI helper to OpenRouter`

### Phase G — Launch

- [x] **M20. Final checks**
  - Screen reader labels, tablets, both languages, every text checked. Health limits and make-up rules checked again against sources. Privacy policy and terms reviewed by the owner.
  - **Try it:** use the whole app in English on a tablet, then in Arabic on a small phone, with large text.
  - **Commit:** `Final checks before launch`
  - Done 2026-12-20: screen reader labels on every button (all through `components/ui`), text field capped at 2× text size like Text, tablets keep a narrow column, translation tests pass. Health limits checked again against NHS and FIGO. **Owner chose to skip reviewing the privacy policy and terms drafts for now: review them before M21 (store).**

- [ ] **M21. Store preparation** (owner makes the store accounts)
  - App icon, store texts and pictures, privacy answers for both stores, EAS builds.
  - **Try it:** install the store test build from TestFlight and from Google Play testing.
  - **Commit:** `Prepare store release`

- [ ] **M22. Pilot**
  - 5 to 10 women use the app for one month. Fix what they report. Google may require a closed test with a minimum number of testers before a new personal account can publish.
  - **Try it:** each tester logs one full period and one reminder works for her.
  - **Commit:** `Fixes from pilot`

### Phase — Paid consultation (added 2026-12-22, owner's choice)

- [x] **M23. Booking database**
  - Supabase tables for specialists, times, bookings and payments. Only our server can reach them. The database refuses two bookings for one time.
  - The `payment` table is the record of money (owner's choice): every attempt with Tap, its amount and status. A booking is paid only when its payment is captured.
  - Tables: `specialist`, `slot`, `booking`, `payment` (on Supabase)
  - **Try it:** two people try the last time. Only one gets it.
  - **Commit:** `Add consultation booking database`
  - Done 2026-12-22 on Supabase project `woman-b` (free plan; `gym-tracker` paused to make room, owner's choice). Tested: 24 booking checks and 26 payment checks on a temporary local database, plus one full hold → pay run on the real database that was rolled back. Visitors cannot read any table or call any function.

- [x] **M24. Payment with Tap (test keys)**
  - Supabase Edge Function `consult` (owner's choice: the Tap key lives in Supabase secrets): list free times, hold a time, open Tap's payment page, receive Tap's webhook and check it is genuine, then read the charge from Tap again. Replaces the stand-in payment page.
  - Built 2026-12-22: function deployed, database functions `free_slots`, `release_hold`, `booking_status`, 19 server tests and 15 database checks. Waiting for the owner to add `TAP_SECRET_KEY` (Tap's test key) in Supabase; until then booking answers "payment is not switched on".
  - Tap test key added 2026-12-22. Tried live: the payment page opens with the amount set by the server (5.000 KD), a second booking of the same time is refused, and a declined payment shows "not paid" and frees the time at once.
  - Owner's page `/admin` (added 2026-12-22): every booking with a coloured state (waiting, paid, failed, time ran out, refund due, refunded), refreshed every 15 seconds. Read only. Opened with the `ADMIN_CODE` secret (16+ characters) that the owner sets in Supabase; off until then. Database function `admin_bookings`.
  - Abandoned holds: database job `expire-booking-holds` (pg_cron, every 10 minutes) runs `expire_holds`, so a hold that passed its 15 minutes becomes "expired". A late capture is still recorded.
  - Done 2026-12-22: the owner paid with Tap's 3-D Secure test card in Chrome. The booking became paid and the payment captured (5000 fils), and the time left the free list. A fake webhook was refused (401). Tap's page now closes after 14 minutes, before the 15-minute hold ends.
  - Known: with Tap's shared test key, KNET and non-3-D Secure cards are declined. Use the owner's own test keys from os.tap.company before going live.
  - Test data to remove later: the two specialists named "تجربة مؤقتة" with their times, and the test bookings and payments.
  - **Try it:** pay with a Tap test card and see the booking. A failed payment books nothing. A fake webhook changes nothing.
  - **Commit:** `Connect test payments`

- [ ] **M25. Open booking**
  - Real specialists and times, refund terms, privacy policy, store texts and store privacy answers, live keys.
  - **Try it:** the owner books and pays for one real consultation, then refunds it.
  - **Commit:** `Open consultation booking`

## 3. Tables (on the phone, SQLite)
All tables have `id`, `created_at` and `updated_at`. Dates are `YYYY-MM-DD` text.

### Profile and settings
| Table | What it stores |
|---|---|
| `profile` | Language, age group, usual cycle and period length |
| `app_setting` | Lock on or off, last backup date, data version |
| `reminder_setting` | Reminder type, on or off, time |

### Cycle
| Table | What it stores |
|---|---|
| `period` | Start and end date |
| `daily_log` | One row per day: bleeding, pain, symptoms, mood, medicine, notes |
| `pregnancy_pause` | Start and end date |
| `advice_shown` | Which health advice was shown and when |

### Ramadan
| Table | What it stores |
|---|---|
| `ramadan_year` | Hijri year, dates, first-day and last-day answers, suggested, confirmed and manual days |
| `makeup_day` | Each made-up day and its year |

### AI helper
| Table | What it stores |
|---|---|
| `ai_message` | Question, answer, source links, date |
| `ai_agreement` | Date she agreed and the text version |

### Consultation (on Supabase, not on the phone)
| Table | What it stores |
|---|---|
| `specialist` | Doctor or sharia specialist, name, licence, active or not |
| `slot` | One bookable time |
| `booking` | Name, contact, amount, status, payment number. No health data |
| `payment` | Every payment attempt with Tap: reference, amount, status, dates. The record of money. No card numbers |

The lock code hash and the database key are kept in expo-secure-store, not in a table.

## 4. Decisions needed before certain milestones
| Before | Decision |
|---|---|
| M15 | Owner makes a free Expo account. Keep data out of cloud backups (PRD question 4) |
| M18 | Daily question limit (PRD question 2) |
| M19 | Done: owner chose free models with Zero Data Retention (no cost, no spending limit needed). |
| M20 | Logo. Is the name free to use (PRD question 6) |
| M21 | Store accounts, who pays the fees, support address, first countries (PRD questions 9–12) |
| M23 | Done: `gym-tracker` paused to free a place |
| M24 | Tap test key in Supabase secrets (Tap's shared test key works for trying; own account keys before going live) |
| M25 | Specialists, licences, Kuwait's rules, refund terms, call method (PRD questions 15–21) |

**Assumptions**
- The owner's phone can run Expo Go during Phases A to D.
- Ramadan dates follow the Umm al-Qura calendar, and she can move them by one day.
- The AI helper's daily limit is counted on the phone. The hard cost cap is the monthly limit on the OpenRouter key.
