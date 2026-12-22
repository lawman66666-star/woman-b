/** @jest-environment node */
import {
  chargeOutcome,
  chargeRequest,
  filsToKwd,
  hashString,
  hmacSha256Hex,
  isGenuineWebhook,
  kwdToFils,
  parseBookingInput,
  parseContact,
  type TapCharge,
} from '../tap';

const key = 'sk_test_example_only';
const charge: TapCharge = {
  id: 'chg_TS0123456789',
  status: 'CAPTURED',
  amount: 5,
  currency: 'KWD',
  reference: { gateway: 'g1', payment: 'p1' },
  transaction: { created: '1734870000000' },
};
const sign = (c: TapCharge) => hmacSha256Hex(key, hashString(c));
const returns = ['http://localhost:8081/consultation'];
const slotId = '0b6f2c1e-6f1a-4c55-9d2a-1f2b3c4d5e6f';

test('money: 5000 fils is 5 KWD and back', () => {
  expect(filsToKwd(5000)).toBe(5);
  expect(kwdToFils(5)).toBe(5000);
  expect(kwdToFils(4.999)).toBe(4999);
});

test('only CAPTURED counts as paid', () => {
  expect(chargeOutcome('CAPTURED')).toBe('captured');
  expect(chargeOutcome('captured')).toBe('captured');
  for (const s of ['DECLINED', 'FAILED', 'CANCELLED', 'ABANDONED', 'TIMEDOUT', 'VOID', 'RESTRICTED', 'UNKNOWN'])
    expect(chargeOutcome(s)).toBe('failed');
  expect(chargeOutcome('INITIATED')).toBe('pending');
});

test('the signature matches one made independently (Node crypto)', async () => {
  // HMAC-SHA256 of the signed text below with the key above, computed once with Node's createHmac.
  expect(await sign(charge)).toBe('67580033a5daf6b08b9c9b9bc6288b56f21b430320a2f23aca8b5a24e66dc405');
});

test('signed text follows Tap order with 3 decimals for KWD', () => {
  expect(hashString(charge)).toBe(
    'x_idchg_TS0123456789x_amount5.000x_currencyKWDx_gateway_referenceg1x_payment_referencep1x_statusCAPTUREDx_created1734870000000',
  );
  expect(hashString({ ...charge, reference: undefined })).toContain('x_gateway_referencex_payment_referencex_status');
});

test('a genuine webhook passes, anything changed fails', async () => {
  const header = await sign(charge);
  expect(await isGenuineWebhook(charge, header, key)).toBe(true);
  expect(await isGenuineWebhook(charge, header.toUpperCase(), key)).toBe(true);
  expect(await isGenuineWebhook({ ...charge, amount: 0.1 }, header, key)).toBe(false);
  expect(await isGenuineWebhook({ ...charge, status: 'DECLINED' }, header, key)).toBe(false);
  expect(await isGenuineWebhook(charge, header, 'sk_test_other')).toBe(false);
  expect(await isGenuineWebhook(charge, null, key)).toBe(false);
  expect(await isGenuineWebhook(charge, 'abc', key)).toBe(false);
});

test('contact: email or a Kuwait mobile', () => {
  expect(parseContact(' Sara@Example.com ')).toEqual({ kind: 'email', email: 'sara@example.com' });
  expect(parseContact('55551234')).toEqual({ kind: 'phone', number: '55551234' });
  expect(parseContact('+965 9999-1234')).toEqual({ kind: 'phone', number: '99991234' });
  expect(parseContact('0096566661234')).toEqual({ kind: 'phone', number: '66661234' });
  expect(parseContact('٥٥٥٥١٢٣٤')).toEqual({ kind: 'phone', number: '55551234' });
  for (const bad of ['', '1234', '25551234', 'sara@', 'not a contact']) expect(parseContact(bad)).toBeNull();
});

test('booking input is checked', () => {
  const good = { slotId, name: ' سارة ', contact: '55551234', lang: 'ar', returnUrl: 'http://localhost:8081/consultation' };
  expect(parseBookingInput(good, returns)).toEqual({
    slotId,
    name: 'سارة',
    contact: { kind: 'phone', number: '55551234' },
    lang: 'ar',
    returnUrl: good.returnUrl,
  });
  expect(parseBookingInput({ ...good, lang: 'fr' }, returns)?.lang).toBe('ar');
  expect(parseBookingInput({ ...good, slotId: 'x' }, returns)).toBeNull();
  expect(parseBookingInput({ ...good, name: 'س' }, returns)).toBeNull();
  expect(parseBookingInput({ ...good, name: 'x'.repeat(81) }, returns)).toBeNull();
  expect(parseBookingInput({ ...good, contact: '123' }, returns)).toBeNull();
  expect(parseBookingInput({ ...good, returnUrl: 'https://evil.example/consultation' }, returns)).toBeNull();
  expect(parseBookingInput(null, returns)).toBeNull();
});

test('the payment request carries only name, one contact, amount and booking id', () => {
  const input = parseBookingInput(
    { slotId, name: 'Sara', contact: 'sara@example.com', lang: 'en', returnUrl: returns[0] },
    returns,
  )!;
  const body = chargeRequest({ bookingId: 'b1', fils: 5000, input, webhookUrl: 'https://x.supabase.co/functions/v1/consult/webhook' });
  expect(body.amount).toBe(5);
  expect(body.currency).toBe('KWD');
  expect(body.customer).toEqual({ first_name: 'Sara', email: 'sara@example.com' });
  expect(body.metadata).toEqual({ booking_id: 'b1' });
  expect(body.reference.idempotent).toBe('b1');
  expect(body.source.id).toBe('src_all');
  expect(body.post.url).toMatch(/\/consult\/webhook$/);
  expect(body.redirect.url).toBe(returns[0]);
  expect(body.save_card).toBe(false);
  // Tap's page closes before our 15-minute hold ends
  expect(body.transaction.expiry).toEqual({ period: 14, type: 'MINUTE' });

  const phone = chargeRequest({ bookingId: 'b1', fils: 5000, input: { ...input, contact: { kind: 'phone', number: '55551234' } }, webhookUrl: 'w' });
  expect(phone.customer).toEqual({ first_name: 'Sara', phone: { country_code: '965', number: '55551234' } });
});
