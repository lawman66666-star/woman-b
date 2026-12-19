import { colors, palette } from '../colors';
import { spacing } from '../spacing';

describe('theme', () => {
  it('uses only the six colours from the PRD', () => {
    expect(Object.values(palette).sort()).toEqual(
      ['#4A2B45', '#DDF2EA', '#E6DDF5', '#F8D7E0', '#FDE3D3', '#FFF8F0'].sort(),
    );
  });

  it('maps every named colour to the palette', () => {
    const allowed: string[] = Object.values(palette);
    for (const value of Object.values(colors)) {
      expect(allowed).toContain(value);
    }
  });

  it('keeps spacing growing in order', () => {
    const steps = Object.values(spacing);
    expect([...steps].sort((a, b) => a - b)).toEqual(steps);
  });
});
