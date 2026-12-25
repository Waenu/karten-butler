import { TESTVERSION, SICHERHEIT_OPTIONEN_SICHTBAR } from './variante';

/**
 * Einstellungen zu gesperrten Karten (0.31.0.0), nur auf diesem Gerät (localStorage, eigener Schlüssel in der Testversion):
 * 1. Wie scharf das verwischte Vorschaubild gesperrter Karten ist (erkennbar, aber nicht lesbar).
 * 2. Ob beim Entsperren die Handy-Sperre sofort angeboten wird.
 */
export const KEY_VORSCHAU = TESTVERSION ? 'kb-vorschau-test' : 'kb-vorschau';
export const KEY_KOMFORT_SOFORT = TESTVERSION ? 'kb-komfortsofort-test' : 'kb-komfortsofort';

/** Grössen des Vorschaubilds in Punkten. Bei 72 Punkten Breite ist keine Schrift und keine Zahl lesbar (eine Karte ist 85 mm breit). */
export const VORSCHAU_STUFEN: readonly { name: string; b: number; h: number }[] = [
  { name: 'Sehr undeutlich', b: 24, h: 15 },
  { name: 'Undeutlich', b: 48, h: 30 },
  { name: 'Erkennbar', b: 72, h: 45 },
];
export const VORSCHAU_STANDARD = 1;

type Speicher = Pick<Storage, 'getItem' | 'setItem'>;
const standardSpeicher = (): Speicher | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export function bereinigeStufe(x: unknown): number {
  const n = typeof x === 'string' ? Number(x) : typeof x === 'number' ? x : NaN;
  return Number.isInteger(n) && n >= 0 && n < VORSCHAU_STUFEN.length ? n : VORSCHAU_STANDARD;
}
/** Ohne den Schalter (normale App) bleibt es bei der kleinsten Stufe wie bisher. */
export function ladeVorschauStufe(s: Speicher | null = standardSpeicher()): number {
  if (!SICHERHEIT_OPTIONEN_SICHTBAR) return 0;
  try {
    const t = s?.getItem(KEY_VORSCHAU);
    return t === null || t === undefined ? VORSCHAU_STANDARD : bereinigeStufe(t);
  } catch {
    return VORSCHAU_STANDARD;
  }
}
export function speichereVorschauStufe(n: number, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_VORSCHAU, String(bereinigeStufe(n)));
  } catch {
    // bleibt nur bis zum Schliessen der App
  }
}

export function ladeKomfortSofort(s: Speicher | null = standardSpeicher()): boolean {
  try {
    return s?.getItem(KEY_KOMFORT_SOFORT) !== 'nein';
  } catch {
    return true;
  }
}
export function speichereKomfortSofort(an: boolean, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_KOMFORT_SOFORT, an ? 'ja' : 'nein');
  } catch {
    // bleibt nur bis zum Schliessen der App
  }
}
