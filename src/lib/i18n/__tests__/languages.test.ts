import { directionOf, isLanguage, pickLanguage } from '../languages';

describe('languages', () => {
  it('reads Arabic right to left and English left to right', () => {
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });

  it('keeps her saved choice first', () => {
    expect(pickLanguage('en', ['ar-KW'])).toBe('en');
  });

  it('uses the first supported phone language when nothing is saved', () => {
    expect(pickLanguage(null, ['fr-FR', 'en-US', 'ar'])).toBe('en');
    expect(pickLanguage(null, ['ar-KW'])).toBe('ar');
  });

  it('falls back to Arabic for unknown or broken values', () => {
    expect(pickLanguage('xx', ['fr-FR', null])).toBe('ar');
    expect(pickLanguage(null, [])).toBe('ar');
    expect(isLanguage(42)).toBe(false);
  });
});
