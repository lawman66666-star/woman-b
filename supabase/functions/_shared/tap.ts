// Pure helpers for Tap Payments (https://developers.tap.company). No network, no secrets kept.
// Shared by the Supabase function (Deno) and the Jest tests (Node).

export type TapCharge = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  reference?: { gateway?: string | null; payment?: string | null; transaction?: string | null };
  transaction?: { created?: string | number | null; url?: string | null };
  metadata?: Record<string, string>;
  response?: { code?: string; message?: string };
};

export type Contact = { kind: 'email'; email: string } | { kind: 'phone'; number: string };

export type BookingInput = { slotId: string; name: string; contact: Contact; lang: 'ar' | 'en'; returnUrl: string };

export const currencyDecimals: Record<string, number> = { KWD: 3, BHD: 3, OMR: 3, JOD: 3 };

// 5000 fils -> 5 (KWD). Tap takes the amount in dinars.
export const filsToKwd = (fils: number) => fils / 1000;
export const kwdToFils = (kwd: number) => Math.round(kwd * 1000);

// Tap's statuses: only CAPTURED is money received. Tap's docs list all of these as "Payment failed".
const failed = new Set(['ABANDONED', 'CANCELLED', 'FAILED', 'DECLINED', 'RESTRICTED', 'VOID', 'TIMEDOUT', 'UNKNOWN']);

// Tap's payment page stays open 30 minutes unless told otherwise. We hold the time for 15 minutes
// (booking.held_until), so the page closes a minute earlier and she cannot pay for a time she no longer holds.
export const pageMinutes = 14;

export function chargeOutcome(status: string): 'captured' | 'failed' | 'pending' {
  const s = status.toUpperCase();
  if (s === 'CAPTURED') return 'captured';
  return failed.has(s) ? 'failed' : 'pending';
}

// The text Tap signs, in Tap's order, with the amount rounded to the currency's decimals.
export function hashString(c: TapCharge): string {
  const decimals = currencyDecimals[c.currency] ?? 2;
  return (
    'x_id' + c.id +
    'x_amount' + Number(c.amount).toFixed(decimals) +
    'x_currency' + c.currency +
    'x_gateway_reference' + (c.reference?.gateway ?? '') +
    'x_payment_reference' + (c.reference?.payment ?? '') +
    'x_status' + c.status +
    'x_created' + (c.transaction?.created ?? '')
  );
}

export async function hmacSha256Hex(key: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(message)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Checks Tap's "hashstring" header. Compares every character so timing does not leak the answer.
export async function isGenuineWebhook(charge: TapCharge, header: string | null, secretKey: string): Promise<boolean> {
  if (!header || !charge?.id) return false;
  const expected = await hmacSha256Hex(secretKey, hashString(charge));
  const given = header.trim().toLowerCase();
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const email = /^[^\s@]{1,64}@[^\s@]{1,100}\.[^\s@]{2,20}$/;

// Kuwait mobile: 8 digits, with or without +965 / 00965. Arabic digits are accepted.
export function parseContact(raw: string): Contact | null {
  const text = raw.trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  if (email.test(text)) return { kind: 'email', email: text.toLowerCase() };
  const digits = text.replace(/[\s-]/g, '').replace(/^(\+|00)965/, '');
  return /^[569]\d{7}$/.test(digits) ? { kind: 'phone', number: digits } : null;
}

export function isAllowedReturn(url: string, allowed: string[]): boolean {
  return allowed.some((prefix) => url.startsWith(prefix));
}

// Checks what the page sent. Returns null when anything is missing or wrong.
export function parseBookingInput(body: unknown, allowedReturns: string[]): BookingInput | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const contact = typeof b.contact === 'string' ? parseContact(b.contact) : null;
  const slotId = typeof b.slotId === 'string' ? b.slotId : '';
  const returnUrl = typeof b.returnUrl === 'string' ? b.returnUrl : '';
  if (!uuid.test(slotId) || name.length < 2 || name.length > 80 || !contact) return null;
  if (!isAllowedReturn(returnUrl, allowedReturns)) return null;
  return { slotId, name, contact, lang: b.lang === 'en' ? 'en' : 'ar', returnUrl };
}

// The request that opens Tap's payment page. Only the name and one contact go to Tap, never health data.
export function chargeRequest(o: { bookingId: string; fils: number; input: BookingInput; webhookUrl: string }) {
  const { input } = o;
  const customer =
    input.contact.kind === 'email'
      ? { first_name: input.name, email: input.contact.email }
      : { first_name: input.name, phone: { country_code: '965', number: input.contact.number } };
  return {
    amount: filsToKwd(o.fils),
    currency: 'KWD',
    customer_initiated: true,
    threeDSecure: true,
    save_card: false,
    description: 'Woman B consultation, 30 minutes',
    metadata: { booking_id: o.bookingId },
    reference: { transaction: o.bookingId, order: o.bookingId, idempotent: o.bookingId },
    customer,
    source: { id: 'src_all' },
    post: { url: o.webhookUrl },
    redirect: { url: input.returnUrl },
    transaction: { expiry: { period: pageMinutes, type: 'MINUTE' } },
  };
}
