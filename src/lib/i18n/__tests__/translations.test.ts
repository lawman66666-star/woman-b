import ar from '../ar.json';
import en from '../en.json';

function keysOf(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysOf(v, prefix ? `${prefix}.${k}` : k));
}

function valueAt(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], obj);
}

// Plural forms differ by language: Arabic has six (zero, one, two, few, many, other),
// English two (one, other). Both must share the same base key and an "_other" form.
const pluralSuffix = /_(zero|one|two|few|many|other)$/;
const baseKeys = (obj: unknown) => [...new Set(keysOf(obj).map((k) => k.replace(pluralSuffix, '')))].sort();
const pluralBases = (obj: unknown) => new Set(keysOf(obj).filter((k) => pluralSuffix.test(k)).map((k) => k.replace(pluralSuffix, '')));

describe('translations', () => {
  it('has exactly the same texts in Arabic and English', () => {
    expect(baseKeys(ar)).toEqual(baseKeys(en));
  });

  it('gives every plural text an "_other" form in both languages', () => {
    for (const base of pluralBases(ar)) {
      expect(valueAt(ar, `${base}_other`)).toBeDefined();
      expect(valueAt(en, `${base}_other`)).toBeDefined();
    }
    expect([...pluralBases(ar)].sort()).toEqual([...pluralBases(en)].sort());
  });

  it('has no empty text', () => {
    for (const lang of [ar, en]) {
      for (const key of keysOf(lang)) expect(String(valueAt(lang, key)).trim()).not.toBe('');
    }
  });

  it('uses the same {{placeholders}} in both languages', () => {
    const marks = (s: unknown) => (String(s).match(/{{\w+}}/g) ?? []).sort();
    for (const key of keysOf(ar)) {
      if (pluralSuffix.test(key)) continue; // checked below through "_other"
      expect(marks(valueAt(ar, key))).toEqual(marks(valueAt(en, key)));
    }
    for (const base of pluralBases(ar)) {
      expect(marks(valueAt(ar, `${base}_other`))).toEqual(marks(valueAt(en, `${base}_other`)));
    }
  });
});
