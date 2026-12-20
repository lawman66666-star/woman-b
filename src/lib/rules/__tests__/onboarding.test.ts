import { canUseApp, checkFirstAnswers, lengthsOrDefaults } from '../onboarding';

const today = '2026-12-20';

describe('age check', () => {
  it('stops under 13 and lets 13-17 and 18+ continue', () => {
    expect(canUseApp('under13')).toBe(false);
    expect(canUseApp('teen')).toBe(true);
    expect(canUseApp('adult')).toBe(true);
  });
});

describe('first answers', () => {
  it('accepts "I don\'t know" for every answer', () => {
    expect(checkFirstAnswers({ lastPeriodStart: null, cycleLength: null, periodLength: null }, today)).toEqual([]);
  });

  it('accepts normal answers', () => {
    expect(checkFirstAnswers({ lastPeriodStart: '2026-12-01', cycleLength: 30, periodLength: 6 }, today)).toEqual([]);
  });

  it('refuses a start date in the future or more than a year ago', () => {
    expect(checkFirstAnswers({ lastPeriodStart: '2026-12-21', cycleLength: null, periodLength: null }, today)).toEqual(['dateInFuture']);
    expect(checkFirstAnswers({ lastPeriodStart: '2025-12-19', cycleLength: null, periodLength: null }, today)).toEqual(['dateTooOld']);
  });

  it('refuses lengths outside the allowed range, or a period as long as the cycle', () => {
    expect(checkFirstAnswers({ lastPeriodStart: null, cycleLength: 10, periodLength: 20 }, today)).toEqual([
      'cycleOutOfRange',
      'periodOutOfRange',
      'periodLongerThanCycle',
    ]);
  });

  it('uses 28 and 5 days for "I don\'t know", and marks the cycle as an estimate', () => {
    expect(lengthsOrDefaults({ cycleLength: null, periodLength: null })).toEqual({ cycleLength: 28, periodLength: 5, isEstimate: true });
    expect(lengthsOrDefaults({ cycleLength: 32, periodLength: null })).toEqual({ cycleLength: 32, periodLength: 5, isEstimate: false });
  });
});
