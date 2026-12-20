import { checkDailyLog, emptyLog, isEmptyLog, parseSymptoms, tidyLog, type DailyLog } from '../dailyLog';

const today = '2026-12-20';
const day = (over: Partial<DailyLog> = {}): DailyLog => ({ ...emptyLog('2026-12-19'), ...over });

describe('daily log rules', () => {
  it('accepts a normal day', () => {
    expect(
      checkDailyLog(day({ bleeding: 'light', pain: 'mild', symptoms: ['cramps'], mood: 'calm' }), today),
    ).toEqual([]);
  });

  it('refuses a future day', () => {
    expect(checkDailyLog(day({ date: '2026-12-21', mood: 'happy' }), today)).toEqual(['dateInFuture']);
  });

  it('refuses values that are not in the lists', () => {
    const bad = { ...day(), symptoms: ['fever'] } as unknown as DailyLog;
    expect(checkDailyLog(bad, today)).toEqual(['valueInvalid']);
  });

  it('refuses texts that are too long', () => {
    expect(checkDailyLog(day({ medicine: 'x'.repeat(201), notes: 'y'.repeat(1001) }), today)).toEqual([
      'medicineTooLong',
      'notesTooLong',
    ]);
  });

  it('treats a day with only spaces as empty', () => {
    expect(isEmptyLog(day({ notes: '   ' }))).toBe(true);
    expect(isEmptyLog(day({ pain: 'none' }))).toBe(false);
  });

  it('tidies texts and symptom order', () => {
    expect(tidyLog(day({ symptoms: ['nausea', 'cramps', 'nausea'], medicine: ' ibuprofen ' }))).toMatchObject({
      symptoms: ['cramps', 'nausea'],
      medicine: 'ibuprofen',
    });
  });

  it('reads stored symptoms safely', () => {
    expect(parseSymptoms('["acne","unknown"]')).toEqual(['acne']);
    expect(parseSymptoms('not json')).toEqual([]);
  });
});
