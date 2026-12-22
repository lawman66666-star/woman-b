import type { IsoDate } from './dates';
import { kuwaitUtcOffsetMinutes } from './limits';

// A free time from the booking server. startsAt is an ISO time in UTC.
export type FreeSlot = { id: string; kind: 'doctor' | 'scholar'; nameAr: string; nameEn: string; startsAt: string };

const kuwait = (iso: string) => new Date(Date.parse(iso) + kuwaitUtcOffsetMinutes * 60_000).toISOString();

// The calendar day and the clock time in Kuwait, whatever the phone's own time zone.
export const kuwaitDay = (iso: string) => kuwait(iso).slice(0, 10) as IsoDate;
export const kuwaitTime = (iso: string) => kuwait(iso).slice(11, 16);

// Free times of one kind of specialist, grouped by Kuwait day, earliest first.
export function slotsByDay(slots: FreeSlot[], kind: FreeSlot['kind']): { day: IsoDate; slots: FreeSlot[] }[] {
  const days = new Map<IsoDate, FreeSlot[]>();
  for (const slot of [...slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
    if (slot.kind !== kind) continue;
    const day = kuwaitDay(slot.startsAt);
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  return [...days].map(([day, list]) => ({ day, slots: list }));
}

// Which kinds of specialist have at least one free time.
export const kindsWithSlots = (slots: FreeSlot[]) =>
  (['doctor', 'scholar'] as const).filter((kind) => slots.some((s) => s.kind === kind));
