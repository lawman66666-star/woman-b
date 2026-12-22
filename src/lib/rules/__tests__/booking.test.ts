import { adminState, adminTone, kindsWithSlots, kuwaitDay, kuwaitTime, slotsByDay, type FreeSlot } from '../booking';

const slot = (id: string, kind: FreeSlot['kind'], startsAt: string): FreeSlot => ({ id, kind, nameAr: 'م', nameEn: 'S', startsAt });

describe('booking times in Kuwait time', () => {
  it('turns UTC into Kuwait day and time (UTC+3)', () => {
    expect(kuwaitDay('2026-12-24T14:00:00Z')).toBe('2026-12-24');
    expect(kuwaitTime('2026-12-24T14:00:00Z')).toBe('17:00');
    // 22:30 UTC is already the next day in Kuwait
    expect(kuwaitDay('2026-12-24T22:30:00.000Z')).toBe('2026-12-25');
    expect(kuwaitTime('2026-12-24T22:30:00+00:00')).toBe('01:30');
  });

  it('groups one kind by day, earliest first', () => {
    const slots = [
      slot('c', 'doctor', '2026-12-25T15:00:00Z'),
      slot('a', 'doctor', '2026-12-24T14:30:00Z'),
      slot('b', 'doctor', '2026-12-24T14:00:00Z'),
      slot('s', 'scholar', '2026-12-24T14:00:00Z'),
    ];
    expect(slotsByDay(slots, 'doctor').map((d) => [d.day, d.slots.map((s) => s.id)])).toEqual([
      ['2026-12-24', ['b', 'a']],
      ['2026-12-25', ['c']],
    ]);
    expect(slotsByDay(slots, 'scholar')).toHaveLength(1);
    expect(slotsByDay([], 'doctor')).toEqual([]);
  });

  it('lists only specialists who have free times', () => {
    expect(kindsWithSlots([slot('a', 'scholar', '2026-12-24T14:00:00Z')])).toEqual(['scholar']);
    expect(kindsWithSlots([])).toEqual([]);
  });
});

describe('adminState', () => {
  it('names each booking state for the owner', () => {
    expect(adminState('held', null)).toBe('awaiting');
    expect(adminState('held', 'initiated')).toBe('awaiting');
    expect(adminState('paid', 'captured')).toBe('paid');
    expect(adminState('cancelled', 'failed')).toBe('failed');
    expect(adminState('held', 'failed')).toBe('failed');
    expect(adminState('expired', 'initiated')).toBe('expired');
    expect(adminState('refund_due', 'captured')).toBe('refundDue');
    expect(adminState('refunded', 'refunded')).toBe('refunded');
    expect(adminState('cancelled', null)).toBe('cancelled');
  });

  it('gives paid and failed different colours', () => {
    expect(adminTone.paid).not.toBe(adminTone.failed);
    expect(adminTone.awaiting).not.toBe(adminTone.paid);
  });
});
