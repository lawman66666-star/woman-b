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
// Common medical guidance calls a spread above 7 to 9 days irregular. To check before launch.
export const irregularSpreadDays = 8;

// Daily log: longest texts she can type.
export const medicineMaxLength = 200;
export const notesMaxLength = 1000;

// History screen: how many recent cycles and periods the charts show.
export const historyItems = 12;
