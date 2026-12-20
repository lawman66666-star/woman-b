import { adviceToRecord, adviceToShow, findAdvice, type AdviceInput } from '../advice';

const base: AdviceInput = { periods: [], pauses: [], ageGroup: 'adult', answeredLastPeriodStart: null, today: '2026-12-20' };

describe('findAdvice', () => {
  it('an 8-day period gives advice, a 7-day one does not', () => {
    expect(findAdvice({ ...base, periods: [{ start: '2026-12-01', end: '2026-12-08' }] })).toEqual(['longBleeding']);
    expect(findAdvice({ ...base, periods: [{ start: '2026-12-01', end: '2026-12-07' }] })).toEqual([]);
  });

  it('a period still going on day 8 gives advice', () => {
    expect(findAdvice({ ...base, periods: [{ start: '2026-12-13', end: null }] })).toEqual(['longBleeding']);
  });

  it('only the latest period counts for long bleeding', () => {
    const periods = [
      { start: '2026-11-01', end: '2026-11-10' },
      { start: '2026-11-29', end: '2026-12-03' },
    ];
    expect(findAdvice({ ...base, periods })).toEqual([]);
  });

  it('no period for 90 days gives advice, 89 days does not', () => {
    expect(findAdvice({ ...base, periods: [{ start: '2026-09-21', end: '2026-09-25' }] })).toEqual(['noPeriod']);
    expect(findAdvice({ ...base, periods: [{ start: '2026-09-22', end: '2026-09-26' }] })).toEqual([]);
  });

  it('uses her first answer when nothing is logged yet', () => {
    expect(findAdvice({ ...base, answeredLastPeriodStart: '2026-09-01' })).toEqual(['noPeriod']);
  });

  it('says nothing during a pregnancy pause, and counts again from the end of a pause', () => {
    const periods = [{ start: '2026-01-01', end: '2026-01-05' }];
    expect(findAdvice({ ...base, periods, pauses: [{ start: '2026-02-01', end: null }] })).toEqual([]);
    expect(findAdvice({ ...base, periods, pauses: [{ start: '2026-02-01', end: '2026-11-01' }] })).toEqual([]);
    expect(findAdvice({ ...base, periods, pauses: [{ start: '2026-02-01', end: '2026-09-01' }] })).toEqual(['noPeriod']);
  });

  it('two short cycles in the last three give advice, one does not', () => {
    const periods = ['2026-10-01', '2026-10-19', '2026-11-16', '2026-12-04'].map((start) => ({ start, end: start }));
    expect(findAdvice({ ...base, periods })).toEqual(['shortCycles']);
    const once = ['2026-09-20', '2026-10-19', '2026-11-16', '2026-12-04'].map((start) => ({ start, end: start }));
    expect(findAdvice({ ...base, periods: once })).toEqual([]);
  });

  it('40-day cycles are long for an adult, but fine for a teen (up to 45)', () => {
    const periods = ['2026-08-23', '2026-10-02', '2026-11-11', '2026-12-18'].map((start) => ({ start, end: start }));
    expect(findAdvice({ ...base, periods })).toEqual(['longCycles']);
    expect(findAdvice({ ...base, periods, ageGroup: 'teen' })).toEqual([]);
  });

  it('a gap that touches a pause is not a long cycle', () => {
    const periods = ['2026-03-01', '2026-11-01', '2026-12-18'].map((start) => ({ start, end: start }));
    const pauses = [{ start: '2026-04-01', end: '2026-10-01' }];
    expect(findAdvice({ ...base, periods, pauses })).toEqual([]);
  });
});

describe('adviceToShow', () => {
  it('shows new advice, keeps it for the rest of the day, then waits 30 days', () => {
    expect(adviceToShow(['longBleeding'], [], '2026-12-20')).toEqual(['longBleeding']);
    const shown = [{ id: 'longBleeding' as const, date: '2026-12-20' }];
    expect(adviceToShow(['longBleeding'], shown, '2026-12-20')).toEqual(['longBleeding']);
    expect(adviceToShow(['longBleeding'], shown, '2026-12-21')).toEqual([]);
    expect(adviceToShow(['longBleeding'], shown, '2027-01-18')).toEqual([]);
    expect(adviceToShow(['longBleeding'], shown, '2027-01-19')).toEqual(['longBleeding']);
  });

  it('records advice only once a day', () => {
    const shown = [{ id: 'longBleeding' as const, date: '2026-12-20' }];
    expect(adviceToRecord(['longBleeding', 'noPeriod'], shown, '2026-12-20')).toEqual(['noPeriod']);
  });
});
