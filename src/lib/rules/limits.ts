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
