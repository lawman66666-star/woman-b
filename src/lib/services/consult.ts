import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import type { FreeSlot } from '@/lib/rules/booking';
import { bookingRequestTimeoutMs } from '@/lib/rules/limits';

// The booking server: a Supabase Edge Function (supabase/functions/consult). Its address is public;
// the Tap key stays on the server. Only the name, one contact and the chosen time are sent, never health data.
const consultUrl = 'https://lynredlijvvilvfxqczp.supabase.co/functions/v1/consult';

export type BookingErrorCode = 'taken' | 'invalid' | 'closed' | 'offline' | 'server' | 'code';
export class BookingError extends Error {
  constructor(public code: BookingErrorCode) {
    super(code);
  }
}

export type BookingResult = {
  booking: 'held' | 'paid' | 'expired' | 'cancelled' | 'refund_due' | 'refunded';
  payment: 'initiated' | 'captured' | 'failed' | 'refunded';
  kind: FreeSlot['kind'];
  startsAt: string;
};

const codeFor = (status: number): BookingErrorCode =>
  status === 401 ? 'code' : status === 409 ? 'taken' : status === 400 || status === 404 ? 'invalid' : status === 503 ? 'closed' : 'server';

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), bookingRequestTimeoutMs);
  let res: Response;
  try {
    res = await fetch(`${consultUrl}/${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new BookingError('offline');
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new BookingError(codeFor(res.status));
  return (await res.json()) as T;
}

export const fetchFreeSlots = async () => (await call<{ slots: FreeSlot[] }>('slots')).slots;

export const fetchBookingResult = (tapId: string) =>
  call<BookingResult>(`status?tap_id=${encodeURIComponent(tapId)}`);

// Where Tap sends her back after paying. The server accepts only our own addresses.
export function returnUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.origin}/consultation`;
  return Linking.createURL('/consultation');
}

// Holds the time and returns the address of Tap's payment page.
export async function startBooking(input: { slotId: string; name: string; contact: string; lang: 'ar' | 'en' }) {
  const { paymentUrl } = await call<{ paymentUrl: string }>('book', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...input, returnUrl: returnUrl() }),
  });
  return paymentUrl;
}

export async function openPaymentPage(url: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(url);
  else await Linking.openURL(url);
}

export type AdminBooking = {
  id: string;
  createdAt: string;
  kind: FreeSlot['kind'];
  startsAt: string;
  name: string;
  contact: string;
  booking: BookingResult['booking'];
  payment: BookingResult['payment'] | null;
  fils: number;
  reason: string | null;
};

// The owner's list. The code is the ADMIN_CODE secret she set in Supabase; it is kept only in memory.
export const fetchAdminBookings = async (code: string) =>
  (await call<{ bookings: AdminBooking[] }>('admin', { headers: { 'x-admin-code': code } })).bookings;
