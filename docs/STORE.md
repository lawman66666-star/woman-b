# Store listing — Woman B

Everything the App Store and Google Play ask for, ready to paste.
Owner fills the items marked **(owner)**.

## 1. Basics

| Item | Value |
|---|---|
| App ID (both stores) | `com.womanb.app` (cannot change after the first upload) |
| Category | Health & Fitness (both stores) |
| Price | Free, no ads. Paid consultation (5 KWD, 30 minutes) is planned, see section 6 |
| Languages | Arabic (main), English |
| Privacy policy link | https://woman-b.vercel.app/policy |
| Terms link | https://woman-b.vercel.app/terms |
| Support email | lawman6666@hotmail.com (also in the privacy policy and terms) |
| Developer name shown | **(owner)** personal name or company (PRD question 11) |
| First countries | Kuwait, then the Gulf (PRD default, question 10) |
| Icon | `assets/images/icon.png` (1024×1024, made by `scripts/make-icons.mjs`) |
| Google feature picture | `assets/images/store-feature.png` (1024×500) |
| Screenshots | **(owner)** take them on the phone from the test build (Arabic and English). Apple: iPhone 6.9" screenshots. Google: at least 2 phone screenshots. Use made-up data only. |

## 2. Store texts

Limits: name 30 characters, Apple subtitle 30, Google short description 80, Apple keywords 100, long description 4000.

### Arabic

- **Name:** ومن بي: متابعة الدورة
- **Subtitle (Apple):** دورتك الشهرية بخصوصية تامة
- **Short description (Google):** تابعي دورتك الشهرية وأعراضك، وبياناتك تبقى على هاتفك فقط.
- **Keywords (Apple):** دورة,الدورة الشهرية,حيض,تقويم,أعراض,قضاء رمضان,تذكير,صحة المرأة,خصوصية
- **Long description:**

ومن بي (WOMAN B) تطبيق مجاني لمتابعة الدورة الشهرية، بالعربية والإنجليزية، وسجلك الصحي يبقى على هاتفك فقط.

ماذا يقدّم لكِ؟
• موعد الدورة القادمة كمدى من الأيام، يتحسّن كلما سجّلتِ أكثر.
• سجل يومي: النزول، والألم، والأعراض، والمزاج، والأدوية، والملاحظات.
• تقويم وسجل سابق مع رسوم بسيطة.
• تنبيهات صحية عامة عندما تخرج دورتك عن المعتاد، مع مصادرها.
• عدّاد أيام قضاء رمضان.
• تقرير للطبيبة بصيغة PDF، تختارين ما يدخل فيه.
• تذكيرات على الهاتف نفسه، ويمكن إيقاف أي تذكير.
• قفل بالبصمة أو الوجه أو رمز.
• نسخة احتياطية مقفلة بكلمة سر تختارينها.
• مساعد ذكي يجيب عن الأسئلة العامة مع مصادر موثوقة.

خصوصيتك أولًا
• لا حساب، ولا إعلانات، ولا تتبّع.
• سجلك الصحي لا يخرج من هاتفك، ولا نملك نسخة منه.
• المساعد الذكي يرسل السؤال الذي تكتبينه فقط، بعد موافقتك.

تنبيه: التطبيق ليس وسيلة لمنع الحمل، ولا يغني عن الطبيبة، ولا يقدّم فتوى.

### English

- **Name:** Woman B: Period Tracker
- **Subtitle (Apple):** Your cycle, kept private
- **Short description (Google):** Track your period and symptoms. Your data stays on your phone only.
- **Keywords (Apple):** period,cycle,tracker,menstrual,calendar,symptoms,ramadan,reminder,women health,private
- **Long description:**

Woman B is a free period tracker in Arabic and English. Your health record stays on your phone only.

What it does
• Your next period as a range of days, better the more you log.
• Daily log: bleeding, pain, symptoms, mood, medicine and notes.
• Calendar and history with simple charts.
• General health notes, with sources, when your cycle is outside the usual range.
• A Ramadan make-up days counter.
• A PDF report for your doctor, with only what you choose.
• Reminders made on the phone itself. Turn any of them off.
• Lock with fingerprint, face or a code.
• A backup file locked with a password you choose.
• An AI helper for general questions, with trusted sources.

Privacy first
• No account, no ads, no tracking.
• Your health record never leaves your phone, and we have no copy.
• The AI helper sends only the question you type, after you agree.

Note: the app is not birth control, does not replace a doctor and does not give religious rulings.

## 3. Apple: App Privacy answers

- **Do you or your partners collect data from this app?** No → "Data Not Collected".
  - Why: the health record stays on the phone. The AI helper's question goes to our server and OpenRouter only to make the answer at that moment, and nobody keeps it (Zero Data Retention). Apple does not count data used only in real time and not kept.
- **Tracking:** No.
- **Export compliance (encryption):** `ITSAppUsesNonExemptEncryption` is set to `false` in `app.json`. The app uses only standard encryption (HTTPS, and locking data on the phone), which Apple's export rules treat as exempt. **(owner)** confirm this when App Store Connect asks.
- **Age rating:** answer "Medical/Treatment Information: Infrequent/Mild". Everything else: None. No web browser, no user chat, no ads.

## 4. Google Play: Data safety answers

Google counts anything that leaves the phone, even for a moment, so we declare the AI question.

| Question | Answer |
|---|---|
| Does the app collect or share user data? | Yes (collect only) |
| Data types | App activity → Other user-generated content; Health and fitness → Health info (the question may mention her health) |
| Collected or shared? | Collected, not shared (OpenRouter works for us as a service provider) |
| Processed ephemerally? | Yes |
| Required or optional? | Optional (only if she uses the AI helper) |
| Purpose | App functionality |
| Encrypted in transit? | Yes (HTTPS) |
| Can users ask to delete data? | Nothing is kept on our side. Data on the phone is deleted in Settings or by removing the app. |

Other Google forms:
- **Health apps declaration:** choose "Menstrual or reproductive health" (period tracking).
- **Content rating (IARC):** no violence, no user chat, no ads; medical information yes.
- **Target audience:** 13 and over. The app is not made for children under 13 and stops them at the first screen.
- **Ads:** No.
- **New personal account:** Google may require a closed test with a minimum number of testers before going public (see M22).

## 5. Owner steps (in order)

1. Make the support email.
2. Make a free Expo account at https://expo.dev (needed for EAS Build).
3. Google: open a Play Console account (one-time fee; check the price on the official site).
4. Apple: join the Apple Developer Program (yearly fee; check the price on the official site).
5. Tell Claude when each account is ready. Claude then runs `eas build` and you sign in yourself when asked. Never paste a password in the chat.

## 6. Paid consultation (add only when booking works)

The stores refuse a listing that promises a feature that does not work. The consultation button shows on the website only for now. When booking opens, add these lines to the long descriptions.

**Arabic**

استشارة مع مختص (اختيارية ومدفوعة)
• 30 دقيقة مع طبيب مختص أو مختص شرعي موثّق مقابل 5 دنانير كويتية.
• الدفع للاستشارة فقط، دون اشتراك. لمن عمرها 18 سنة فأكثر.

ثم غيّر سطر التنبيه إلى: التطبيق ليس وسيلة لمنع الحمل، ومعلوماته العامة لا تغني عن الطبيبة وليست فتوى.

**English**

Talk to a specialist (optional, paid)
• 30 minutes with a specialist doctor or a certified sharia specialist for 5 Kuwaiti dinars.
• You pay for the consultation only. There is no subscription. For ages 18 and over.

Then change the note to: the app is not birth control, and its general information does not replace a doctor or a religious ruling.

**Before opening, the owner needs**
1. Signed agreements with the doctor and the sharia specialist, with proof of their licences.
2. A check of Kuwait's rules for remote medical consultations.
3. Cancellation and refund terms.
4. A Tap Payments merchant account. Test keys first.
5. New privacy answers for both stores (sections 3 and 4): booking and payment collect data, so "Data Not Collected" will no longer be true.
6. A check of both stores' payment rules for live one-to-one consultations.
