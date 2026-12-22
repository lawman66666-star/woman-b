// Every number the rules use lives here, so it can be checked and changed in one place.

// First questions (PRD "Start"). What she can type for her usual lengths.
export const cycleLengthInput = { min: 15, max: 60 } as const;
export const periodLengthInput = { min: 1, max: 14 } as const;

// Used when she answers "I don't know" (PRD: 28 days for the cycle).
// The period length default is our assumption: a common middle value.
export const defaultCycleLength = 28;
export const defaultPeriodLength = 5;

// How far back the "last period started" answer may go.
export const lastPeriodMaxDaysAgo = 365;


// PRD: if a period has no end date after 10 days, the app asks if it ended.
// It never sets the end by itself.
export const askIfEndedAfterDays = 10;

// Prediction (PRD "Prediction").
// Uses the average of the last 6 full cycles.
export const predictionCycles = 6;
// With fewer full cycles than this, the screen says "early estimate".
export const minCyclesForHistory = 2;
// The range is the expected day plus or minus this many days.
// Early estimate: a fixed, wider range. History: grows with how much her cycles change.
export const earlyRangeHalfWidth = 3;
export const historyRangeHalfWidth = { min: 2, max: 7 } as const;
// Shortest and longest cycle differ by more than this: the estimate is less certain.
// FIGO (used in NHS guidance) calls a spread of up to 7 to 9 days regular; we use the middle, 8.
// Checked again 2026-12-20 (M20). NHS irregular-periods page: gaps under 21 or over 35 days are irregular.
export const irregularSpreadDays = 8;

// Daily log: longest texts she can type.
export const medicineMaxLength = 200;
export const notesMaxLength = 1000;

// History screen: how many recent cycles and periods the charts show.
export const historyItems = 12;

// Ramadan make-up days (PRD "Ramadan make-up days counter").
// Bleeding longer than this stops adding days: schools of law differ (10 or 15 days),
// so the app asks her to check with a scholar and set the number herself.
export const makeupMaxBleedingDays = 10;
// Most days one Ramadan can give: a month has 29 or 30 days.
export const ramadanMaxDays = 30;
// She can move the Ramadan start or end by this many days, to match her country.
export const ramadanShiftMax = 1;
// How many older years she can add days for by hand.
export const makeupOlderYears = 15;

// Health advice (PRD "Health advice"). Gentle advice to see a doctor, never a diagnosis.
// No doctor on the team: checked 2026-12-20 against these sources, to check again before launch.
// - ACOG Committee Opinion 651, "Menstruation in Girls and Adolescents: Using the Menstrual Cycle
//   as a Vital Sign" (pubmed.ncbi.nlm.nih.gov/26595586): teen cycles 21–45 days, bleeding over
//   7 days, and no period for 3 months need a check.
// - NHS, Periods (nhs.uk/conditions/periods): cycles 21–35 days; bleeding usually 2–7 days.
// - FIGO definitions used in NHS guidance (rightdecisions.scot.nhs.uk, abnormal uterine bleeding):
//   normal frequency 24–38 days, prolonged bleeding over 8 days. We use the PRD's stricter 7 days.
export const adviceBleedingDays = 7; // advice when a period lasts more than this
export const adviceNoPeriodDays = 90; // advice after this many days without a period, outside a pause
export const adviceCycleRange = {
  adult: { min: 21, max: 35 },
  teen: { min: 21, max: 45 },
} as const;
// "Repeated" short or long cycles: at least this many of her last few full cycles. Our assumption.
export const adviceCyclesChecked = 3;
export const adviceCyclesNeeded = 2;
// The same advice is not shown again for this many days (PRD).
export const adviceQuietDays = 30;

// Reminders (PRD "Reminders"). All made on the phone, no server.
export const reminderSoonDaysBefore = 2; // before the start of the expected range
export const reminderLateDaysAfter = 3; // after the end of the expected range, once
export const reminderMakeupDaysBefore = 60; // before the next Ramadan, only if days are left
export const remindersPerDay = 2;
// Reminders are planned this many days ahead, and planned again each time the app opens or data changes.
// Phones keep a limited number of waiting reminders (iOS about 64), so we stay well under it.
export const reminderPlanDays = 30;
export const reminderDefaultTime = { hour: 9, minute: 0 };
export const reminderDailyDefaultTime = { hour: 21, minute: 0 }; // shown when she first picks a time
export const reminderMinuteStep = 5;

// Doctor report (PRD "Doctor report").
export const reportMonths = [3, 6, 12] as const;
export const reportPage = { width: 595, height: 842 }; // A4 in points (72 per inch)

// App lock (PRD "Privacy and safety").
export const lockCodeLength = { min: 4, max: 8 };
export const lockWrongTries = 5; // wrong codes before a wait
export const lockWaitSeconds = [30, 60, 300, 900]; // each wait is longer, up to 15 minutes
export const lockAfterBackgroundMs = 60_000; // locks again after 1 minute away
export const lockHashRounds = 1000; // the code is hashed many times, never stored as plain text

// Backup file (PRD "Privacy and safety"). The password is separate from the lock code.
export const backupPasswordLength = { min: 8, max: 64 };
export const backupKdfRounds = 100_000; // slows down anyone guessing the password
export const backupReminderDays = 30; // monthly reminder after the last backup
export const backupFirstReminderDays = 7; // first reminder, counted from the first open

// AI helper (PRD "AI helper"). The daily limit is counted on the phone. Free models only (M19),
// so there is no cost. 20 a day is the default, not yet the owner's choice.
export const aiQuestionsPerDay = 20;
export const aiQuestionLength = { min: 3, max: 500 };
export const aiAgreementVersion = 2; // raise when the agreement text changes, so she agrees again

// Paid consultation (owner's choice, 2026-12-22): one paid session, no automatic renewal.
// The 18+ limit is a default, not yet the owner's choice.
export const consultation = { price: 5, minutes: 30, minAge: 18 };

// Times come from the booking server. They are shown in Kuwait time, which has no daylight saving.
export const kuwaitUtcOffsetMinutes = 180;
export const bookingRequestTimeoutMs = 30_000;
// The owner's bookings page asks the server again this often while it is open.
export const adminRefreshMs = 15_000;
