import { layoutFor, sizeClassFor } from '../responsive';
import { maxContentWidth } from '../spacing';

describe('responsive layout', () => {
  it('names small phones, phones and tablets', () => {
    expect(sizeClassFor(320)).toBe('small');
    expect(sizeClassFor(390)).toBe('phone');
    expect(sizeClassFor(820)).toBe('tablet');
  });

  it('uses two columns only on tablets', () => {
    expect(layoutFor(390).columns).toBe(1);
    expect(layoutFor(1024).columns).toBe(2);
  });

  it('never lets content get wider than the screen or the maximum', () => {
    for (const width of [320, 390, 768, 1366]) {
      const { contentWidth, gutter } = layoutFor(width);
      expect(contentWidth).toBeLessThanOrEqual(width - gutter * 2);
      expect(contentWidth).toBeLessThanOrEqual(maxContentWidth);
    }
  });
});
