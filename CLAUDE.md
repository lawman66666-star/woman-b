# Woman B (ومن بي)

A free, private period tracker for phones, in Arabic and English. The health record stays on the phone. Optional paid consultation (5 KWD, 30 minutes) with a doctor or a sharia specialist.

## Read first
- [docs/PRD.md](docs/PRD.md): what we are building and why.
- [docs/PLAN.md](docs/PLAN.md): milestones, tables and stack.

## Stack
All app code is in `src/` (`@/` = `src/`), so the paths below are inside it.
- `app/`: React Native + Expo, TypeScript, Expo Router (screens)
- `components/ui/`: reusable parts. Screens are built only from these.
- `lib/rules/`: prediction, make-up days and health limits, with Jest tests
- `lib/db/`, `lib/store/`: SQLite on the phone, one Zustand store
- `server/`: the AI helper function on Vercel (OpenRouter, free models)
- `supabase/`: consultations on Supabase project `woman-b`. `migrations/` holds bookings and payments; `functions/consult` is the booking and Tap server (logic and tests in `functions/_shared`)
- Expo changes often: read docs.expo.dev before using an Expo API.

## How to work
1. **One milestone at a time.** Finish the current milestone in PLAN.md before starting the next.
2. **Plan before you build.** Explain the milestone in simple Arabic and get the owner's OK before writing code.
3. **After each milestone:**
   - Check it works by doing its "Try it" step, and run the tests.
   - Explain the changes in simple Arabic, English terms in brackets.
   - Commit to local Git without asking. Ask before every push to GitHub.
   - Tick the milestone's box in PLAN.md.
4. **Never change docs/PRD.md without asking the owner first.**
5. Ask before connecting Vercel, OpenRouter, Supabase or Tap, and before using any key.

## Rules from the plan
- The health record never leaves the phone. Never put health data in logs or crash reports. The AI helper sends only the question she typed.
- The OpenRouter key lives only in `.env.local` and Vercel settings. Never in the phone app, git or chat.
- Every text is in both `lib/i18n/ar.json` and `en.json`. Use `start`/`end` in styles, never `left`/`right`.
- Colours only from `lib/theme`: #F8D7E0, #E6DDF5, #FDE3D3, #DDF2EA, #FFF8F0, text #4A2B45.
- Rules in `lib/rules` are pure functions with tests. Numbers live in `lib/rules/limits.ts`.
- Screens change data only through store actions, and show loading, empty and error states with `StateView`.
- Consultations: the `payment` table is the only record of money. A booking is `paid` only through `confirm_payment`, called by our server after it reads the charge from Tap itself (webhook signature checked first). Never mark a booking paid from the app or the browser.
- Never store card numbers. Keep only Tap's reference, the amount in fils and the status.
- Supabase tables have RLS and no policies: only the server (service_role) reaches them. `TAP_SECRET_KEY` lives only in Supabase Edge Function secrets (owner's choice). Never in code, git or chat. Test keys first.
- The owner's page `/admin` only reads bookings. It opens with `ADMIN_CODE` (Supabase secret, 16+ characters), kept in memory only. Never add a way to change payment states from it.
- Bookings hold a name and one contact, never health data. The trial booking page shows only in development (`__DEV__`) until M25.
