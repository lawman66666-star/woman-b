// The booking server's logic: free times, book and pay, Tap's webhook, and the result page.
// Database and Tap are passed in, so the tests can use stand-ins. Never logs names, contacts or health data.
import {
  chargeOutcome,
  chargeRequest,
  isGenuineWebhook,
  kwdToFils,
  parseBookingInput,
  type Contact,
  type TapCharge,
} from './tap.ts';

export type Slot = { slot_id: string; kind: string; name_ar: string; name_en: string; starts_at: string };
export type StatusRow = {
  booking_id: string;
  booking_status: string;
  payment_status: string;
  kind: string;
  starts_at: string;
};

export interface Db {
  freeSlots(): Promise<Slot[]>;
  holdSlot(slotId: string, name: string, contact: string): Promise<string | null>;
  releaseHold(bookingId: string): Promise<void>;
  startPayment(bookingId: string, chargeId: string): Promise<void>;
  confirmPayment(bookingId: string, chargeId: string, fils: number): Promise<string>;
  failPayment(chargeId: string, reason: string): Promise<string>;
  status(chargeId: string): Promise<StatusRow | null>;
  adminBookings(): Promise<AdminRow[]>;
}

export type AdminRow = {
  booking_id: string;
  created_at: string;
  kind: string;
  starts_at: string;
  contact_name: string;
  contact: string;
  booking_status: string;
  payment_status: string | null;
  amount_fils: number;
  failure_reason: string | null;
};

export interface Tap {
  createCharge(body: ReturnType<typeof chargeRequest>, lang: 'ar' | 'en'): Promise<TapCharge>;
  getCharge(id: string): Promise<TapCharge>;
}

export type Config = {
  secretKey: string; // empty until the owner adds TAP_SECRET_KEY in Supabase
  webhookUrl: string;
  allowedReturns: string[];
  allowedOrigins: string[];
  fils: number;
  adminCode: string; // ADMIN_CODE secret, chosen by the owner. The owner's page is off when it is shorter than adminCodeMin.
};

export const adminCodeMin = 16;

export type Ctx = { db: Db; tap: Tap; cfg: Config };
type Result = { status: number; body: unknown };

const contactText = (c: Contact) => (c.kind === 'email' ? c.email : `+965${c.number}`);
const chargeId = /^chg_[A-Za-z0-9_]{6,80}$/;

export async function listSlots({ db }: Ctx): Promise<Result> {
  const slots = await db.freeSlots();
  return {
    status: 200,
    body: {
      slots: slots.map((s) => ({ id: s.slot_id, kind: s.kind, nameAr: s.name_ar, nameEn: s.name_en, startsAt: s.starts_at })),
    },
  };
}

// Holds the time, opens Tap's payment page, and saves the attempt. Gives the time back if Tap fails.
export async function book({ db, tap, cfg }: Ctx, body: unknown): Promise<Result> {
  const input = parseBookingInput(body, cfg.allowedReturns);
  if (!input) return { status: 400, body: { error: 'invalid' } };
  const bookingId = await db.holdSlot(input.slotId, input.name, contactText(input.contact));
  if (!bookingId) return { status: 409, body: { error: 'taken' } };
  try {
    const charge = await tap.createCharge(chargeRequest({ bookingId, fils: cfg.fils, input, webhookUrl: cfg.webhookUrl }), input.lang);
    const url = charge.transaction?.url;
    if (!charge.id || !url) throw new Error('no payment page');
    await db.startPayment(bookingId, charge.id);
    return { status: 200, body: { paymentUrl: url } };
  } catch {
    await db.releaseHold(bookingId);
    return { status: 502, body: { error: 'payment' } };
  }
}

// Asks Tap itself for the charge, then records the result. Safe to run many times.
export async function syncCharge({ db, tap }: Ctx, id: string): Promise<'captured' | 'failed' | 'pending' | 'unknown'> {
  const charge = await tap.getCharge(id);
  if (charge.id !== id || charge.currency !== 'KWD') return 'unknown';
  const row = await db.status(id);
  if (!row) return 'unknown';
  const outcome = chargeOutcome(charge.status);
  if (outcome === 'captured') await db.confirmPayment(row.booking_id, id, kwdToFils(charge.amount));
  if (outcome === 'failed') {
    await db.failPayment(id, charge.response?.message ?? charge.status);
    await db.releaseHold(row.booking_id); // she can choose the same time again at once
  }
  return outcome;
}

// Tap calls this after a payment. The signature must match, and the result is then read from Tap again.
export async function webhook(ctx: Ctx, body: unknown, hashHeader: string | null): Promise<Result> {
  const charge = body as TapCharge;
  if (!(await isGenuineWebhook(charge, hashHeader, ctx.cfg.secretKey))) return { status: 401, body: { error: 'signature' } };
  await syncCharge(ctx, charge.id);
  return { status: 200, body: { ok: true } };
}

// The page she returns to after paying. Shows the booking's state and time, no personal details.
export async function bookingStatus(ctx: Ctx, id: string | null): Promise<Result> {
  if (!id || !chargeId.test(id)) return { status: 400, body: { error: 'invalid' } };
  let row = await ctx.db.status(id);
  if (!row) return { status: 404, body: { error: 'unknown' } };
  if (row.payment_status === 'initiated') {
    await syncCharge(ctx, id); // the webhook may not have arrived yet
    row = (await ctx.db.status(id)) ?? row;
  }
  return { status: 200, body: { booking: row.booking_status, payment: row.payment_status, kind: row.kind, startsAt: row.starts_at } };
}

// Compares every character, so the time taken does not reveal how much of the code was right.
function sameText(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

// The owner's bookings list. Read only: payment states are written only by Tap's results.
export async function adminBookings({ db, cfg }: Ctx, code: string | null): Promise<Result> {
  if (cfg.adminCode.length < adminCodeMin) return { status: 503, body: { error: 'admin_off' } };
  if (!code || !sameText(code, cfg.adminCode)) return { status: 401, body: { error: 'code' } };
  const rows = await db.adminBookings();
  return {
    status: 200,
    body: {
      bookings: rows.map((r) => ({
        id: r.booking_id,
        createdAt: r.created_at,
        kind: r.kind,
        startsAt: r.starts_at,
        name: r.contact_name,
        contact: r.contact,
        booking: r.booking_status,
        payment: r.payment_status,
        fils: r.amount_fils,
        reason: r.failure_reason,
      })),
    },
  };
}

function cors(origin: string | null, cfg: Config): Record<string, string> {
  if (!origin || !cfg.allowedOrigins.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, x-admin-code',
    Vary: 'Origin',
  };
}

// Routes: GET /admin (owner, x-admin-code header), GET /slots, POST /book, GET /status?tap_id=..., POST /webhook (from Tap).
export async function handleRequest(req: Request, ctx: Ctx): Promise<Response> {
  const headers = { 'Content-Type': 'application/json', ...cors(req.headers.get('origin'), ctx.cfg) };
  const reply = (r: Result) => new Response(JSON.stringify(r.body), { status: r.status, headers });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });

  const url = new URL(req.url);
  const route = url.pathname.split('/').filter(Boolean).pop();
  const readJson = async () => {
    try {
      return await req.json();
    } catch {
      return null;
    }
  };
  try {
    if (req.method === 'GET' && route === 'slots') return reply(await listSlots(ctx));
    if (req.method === 'GET' && route === 'admin') return reply(await adminBookings(ctx, req.headers.get('x-admin-code')));
    if (!ctx.cfg.secretKey) return reply({ status: 503, body: { error: 'not_configured' } });
    if (req.method === 'POST' && route === 'book') return reply(await book(ctx, await readJson()));
    if (req.method === 'GET' && route === 'status') return reply(await bookingStatus(ctx, url.searchParams.get('tap_id')));
    if (req.method === 'POST' && route === 'webhook') return reply(await webhook(ctx, await readJson(), req.headers.get('hashstring')));
    return reply({ status: 404, body: { error: 'not_found' } });
  } catch (e) {
    console.error(`consult ${route} failed:`, e instanceof Error ? e.message : 'error');
    return reply({ status: 500, body: { error: 'server' } }); // Tap retries the webhook on errors
  }
}
