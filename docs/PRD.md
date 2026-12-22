# Woman B (ومن بي): Product Requirements (PRD)

Version 1 · 2026-12-17 · Updated 2026-12-22

A free, private period tracker for phones, in Arabic and English. Her health record stays on her device. Only two things leave the phone, and only if she chooses: questions she types into the AI helper, and booking details for a paid consultation.

Items marked "(Default — see Open questions)" were not chosen by the owner. They can change.

## 1. Problem

| Who | How it works today | What goes wrong |
|---|---|---|
| Women and girls | They use memory, a paper calendar or phone notes | They forget dates, and the period comes as a surprise |
| Users of other trackers | Many apps ask for an account or show ads | They do not know who can see their health data |
| Women with irregular cycles | Apps often show one exact date | The date is wrong, and this causes worry |
| Women who fast | They count missed Ramadan days by memory | They lose count before the next Ramadan |
| Doctors | They ask for dates and symptoms | The patient guesses |

## 2. Users

| User | Who they are | Main need |
|---|---|---|
| Adult (18+) | Any woman who wants to follow her cycle | Know the next date, keep a clear record |
| Teen (13–17) | A girl who is learning about her cycle | Simple words, calm advice, privacy |

**Not included**
- Girls under 13.
- Partners, parents and doctors. They have no login. A doctor sees only a report that the user chooses to share.
- The specialists who give paid consultations have no login in the app.
- There is no admin user and no admin page. The owner cannot see any health record. The owner can see bookings (name, contact, time, payment) in Supabase.

## 3. What each user can do

**Every user (13+)**
- Use the app without an account. Everything except the AI helper works without internet.
- Ask the AI helper general health and religious questions, and get answers with sources.
- Mark the start and end of a period, and fix past dates.
- Log bleeding level, pain, symptoms, mood, medicine and notes.
- See the expected dates of the next period as a range.
- Pause predictions during pregnancy, and start them again later.
- See, change and tick off Ramadan make-up days.
- Choose which reminders to receive, and when.
- Lock the app with fingerprint, face or a code.
- Create a report (PDF) and share it with a doctor.
- Save an encrypted backup file, and restore from it.
- Delete all data.
- Switch between Arabic and English.

**Adults (18+)** can also book and pay for a consultation. (18+ is a default — see Open questions)

**Teens (13–17)** can do everything except book a consultation. Text must suit their age.

**Owner (no access to user data)**
- Publishes app updates, including new Ramadan dates and reviewed texts.
- Reads download and rating numbers in the two stores.
- Watches the AI helper's monthly cost and limits on OpenRouter. The owner cannot read the questions.

## 4. Features

### First version

**Start**
- Language choice, then age group: under 13, 13–17, or 18+. Under 13 sees a kind message and cannot continue.
- Ages 13–17 can use the app without a guardian's consent (owner's decision).
- Short questions: date of the last period, usual cycle length, usual period length. "I don't know" is always allowed.
- A short page says what is stored, where, and what happens if the phone is lost.

**Calendar and logging**
- Mark a start or an end with one tap.
- Bleeding level: spotting, light, medium, heavy.
- Short symptom list: cramps, headache, back pain, breast pain, tiredness, bloating, acne, nausea.
- Pain level: none, mild, medium, strong.
- Mood: one tap from five choices.
- Medicine and free notes.
- No future dates. Two periods cannot overlap.
- If a period has no end date after 10 days, the app asks if it ended. It never sets the end by itself.

**Prediction**
- Uses the average of the last 6 full cycles.
- With fewer than 2 full cycles, it uses her own answer, or 28 days if she does not know. The screen says "early estimate".
- Always shows a range of days. The range is wider when her cycles change more.
- When cycles vary a lot, the app says that the estimate is less certain.
- Every prediction says it is an estimate, and not a way to prevent pregnancy.

**Pregnancy pause**
- Stops predictions, late messages and period reminders.
- She can end the pause at any time. Text is neutral and never asks why, because a pregnancy can end in a loss.
- The pause time is not counted as a long cycle.
- Predictions start again after the first new period.

**Ramadan make-up days counter**
- The counter shows three numbers: days owed, days done, days left.
- It suggests the days owed from her log, and she confirms. Her number always wins.

| Case | What the counter does |
|---|---|
| A Ramadan day between the first and last day of the period | Counts 1 day |
| First day | Asks: "Did it start before Maghrib?" Yes counts the day. No, or not sure, does not count it |
| Last day | Asks: "Did it end before Fajr?" Yes does not count the day. No counts it |
| Spotting only, outside a period | Not counted. She can add it |
| Bleeding for more than 10 days | Stops adding days. Says that schools of law differ (10 or 15 days) and asks her to check with a scholar, then set the number |
| Bleeding after birth, illness or travel | Not found from the log. She adds the days by hand |
| Days from past years | She adds a number by hand. If she forgot, the app asks for her best estimate |

- She taps "I made up a day" to lower the number. She can undo it. The number never goes below zero.
- Changing a past period shows the new suggested number. It never changes a confirmed number by itself.
- Ramadan dates come as a small list inside the app, with no internet. She can move the start or end by one day to match the announcement in her country.
- Days left from older years are kept separate, and are used up first.
- The app does not calculate fidya, because scholars differ. It says so and advises asking a scholar.
- The app counts only. It does not give religious rulings.
- There is no scholar on the team (owner's decision). Claude checks these rules again against trusted religious sources on the web before launch.
- Background for these rules: [binbaz.org.sa on forgotten days](https://binbaz.org.sa/fatwas/9039), [Dar al-Ifta on late make-up days](https://dar-alifta.org/ar/fatwa/details/18377/), [Al Jazeera on ending after dawn](https://www.aljazeera.net/women/2020/5/3/للنساء-فقط-فتاوى-دينية-تهم-المسلمات-في), [Dorar on make-up days](https://dorar.net/feqhia/2725).

**Reminders** (made on the phone, no server)

| Reminder | When | At first |
|---|---|---|
| Period soon | 2 days before the start of the range | On |
| Period late | Once, 3 days after the end of the range | On |
| Daily log | At a time she picks | Off until she picks a time |
| Make-up days left | 60 days before the next Ramadan | On, only if days are left |
| Backup | Once a month | On |

- At most 2 reminders a day. Each one can be turned off.
- Text names the subject clearly, as the owner chose. Arabic uses "الدورة الشهرية", for example: "موعد الدورة الشهرية المتوقع بعد يومين".
- The first time reminders are turned on, the app says that this text can be seen on a locked phone.
- The late message is calm and does not mention pregnancy.

**Health advice**
- Gentle advice to see a doctor. No diagnosis.
- There is no doctor on the team (owner's decision). Before launch, Claude checks each limit and text against trusted medical sources on the web, and writes the sources in the code. Limits:
  - Bleeding for more than 7 days.
  - No period for 90 days, outside the pregnancy pause.
  - Repeated cycles shorter than 21 days, or longer than 35 days (45 days for teens).
- The same advice is not shown again for 30 days.

**Doctor report**
- PDF with cycle dates, lengths, bleeding and symptoms, for 3, 6 or 12 months.
- Notes, medicine and mood are left out unless she adds them.
- Make-up days are never included.
- She sees a preview, and a warning that a shared file is no longer protected by the app.

**AI helper** (built after the main app works)
- Replaces a doctor and a scholar for general questions (owner's decision). Uses free models through OpenRouter (owner's choice, 2026-12-20, instead of Claude Haiku 5.5). Sources come from a fixed list of trusted links checked by Claude, instead of a paid live web search.
- She types a question. Nothing from her log is sent unless she types it herself.
- Before the first question, a clear page says that the question leaves the phone and goes to OpenRouter. She must agree.
- Each answer is in her language, gives links to its sources, and ends with: "General information from AI. Not a doctor's opinion or a fatwa."
- It does not diagnose, prescribe medicine or give personal rulings. For signs of danger (very heavy bleeding, strong pain, fainting, fever), it says to call 112 or go to a hospital now.
- Answers for teens use simple, suitable words.
- OpenRouter is asked to use only providers that neither keep nor train on the question (Zero Data Retention).
- A small server holds the secret OpenRouter key. The phone never holds it. The server does not save questions or answers.
- At most 20 questions a day per phone. (Default — see Open questions) Free models also allow about 50 questions a day for all users together; after that the helper says it is busy until tomorrow.
- Questions and answers are kept on the phone only, and she can delete them.
- Without internet, the helper says that it needs a connection. The rest of the app still works.

**Look**
- Five light colours, approved by the owner:

| Colour | Code | Used for |
|---|---|---|
| Soft pink | #F8D7E0 | Main colour and period days |
| Lavender | #E6DDF5 | Expected days |
| Peach | #FDE3D3 | Symptoms and mood |
| Mint | #DDF2EA | Make-up days done |
| Cream | #FFF8F0 | Screen background |

- Text and main buttons use dark purple #4A2B45, so text is easy to read on every colour.

**Privacy and safety**
- The health record is stored encrypted on the device. No account, no ads, no tracking.
- Lock with fingerprint, face or a code. It locks again after 1 minute in the background.
- Five wrong codes cause a short wait. Wrong codes never delete data.
- Forgotten code: erase the app data, then restore from a backup file. Nobody can reset the code for her.
- The backup file has its own password, separate from the app code. The owner cannot recover it.
- Restore replaces the current data, after a clear warning. A wrong password or damaged file changes nothing.
- App data is kept out of automatic phone cloud backups. (Default — see Open questions)

**Quality rules (set by the owner)**
- Built with React Native and Expo, for iPhone and Android.
- Reusable components: each button, card or field is made once and used everywhere.
- Responsive design: small phones, large phones and tablets, both text directions, and large text sizes.
- Proper state handling: one source of truth. Every screen has clear loading, empty, error and success states.
- Easy to grow and maintain: prediction and counting rules are separate from screens and have automatic tests.

**Paid consultation** (owner's choice, 2026-12-22)
- 30 minutes with a licensed doctor or a certified sharia specialist for 5 KWD. She pays for the consultation only. No subscription. Every other feature stays free.
- She picks the specialist and a time, goes to the payment page (Tap Payments), and gets a confirmation.
- A time is held for 15 minutes while she pays (Default — see Open questions). It is booked only after Tap confirms the money to our server (webhook). Two people can never book the same time.
- Every payment attempt is saved in a payments table, the single record of money. A booking is paid only when its payment there is captured. Card numbers are never stored; Tap keeps them.
- If the money arrives after the time was lost, the booking is marked for refund.
- The server keeps only her name, one contact, the time and the payment number. Her health record is never sent. She can share the PDF report herself.
- Not for emergencies.
- The public app says "Booking is not open yet" until real specialists, their licences, refund terms and the payment account are ready.

### Later versions
- Fertile days and pregnancy planning (18+).
- Optional encrypted cloud backup.
- Neutral reminder text, and hiding content in the app switcher.
- Pregnancy week tracking, and a partner view.
- Home screen widget, Apple Health and Health Connect.
- More languages.

## 5. Screens

1. Welcome: language and age group
2. Privacy page
3. First questions
4. Unlock
5. Home: cycle day, next period range, quick log button
6. Calendar
7. Daily log
8. History and simple charts
9. Ramadan make-up days counter
10. Doctor report: options and preview
11. Reminders
12. Backup and restore
13. Settings: language, lock, pregnancy pause, delete data, privacy policy, terms
14. AI helper: agreement page, questions and answers, sources
15. Consultation: specialist, time, payment, confirmation

## 6. Data

| Item | Key fields |
|---|---|
| Profile | language, age group, usual cycle length, usual period length |
| Period | start date, end date |
| Daily log | date, bleeding level, pain level, symptoms, mood, medicine, notes |
| Pregnancy pause | start date, end date |
| Ramadan year | Hijri year, start date, end date, first-day answer, last-day answer, suggested days, confirmed days, days added by hand |
| Make-up day | Hijri year, date done |
| Reminder setting | type, on or off, time |
| Advice shown | type, date |
| AI message | date, question, answer, source links |
| AI agreement | date she agreed, version of the agreement text |
| App setting | lock on or off, last backup date, data version |
| Specialist (server) | doctor or sharia specialist, name, licence number, date the licence was checked, active or not |
| Time slot (server) | specialist, start time |
| Booking (server) | time slot, name, contact, amount, status, payment number |
| Payment (server) | booking, Tap reference, amount in fils, KWD, status (started, captured, failed, refunded), failure reason, dates. The record of money. No card numbers |

**Sensitive data**
- Almost everything here is private health data. It must never appear in error logs.
- The app does not ask for a name, phone number, email or location, except a name and one contact when she books a consultation.
- Dates are calendar days without a time zone, so travel does not move them.
- The lock code is never stored as plain text.
- The data version lets an app update upgrade old records without losing them.

## 7. Out of scope for the first version

- Accounts, cloud storage and sync of the health record. The servers are only for the AI helper and for consultation bookings.
- Fertile days, ovulation, and birth control advice.
- Diagnosis. The AI reading her log.
- Religious rulings from the app itself.
- Ads and tracking. Payments for anything except a consultation.
- Website version.

## 8. Success

Store numbers and the OpenRouter bill only. The app sends no usage data. All targets are proposed, for the first 6 months.

| Goal | Measure | Target |
|---|---|---|
| People find it | Downloads in both stores | 1,000 |
| People like it | Average rating | 4.5 or more |
| People trust it | Reviews that report lost or leaked data | 0 |
| It is stable | Crash-free sessions, from store reports | 99.5% |
| AI cost stays low | OpenRouter bill per month | Under 20 USD |

## 9. Open questions

**Safety and trust**
1. Decided: no doctor and no scholar check the app's own content. (Specialists only give paid consultations, decided 2026-12-22.) Claude checks health limits and make-up rules against web sources, and the AI helper answers questions. Every answer and limit says it is not a doctor's opinion or a fatwa.
2. Is 20 AI questions a day per phone the right limit? What monthly OpenRouter spending limit should be set? (Default: 20 USD)
3. Ages 13–17 are allowed (decided). Before adding each new country, check its rules for minors and health data, and the age rules of both stores.
4. Is it right to keep app data out of automatic phone cloud backups? It is more private, but only the backup file can then save her record. (Default: yes)
5. Decided: reminders show clear text. Neutral text stays in later versions.

**Product**

6. Colours are decided. What is the logo? Is the name "Woman B" free to use in both stores and as a trademark?
7. Is the main goal right: next period dates plus symptom tracking? (Default, the question was not answered)
8. Is device-only storage right? (Default, the question was not answered)

**Money**

9. Who pays the yearly Apple developer fee, the one-time Google fee and the OpenRouter bill?
13. Claude Haiku 5.5's price must be checked on openrouter.ai before the AI helper is connected.
14. The AI helper's server will run on Vercel. Connecting it needs the owner's OK at that milestone.

**Paid consultation**

15. Who are the doctor and the sharia specialist? Proof of licence, agreements and real working times.
16. What do Kuwait's rules say about remote medical consultations?
17. Is 18+ the right age? Is a 15-minute hold right? (Defaults)
18. What are the cancellation and refund terms?
19. How does the consultation take place: phone or video?
20. How long are bookings kept before they are deleted?
21. Do both stores allow Tap for live one-to-one consultations?

**Launch**

10. Which countries come first? (Default: Kuwait, then the Gulf)
11. Will the store accounts be personal or in a company name?
12. Which address will receive support messages and privacy questions?
