/**
 * Farben der Kacheln. Eine Kachelfarbe wird als Hex-Wert gespeichert (#RRGGBB). Der Farbmischer arbeitet mit HSV
 * (Farbton, Sättigung, Helligkeit), daher die Umrechnungen. Die Schriftfarbe auf einer Kachel wird nach Kontrast
 * automatisch hell oder dunkel gewählt. Vorlage: Farbmischer in Max Butler.
 */
export interface Hsv {
  /** Farbton 0 bis 359 */
  h: number;
  /** Sättigung 0 bis 100 */
  s: number;
  /** Helligkeit 0 bis 100, mindestens MIN_HELLIGKEIT */
  v: number;
}
export type Rgb = [number, number, number];

export const MIN_HELLIGKEIT = 15;

export function hsvZuRgb({ h, s, v }: Hsv): Rgb {
  const sat = s / 100;
  const val = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (val - val * sat * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return [f(5), f(3), f(1)];
}

export function rgbZuHsv([r, g, b]: Rgb): Hsv {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const d = max - Math.min(rn, gn, bn);
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h: Math.min(359, h), s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
}

const zwei = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');

export function rgbZuHex([r, g, b]: Rgb): string {
  return '#' + zwei(r) + zwei(g) + zwei(b);
}

export function hexZuRgb(hex: string): Rgb | null {
  const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(hex);
  return m ? [parseInt(m[1]!, 16), parseInt(m[2]!, 16), parseInt(m[3]!, 16)] : null;
}

export const hsvZuHex = (c: Hsv): string => rgbZuHex(hsvZuRgb({ ...c, v: Math.max(MIN_HELLIGKEIT, c.v) }));

/** Startwert des Farbmischers für eine gespeicherte Farbe. */
export function hexZuHsv(hex: string): Hsv {
  const rgb = hexZuRgb(hex) ?? [107, 114, 128];
  const c = rgbZuHsv(rgb);
  return { h: c.h, s: c.s, v: Math.max(MIN_HELLIGKEIT, c.v) };
}

const leuchtdichte = ([r, g, b]: Rgb): number => {
  const c = [r, g, b].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};

/** Kontrastverhältnis nach WCAG (1 bis 21). */
export function kontrast(a: Rgb, b: Rgb): number {
  const x = leuchtdichte(a);
  const y = leuchtdichte(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const HELL: Rgb = [255, 255, 255];
const DUNKEL: Rgb = [16, 20, 26];

/** Schriftfarbe auf dieser Hintergrundfarbe: weiss oder fast schwarz, je nach grösserem Kontrast. */
export function textfarbe(hex: string): string {
  const bg = hexZuRgb(hex) ?? [107, 114, 128];
  return kontrast(bg, HELL) >= kontrast(bg, DUNKEL) ? '#ffffff' : '#10141a';
}

/** Inline-Stil einer Kachel: Hintergrund und passende Schriftfarbe. */
export const kachelStil = (hex: string): string => `--kachel:${hex};--kachel-text:${textfarbe(hex)}`;
