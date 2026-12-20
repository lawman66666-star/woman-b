import { addDays, daysBetween, isIsoDate, type IsoDate } from './dates';
import {
  cycleLengthInput,
  defaultCycleLength,
  defaultPeriodLength,
  lastPeriodMaxDaysAgo,
  periodLengthInput,
} from './limits';

export type AgeGroup = 'under13' | 'teen' | 'adult';

// PRD: under 13 sees a kind message and cannot continue. 13-17 and 18+ continue.
export function canUseApp(group: AgeGroup): boolean {
  return group !== 'under13';
}

// Each answer is a value, or null for "I don't know".
export type FirstAnswers = {
  lastPeriodStart: IsoDate | null;
  cycleLength: number | null;
  periodLength: number | null;
};

export type AnswerProblem = 'dateInFuture' | 'dateTooOld' | 'dateInvalid' | 'cycleOutOfRange' | 'periodOutOfRange' | 'periodLongerThanCycle';

export function checkFirstAnswers(answers: FirstAnswers, today: IsoDate): AnswerProblem[] {
  const problems: AnswerProblem[] = [];
  const { lastPeriodStart, cycleLength, periodLength } = answers;

  if (lastPeriodStart !== null) {
    if (!isIsoDate(lastPeriodStart)) problems.push('dateInvalid');
    else if (daysBetween(lastPeriodStart, today) < 0) problems.push('dateInFuture');
    else if (daysBetween(lastPeriodStart, today) > lastPeriodMaxDaysAgo) problems.push('dateTooOld');
  }
  if (cycleLength !== null && !inRange(cycleLength, cycleLengthInput)) problems.push('cycleOutOfRange');
  if (periodLength !== null && !inRange(periodLength, periodLengthInput)) problems.push('periodOutOfRange');
  if (cycleLength !== null && periodLength !== null && periodLength >= cycleLength) {
    problems.push('periodLongerThanCycle');
  }
  return problems;
}

function inRange(n: number, r: { min: number; max: number }) {
  return Number.isInteger(n) && n >= r.min && n <= r.max;
}

// The earliest date she may pick for her last period.
export function earliestLastPeriod(today: IsoDate): IsoDate {
  return addDays(today, -lastPeriodMaxDaysAgo);
}

// Lengths to use when she said "I don't know". Her own answers are kept as null
// in the database, so we always know which numbers she gave.
export function lengthsOrDefaults(answers: Pick<FirstAnswers, 'cycleLength' | 'periodLength'>) {
  return {
    cycleLength: answers.cycleLength ?? defaultCycleLength,
    periodLength: answers.periodLength ?? defaultPeriodLength,
    isEstimate: answers.cycleLength === null,
  };
}
