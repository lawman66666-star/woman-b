import { bookingDays, bookingTimes } from '../booking';

describe('booking times', () => {
  it('starts tomorrow and skips Friday and Saturday', () => {
    // 2026-12-23 is a Wednesday.
    expect(bookingDays('2026-12-23')).toEqual([
      '2026-12-24',
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
    ]);
  });

  it('gives 30-minute times that end by the closing hour', () => {
    expect(bookingTimes()).toEqual(['17:00', '17:30', '18:00', '18:30', '19:00', '19:30']);
  });
});
