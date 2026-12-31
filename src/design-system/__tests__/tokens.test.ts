import { blendStyle } from '../blend-style';
import { contrastRatio } from '../contrast';
import { mix } from '../mix';
import { blends, colors, palette, type Blend } from '../tokens';

describe('palette', () => {
  it('matches the confirmed five-color palette (D-004)', () => {
    expect(Object.values(palette)).toEqual(['#5D2A42', '#FB6376', '#FCB1A6', '#FFDCCC', '#FFF9EC']);
  });

  it('light theme uses only palette colors, except the documented derived textSecondary', () => {
    const allowed = new Set<string>([...Object.values(palette), '#7D5364']);
    for (const value of Object.values(colors.light)) {
      expect(allowed.has(value)).toBe(true);
    }
  });
});

describe.each(['light', 'dark'] as const)('%s theme text contrast (WCAG 4.5:1)', (scheme) => {
  const c = colors[scheme];
  it.each([
    ['textPrimary on background', c.textPrimary, c.background],
    ['textPrimary on surface', c.textPrimary, c.surface],
    ['textSecondary on background', c.textSecondary, c.background],
    ['textSecondary on surface', c.textSecondary, c.surface],
    ['onPrimary on primary', c.onPrimary, c.primary],
  ])('%s', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each(['light', 'dark'] as const)('%s theme interactive contrast (WCAG 3:1)', (scheme) => {
  const c = colors[scheme];
  it.each([
    ['primary on background', c.primary, c.background],
    ['primary on surface', c.primary, c.surface],
  ])('%s', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});

describe('O-042 color roles', () => {
  it('light theme: burgundy carries text, interactive elements, and state', () => {
    expect(colors.light.textPrimary).toBe(palette.burgundy);
    expect(colors.light.primary).toBe(palette.burgundy);
  });

  it.each(['light', 'dark'] as const)(
    '%s theme: coral is never a text or interactive token',
    (scheme) => {
      const { accent, textPrimary, textSecondary, primary, onPrimary } = colors[scheme];
      expect(accent).toBe(palette.coral);
      expect([textPrimary, textSecondary, primary, onPrimary]).not.toContain(palette.coral);
    },
  );
});

describe('contrastRatio', () => {
  it('returns 21 for black on white and 1 for identical colors', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#5D2A42', '#5D2A42')).toBe(1);
  });

  it('rejects non-hex input', () => {
    expect(() => contrastRatio('red', '#FFFFFF')).toThrow();
  });
});

describe.each(['light', 'dark'] as const)('%s theme blends (O-082)', (scheme) => {
  const c = colors[scheme];
  const b = blends[scheme];
  const ends = (blend: Blend) => [blend.from, blend.to];

  it('keep text readable at both ends (WCAG 4.5:1)', () => {
    const pairs = [
      ...ends(b.background).flatMap((bg) => [[c.textPrimary, bg]]),
      // The softer text color is only used in the masthead, at the top of the page.
      [c.textSecondary, b.background.from],
      ...ends(b.card).map((bg) => [b.onCard, bg]),
      ...ends(b.band).flatMap((bg) => [
        [b.onBand, bg],
        [b.onBandDetail, bg],
      ]),
    ];
    for (const [fg, bg] of pairs) expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('keep interactive elements visible at both ends (WCAG 3:1)', () => {
    for (const bg of [...ends(b.background), ...ends(b.card), b.tabIndicator]) {
      expect(contrastRatio(c.primary, bg)).toBeGreaterThanOrEqual(3);
    }
  });

  it('never use coral itself as a stop or a text color (O-042)', () => {
    const values = [b.background, b.card, b.band].flatMap(ends);
    expect([...values, b.onCard, b.onBand, b.onBandDetail]).not.toContain(palette.coral);
  });

  it('are drawn as a gradient over a plain color', () => {
    expect(blendStyle(b.card, 150)).toEqual({
      backgroundColor: b.card.from,
      backgroundImage: `linear-gradient(150deg, ${b.card.from}, ${b.card.to})`,
    });
  });
});

describe('mix', () => {
  it('moves from the first color to the second', () => {
    expect(mix('#000000', '#FFFFFF', 0)).toBe('#000000');
    expect(mix('#000000', '#FFFFFF', 1)).toBe('#FFFFFF');
    expect(mix('#000A64', '#64000A', 0.5)).toBe('#320537');
  });
});
