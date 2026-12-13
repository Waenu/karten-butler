import { describe, expect, it } from 'vitest';
import { hexZuHsv, hexZuRgb, hsvZuHex, kontrast, rgbZuHex, rgbZuHsv, textfarbe, MIN_HELLIGKEIT } from './farben';

describe('Farben', () => {
  it('Hex und RGB hin und zurück', () => {
    expect(hexZuRgb('#D32F36')).toEqual([211, 47, 54]);
    expect(rgbZuHex([211, 47, 54])).toBe('#d32f36');
    expect(hexZuRgb('rot')).toBeNull();
    expect(hexZuRgb('#12345')).toBeNull();
  });
  it('HSV hin und zurück ändert die Farbe kaum', () => {
    for (const hex of ['#d32f36', '#3a9d5d', '#3568c9', '#e2b71f', '#6b7280', '#ffffff', '#102030']) {
      const c = hexZuHsv(hex);
      const zurueck = hexZuRgb(hsvZuHex(c))!;
      const orig = hexZuRgb(hex)!;
      // Die Mindesthelligkeit darf sehr dunkle Farben leicht aufhellen
      const tol = c.v <= MIN_HELLIGKEIT ? 12 : 2;
      for (let i = 0; i < 3; i++) expect(Math.abs(zurueck[i]! - orig[i]!)).toBeLessThanOrEqual(tol);
    }
  });
  it('Grundfarben im HSV', () => {
    expect(rgbZuHsv([255, 0, 0])).toEqual({ h: 0, s: 100, v: 100 });
    expect(Math.round(rgbZuHsv([0, 255, 0]).h)).toBe(120);
    expect(Math.round(rgbZuHsv([0, 0, 255]).h)).toBe(240);
  });
  it('Helligkeit nie unter dem Minimum', () => {
    const rgb = hexZuRgb(hsvZuHex({ h: 0, s: 0, v: 0 }))!;
    expect(Math.round((Math.max(...rgb) / 255) * 100)).toBeGreaterThanOrEqual(MIN_HELLIGKEIT);
  });
  it('Schriftfarbe hat immer mindestens 4 Kontrast, auf allen Farbtönen', () => {
    for (let h = 0; h < 360; h += 15) {
      for (const s of [20, 60, 100]) {
        for (const v of [15, 40, 70, 100]) {
          const hex = hsvZuHex({ h, s, v });
          const t = hexZuRgb(textfarbe(hex))!;
          expect(kontrast(hexZuRgb(hex)!, t), `${hex}`).toBeGreaterThanOrEqual(4);
        }
      }
    }
  });
});
