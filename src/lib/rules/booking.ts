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

// One state per booking for the owner's list, from the booking and its latest payment.
export type AdminState = 'awaiting' | 'paid' | 'failed' | 'expired' | 'refundDue' | 'refunded' | 'cancelled';

export function adminState(booking: string, payment: string | null): AdminState {
  if (booking === 'paid') return 'paid';
  if (booking === 'refund_due') return 'refundDue';
  if (booking === 'refunded') return 'refunded';
  if (booking === 'expired') return 'expired';
  if (payment === 'failed') return 'failed';
  if (booking === 'held') return 'awaiting';
  return 'cancelled';
}

// The badge colour of each state. The label always says the state too, so colour is never the only sign.
export const adminTone = {
  awaiting: 'surfaceSoft',
  paid: 'success',
  failed: 'surface',
  expired: 'accent',
  refundDue: 'accent',
  refunded: 'surfaceSoft',
  cancelled: 'surface',
} as const satisfies Record<AdminState, 'surface' | 'surfaceSoft' | 'accent' | 'success'>;
