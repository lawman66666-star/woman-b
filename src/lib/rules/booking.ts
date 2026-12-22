import { addDays, weekdayOf, type IsoDate } from './dates';
import { consultation, consultationTimes } from './limits';

// The next working days she can book, starting tomorrow.
export function bookingDays(today: IsoDate): IsoDate[] {
  const days: IsoDate[] = [];
  for (let day = addDays(today, 1); days.length < consultationTimes.daysShown; day = addDays(day, 1)) {
    if (consultationTimes.weekdays.includes(weekdayOf(day))) days.push(day);
  }
  return days;
}

// Start times in one day, as "HH:MM". The last consultation ends by the closing hour.
export function bookingTimes(): string[] {
  const { fromHour, toHour } = consultationTimes;
  const times: string[] = [];
  for (let at = fromHour * 60; at + consultation.minutes <= toHour * 60; at += consultation.minutes) {
    times.push(`${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`);
  }
  return times;
}
