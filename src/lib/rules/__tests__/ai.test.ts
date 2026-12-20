import { afterQuestion, checkQuestion, hasAgreed, hasDangerSign, questionsLeft } from '../ai';

describe('AI helper rules', () => {
  it('checks the question length', () => {
    expect(checkQuestion('  ')).toBe('tooShort');
    expect(checkQuestion('x'.repeat(501))).toBe('tooLong');
    expect(checkQuestion('متى أراجع الطبيبة؟')).toBeNull();
  });

  it('needs the current agreement', () => {
    expect(hasAgreed(null)).toBe(false);
    expect(hasAgreed({ agreedAt: '2026-12-20T10:00:00Z', version: 1 })).toBe(true);
    expect(hasAgreed({ agreedAt: '2026-12-20T10:00:00Z', version: 0 })).toBe(false);
  });

  it('allows 20 questions a day, and starts again the next day', () => {
    let usage = { day: null as string | null, count: 0 };
    for (let i = 0; i < 20; i++) usage = afterQuestion(usage, '2026-12-20');
    expect(questionsLeft(usage, '2026-12-20')).toBe(0); // question 21 is refused
    expect(questionsLeft(usage, '2026-12-21')).toBe(20);
    expect(afterQuestion(usage, '2026-12-21')).toEqual({ day: '2026-12-21', count: 1 });
  });

  it('finds signs of danger in Arabic and English', () => {
    expect(hasDangerSign('عندي نزيف شديد منذ يومين')).toBe(true);
    expect(hasDangerSign('عندي حُمّى وألم')).toBe(true);
    expect(hasDangerSign('I feel faint and dizzy')).toBe(true);
    expect(hasDangerSign('متى تبدأ دورتي القادمة؟')).toBe(false);
  });
});
