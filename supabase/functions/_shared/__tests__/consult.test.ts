/** @jest-environment node */
import { handleRequest, type Ctx, type Db, type StatusRow, type Tap } from '../consult';
import { hashString, hmacSha256Hex, type TapCharge } from '../tap';

const key = 'sk_test_example_only';
const slotId = '0b6f2c1e-6f1a-4c55-9d2a-1f2b3c4d5e6f';
const base = 'https://x.supabase.co/functions/v1/consult';
const okBody = { slotId, name: 'Sara', contact: '55551234', lang: 'ar', returnUrl: 'http://localhost:8081/consultation' };

// An in-memory stand-in for the database functions, enough to follow one booking.
function makeCtx(opts: { tapStatus?: string; tapFails?: boolean; taken?: boolean; secret?: string; adminCode?: string } = {}) {
  const calls: string[] = [];
  let row: StatusRow | null = null;
  const db: Db = {
    freeSlots: async () => [{ slot_id: slotId, kind: 'doctor', name_ar: 'د', name_en: 'D', starts_at: '2026-12-24T14:00:00Z' }],
    holdSlot: async () => (opts.taken ? null : 'booking-1'),
    releaseHold: async (id) => void calls.push(`release ${id}`),
    startPayment: async (id, ref) => {
      calls.push(`start ${id} ${ref}`);
      row = { booking_id: id, booking_status: 'held', payment_status: 'initiated', kind: 'doctor', starts_at: '2026-12-24T14:00:00Z' };
    },
    confirmPayment: async (id, ref, fils) => {
      calls.push(`confirm ${id} ${ref} ${fils}`);
      row = { ...row!, booking_status: 'paid', payment_status: 'captured' };
      return 'paid';
    },
    failPayment: async (ref, reason) => {
      calls.push(`fail ${ref} ${reason}`);
      row = { ...row!, payment_status: 'failed' };
      return 'failed';
    },
    status: async (ref) => (ref === 'chg_TEST123456' ? row : null),
    adminBookings: async () => {
      calls.push('admin list');
      return [
        {
          booking_id: 'booking-1',
          created_at: '2026-12-22T16:00:00Z',
          kind: 'doctor',
          starts_at: '2026-12-24T14:00:00Z',
          contact_name: 'Sara',
          contact: '+96555551234',
          booking_status: 'paid',
          payment_status: 'captured',
          amount_fils: 5000,
          failure_reason: null,
        },
      ];
    },
  };
  const tap: Tap = {
    createCharge: async (body) => {
      calls.push(`charge ${body.amount} ${body.currency}`);
      if (opts.tapFails) throw new Error('tap 401');
      return { id: 'chg_TEST123456', status: 'INITIATED', amount: body.amount, currency: 'KWD', transaction: { url: 'https://pay.example/1' } };
    },
    getCharge: async (id) => ({
      id,
      status: opts.tapStatus ?? 'CAPTURED',
      amount: 5,
      currency: 'KWD',
      response: { message: 'Declined' },
    }),
  };
  const ctx: Ctx = {
    db,
    tap,
    cfg: {
      secretKey: opts.secret ?? key,
      webhookUrl: `${base}/webhook`,
      allowedReturns: ['http://localhost:8081/consultation'],
      allowedOrigins: ['http://localhost:8081'],
      fils: 5000,
      adminCode: opts.adminCode ?? 'owner-code-long-enough-1234',
    },
  };
  return { ctx, calls };
}

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${base}/${path}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } });
const get = (path: string, headers: Record<string, string> = {}) => new Request(`${base}/${path}`, { headers });
const json = async (r: Response) => ({ status: r.status, body: await r.json() });

const tapPost: TapCharge = {
  id: 'chg_TEST123456',
  status: 'CAPTURED',
  amount: 5,
  currency: 'KWD',
  reference: { gateway: '', payment: 'p1' },
  transaction: { created: '1' },
};
const signed = async (c: TapCharge, k = key) => ({ hashstring: await hmacSha256Hex(k, hashString(c)) });

test('free times are listed without any secret key', async () => {
  const { ctx } = makeCtx({ secret: '' });
  const r = await json(await handleRequest(get('slots'), ctx));
  expect(r.status).toBe(200);
  expect(r.body.slots).toEqual([{ id: slotId, kind: 'doctor', nameAr: 'د', nameEn: 'D', startsAt: '2026-12-24T14:00:00Z' }]);
});

test('without the Tap key, booking and payments stay off', async () => {
  const { ctx, calls } = makeCtx({ secret: '' });
  expect((await handleRequest(post('book', okBody), ctx)).status).toBe(503);
  expect((await handleRequest(post('webhook', tapPost), ctx)).status).toBe(503);
  expect(calls).toEqual([]);
});

test('booking holds the time, opens Tap for 5 KWD and saves the attempt', async () => {
  const { ctx, calls } = makeCtx();
  const r = await json(await handleRequest(post('book', okBody), ctx));
  expect(r).toEqual({ status: 200, body: { paymentUrl: 'https://pay.example/1' } });
  expect(calls).toEqual(['charge 5 KWD', 'start booking-1 chg_TEST123456']);
});

test('a taken time and wrong input are refused before Tap', async () => {
  const taken = makeCtx({ taken: true });
  expect((await handleRequest(post('book', okBody), taken.ctx)).status).toBe(409);
  expect(taken.calls).toEqual([]);
  const { ctx, calls } = makeCtx();
  expect((await handleRequest(post('book', { ...okBody, contact: 'x' }), ctx)).status).toBe(400);
  expect((await handleRequest(post('book', { ...okBody, returnUrl: 'https://evil.example/' }), ctx)).status).toBe(400);
  expect(calls).toEqual([]);
});

test('if Tap fails, the time is given back', async () => {
  const { ctx, calls } = makeCtx({ tapFails: true });
  const r = await json(await handleRequest(post('book', okBody), ctx));
  expect(r).toEqual({ status: 502, body: { error: 'payment' } });
  expect(calls).toEqual(['charge 5 KWD', 'release booking-1']);
});

test('a webhook with a wrong signature changes nothing', async () => {
  const { ctx, calls } = makeCtx();
  await handleRequest(post('book', okBody), ctx);
  expect((await handleRequest(post('webhook', tapPost, await signed(tapPost, 'sk_test_other')), ctx)).status).toBe(401);
  expect((await handleRequest(post('webhook', tapPost), ctx)).status).toBe(401);
  expect(calls.some((c) => c.startsWith('confirm'))).toBe(false);
});

test('a genuine webhook confirms the booking with the amount Tap reports', async () => {
  const { ctx, calls } = makeCtx();
  await handleRequest(post('book', okBody), ctx);
  expect((await handleRequest(post('webhook', tapPost, await signed(tapPost)), ctx)).status).toBe(200);
  expect(calls).toContain('confirm booking-1 chg_TEST123456 5000');
});

test('Tap itself is asked again: a signed "CAPTURED" that Tap reports as declined is not paid', async () => {
  const { ctx, calls } = makeCtx({ tapStatus: 'DECLINED' });
  await handleRequest(post('book', okBody), ctx);
  await handleRequest(post('webhook', tapPost, await signed(tapPost)), ctx);
  expect(calls.some((c) => c.startsWith('confirm'))).toBe(false);
  expect(calls).toContain('fail chg_TEST123456 Declined');
  expect(calls).toContain('release booking-1'); // the time is free again at once
});

test('the return page checks with Tap when the webhook has not arrived yet', async () => {
  const { ctx, calls } = makeCtx();
  await handleRequest(post('book', okBody), ctx);
  const r = await json(await handleRequest(get('status?tap_id=chg_TEST123456'), ctx));
  expect(r).toEqual({ status: 200, body: { booking: 'paid', payment: 'captured', kind: 'doctor', startsAt: '2026-12-24T14:00:00Z' } });
  expect(calls).toContain('confirm booking-1 chg_TEST123456 5000');
  expect(JSON.stringify(r.body)).not.toMatch(/Sara|5555/);
});

test('the return page refuses bad or unknown ids', async () => {
  const { ctx } = makeCtx();
  expect((await handleRequest(get('status?tap_id=../x'), ctx)).status).toBe(400);
  expect((await handleRequest(get('status'), ctx)).status).toBe(400);
  expect((await handleRequest(get('status?tap_id=chg_OTHER12345'), ctx)).status).toBe(404);
});

test('only our own sites may call from a browser', async () => {
  const { ctx } = makeCtx();
  const ours = await handleRequest(get('slots', { origin: 'http://localhost:8081' }), ctx);
  expect(ours.headers.get('access-control-allow-origin')).toBe('http://localhost:8081');
  const other = await handleRequest(get('slots', { origin: 'https://evil.example' }), ctx);
  expect(other.headers.get('access-control-allow-origin')).toBeNull();
  const pre = await handleRequest(new Request(`${base}/book`, { method: 'OPTIONS', headers: { origin: 'http://localhost:8081' } }), ctx);
  expect(pre.status).toBe(204);
});

test('server errors give a plain 500 with no details', async () => {
  const { ctx } = makeCtx();
  ctx.db.freeSlots = async () => {
    throw new Error('connection to db.secret failed');
  };
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const r = await json(await handleRequest(get('slots'), ctx));
  expect(r).toEqual({ status: 500, body: { error: 'server' } });
  spy.mockRestore();
  expect((await handleRequest(get('nothing'), ctx)).status).toBe(404);
});

test('the owner list needs the right code, and is off when the code is short or missing', async () => {
  const { ctx, calls } = makeCtx();
  const ok = await json(await handleRequest(get('admin', { 'x-admin-code': 'owner-code-long-enough-1234' }), ctx));
  expect(ok.status).toBe(200);
  expect(ok.body.bookings[0]).toMatchObject({ name: 'Sara', booking: 'paid', payment: 'captured', fils: 5000 });
  expect((await handleRequest(get('admin', { 'x-admin-code': 'owner-code-long-enough-123X' }), ctx)).status).toBe(401);
  expect((await handleRequest(get('admin'), ctx)).status).toBe(401);
  expect(calls.filter((c) => c === 'admin list')).toHaveLength(1); // wrong codes never reach the database
  const short = makeCtx({ adminCode: 'short' });
  expect((await handleRequest(get('admin', { 'x-admin-code': 'short' }), short.ctx)).status).toBe(503);
  const none = makeCtx({ adminCode: '' });
  expect((await handleRequest(get('admin', { 'x-admin-code': '' }), none.ctx)).status).toBe(503);
});

test('the owner list works before the Tap key is added, and only reads', async () => {
  const { ctx, calls } = makeCtx({ secret: '' });
  expect((await handleRequest(get('admin', { 'x-admin-code': 'owner-code-long-enough-1234' }), ctx)).status).toBe(200);
  expect((await handleRequest(post('admin', {}, { 'x-admin-code': 'owner-code-long-enough-1234' }), ctx)).status).toBe(503);
  expect(calls).toEqual(['admin list']);
});
