import ar from '../ar.json';
import en from '../en.json';

function keysOf(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysOf(v, prefix ? `${prefix}.${k}` : k));
}

function valueAt(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], obj);
}

describe('translations', () => {
  it('has exactly the same texts in Arabic and English', () => {
    expect(keysOf(ar).sort()).toEqual(keysOf(en).sort());
  });

  it('has no empty text', () => {
    for (const key of keysOf(ar)) {
      expect(String(valueAt(ar, key)).trim()).not.toBe('');
      expect(String(valueAt(en, key)).trim()).not.toBe('');
    }
  });

  it('uses the same {{placeholders}} in both languages', () => {
    const marks = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort();
    for (const key of keysOf(ar)) {
      expect(marks(String(valueAt(ar, key)))).toEqual(marks(String(valueAt(en, key))));
    }
  });
});
