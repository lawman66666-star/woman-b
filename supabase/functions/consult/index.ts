// Supabase Edge Function "consult": booking and Tap payments for paid consultations.
// TAP_SECRET_KEY is set by the owner in Supabase (Edge Functions > Secrets). Never in code, git or chat.
// eslint-disable-next-line import/no-unresolved -- Deno loads npm: packages itself
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

import { handleRequest, type AdminRow, type Ctx, type StatusRow } from '../_shared/consult.ts';
import type { TapCharge } from '../_shared/tap.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
const serverKey = secretKeys.default ?? Object.values(secretKeys)[0] ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const tapKey = Deno.env.get('TAP_SECRET_KEY') ?? '';
const adminCode = Deno.env.get('ADMIN_CODE') ?? ''; // set by the owner in Supabase secrets, never in code

const sb = createClient(supabaseUrl, serverKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

async function tapFetch(method: 'GET' | 'POST', path: string, body?: unknown, lang = 'ar'): Promise<TapCharge> {
  const res = await fetch(`https://api.tap.company${path}`, {
    method,
    headers: { Authorization: `Bearer ${tapKey}`, 'Content-Type': 'application/json', lang_code: lang },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`tap ${res.status}`);
  return (await res.json()) as TapCharge;
}

const ctx: Ctx = {
  cfg: {
    secretKey: tapKey,
    webhookUrl: `${supabaseUrl}/functions/v1/consult/webhook`,
    allowedReturns: [
      'https://woman-b.vercel.app/consultation',
      'http://localhost:8081/consultation',
      'http://127.0.0.1:8081/consultation', // the same computer, another name
      'womanb://consultation',
      'exp://', // Expo Go while developing
    ],
    allowedOrigins: ['https://woman-b.vercel.app', 'http://localhost:8081', 'http://127.0.0.1:8081'],
    fils: 5000, // 5 KWD, the same as amount_fils in the booking table
    adminCode,
  },
  db: {
    freeSlots: () => rpc('free_slots'),
    holdSlot: (slotId, name, contact) => rpc('hold_slot', { p_slot_id: slotId, p_name: name, p_contact: contact }),
    releaseHold: (bookingId) => rpc('release_hold', { p_booking_id: bookingId }),
    startPayment: (bookingId, chargeId) => rpc('start_payment', { p_booking_id: bookingId, p_provider_ref: chargeId }),
    confirmPayment: (bookingId, chargeId, fils) =>
      rpc('confirm_payment', { p_booking_id: bookingId, p_payment_ref: chargeId, p_amount_fils: fils }),
    failPayment: (chargeId, reason) => rpc('fail_payment', { p_provider_ref: chargeId, p_reason: reason }),
    adminBookings: () => rpc<AdminRow[]>('admin_bookings', { p_limit: 100 }),
    status: async (chargeId) => (await rpc<StatusRow[]>('booking_status', { p_provider_ref: chargeId }))[0] ?? null,
  },
  tap: {
    createCharge: (body, lang) => tapFetch('POST', '/v2/charges', body, lang),
    getCharge: (id) => tapFetch('GET', `/v2/charges/${encodeURIComponent(id)}`),
  },
};

Deno.serve((req) => handleRequest(req, ctx));
