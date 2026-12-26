import { bereinigeHinweis } from './backup';
import { TESTVERSION } from './variante';

/**
 * Einstellungen mit Text (0.11.0.0): Name im Kopf der Startseite und Startoption. Sie liegen nur auf diesem Gerät
 * (localStorage, eigener Schlüssel in der Testversion) und kommen nicht in die Sicherung.
 */
export const KEY_NAME = TESTVERSION ? 'kb-name-test' : 'kb-name';
export const KEY_START = TESTVERSION ? 'kb-start-test' : 'kb-start';
export const KEY_PWHINWEIS = TESTVERSION ? 'kb-pwhinweis-test' : 'kb-pwhinweis';
export const STANDARD_NAME = "Wänus'";
export const MAX_NAME = 30;
/** Startoption: die Kacheln (Standard), alle Karten oder die Kennung einer Rubrik */
export const START_KACHELN = 'kacheln';
export const START_ALLE = 'alle';

type Speicher = Pick<Storage, 'getItem' | 'setItem'>;
const standardSpeicher = (): Speicher | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

/** Bereinigt den Namen: Leerzeichen am Rand weg, nicht zu lang, keine Steuerzeichen. */
export function bereinigeName(t: string): string {
  // eslint-disable-next-line no-control-regex
  return t.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
}

/** Der Name im Kopf. Fehlt er, gilt der Standard. Ein leer gespeicherter Name blendet die Zeile aus. */
export function ladeName(s: Speicher | null = standardSpeicher()): string {
  try {
    const t = s?.getItem(KEY_NAME);
    return t === null || t === undefined ? STANDARD_NAME : bereinigeName(t);
  } catch {
    return STANDARD_NAME;
  }
}
export function speichereName(name: string, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_NAME, bereinigeName(name));
  } catch {
    // Ohne Speicher bleibt die Einstellung nur bis zum Schliessen der App.
  }
}

export function ladeStart(s: Speicher | null = standardSpeicher()): string {
  try {
    const t = s?.getItem(KEY_START);
    return t && t.length <= 64 ? t : START_KACHELN;
  } catch {
    return START_KACHELN;
  }
}
export function speichereStart(wert: string, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_START, wert);
  } catch {
    // siehe oben
  }
}

/** Die nächste Startoption in der Reihe: Kacheln, alle Karten, dann jede Rubrik, dann wieder die Kacheln. */
export function naechsterStart(aktuell: string, rubrikIds: readonly string[]): string {
  const reihe = [START_KACHELN, START_ALLE, ...rubrikIds];
  const i = reihe.indexOf(aktuell);
  return reihe[(i + 1) % reihe.length] ?? START_KACHELN;
}

/**
 * Handy-Sperre anbieten (0.27.0.0): «nein» = nicht mehr fragen. Nur auf diesem Gerät.
 */
export const KEY_KOMFORTFRAGE = TESTVERSION ? 'kb-komfortfrage-test' : 'kb-komfortfrage';
export function ladeKomfortNichtMehr(s: Speicher | null = standardSpeicher()): boolean {
  try {
    return s?.getItem(KEY_KOMFORTFRAGE) === 'nein';
  } catch {
    return false;
  }
}
export function speichereKomfortNichtMehr(nein: boolean, s: Speicher | null = standardSpeicher()): void {
  try {
    if (nein) s?.setItem(KEY_KOMFORTFRAGE, 'nein');
    else s?.setItem(KEY_KOMFORTFRAGE, 'ja');
  } catch {
    // bleibt nur bis zum Schliessen der App
  }
}

/** Rahmenfarbe des gewählten Reiters (0.30.0.0): «#RRGGBB», leer = Standard (Gold). Nur auf diesem Gerät. */
export const KEY_RAHMEN = TESTVERSION ? 'kb-rahmen-test' : 'kb-rahmen';
export function bereinigeRahmen(x: unknown): string {
  return typeof x === 'string' && /^#[0-9a-fA-F]{6}$/.test(x) ? x.toLowerCase() : '';
}
export function ladeRahmen(s: Speicher | null = standardSpeicher()): string {
  try {
    return bereinigeRahmen(s?.getItem(KEY_RAHMEN));
  } catch {
    return '';
  }
}
export function speichereRahmen(farbe: string, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_RAHMEN, bereinigeRahmen(farbe));
  } catch {
    // bleibt nur bis zum Schliessen der App
  }
}

/** Passwort-Hinweis zur Sicherung: nur auf diesem Gerät (zusätzlich steht er lesbar im Kopf der Sicherungsdatei). */
export function ladePwHinweis(s: Speicher | null = standardSpeicher()): string {
  try {
    return bereinigeHinweis(s?.getItem(KEY_PWHINWEIS) ?? '');
  } catch {
    return '';
  }
}
export function speicherePwHinweis(t: string, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_PWHINWEIS, bereinigeHinweis(t));
  } catch {
    // siehe oben
  }
}

/**
 * Echte Grösse der Kartenfotos (0.17.0.0): Bildschirmpunkte (CSS-Pixel) pro Millimeter. Jedes Handy rechnet anders,
 * darum stellt man es einmal mit einer echten Bankkarte ein. Nur auf diesem Gerät, nicht in der Sicherung.
 */
export const KEY_PXMM = TESTVERSION ? 'kb-pxmm-test' : 'kb-pxmm';
/** 96 Punkte pro Zoll als Ausgangswert, fast nie richtig */
export const PXMM_STANDARD = 96 / 25.4;
export const PXMM_MIN = 1.5;
export const PXMM_MAX = 12;
export function bereinigePxMm(x: unknown): number {
  const n = typeof x === 'string' ? Number(x) : typeof x === 'number' ? x : NaN;
  return Number.isFinite(n) && n >= PXMM_MIN && n <= PXMM_MAX ? Math.round(n * 1000) / 1000 : PXMM_STANDARD;
}
export function ladePxMm(s: Speicher | null = standardSpeicher()): number {
  try {
    const t = s?.getItem(KEY_PXMM);
    return t === null || t === undefined ? PXMM_STANDARD : bereinigePxMm(t);
  } catch {
    return PXMM_STANDARD;
  }
}
export function speicherePxMm(v: number, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_PXMM, String(bereinigePxMm(v)));
  } catch {
    // bleibt nur bis zum Schliessen der App
  }
}

/** Suchfeld ganz ausschalten (0.35.0.0): kein Feld und keine Lupe. Nur auf diesem Gerät. */
export const KEY_SUCHEAUS = TESTVERSION ? 'kb-sucheaus-test' : 'kb-sucheaus';
export function ladeSucheAus(s: Speicher | null = standardSpeicher()): boolean {
  try {
    return s?.getItem(KEY_SUCHEAUS) === '1';
  } catch {
    return false;
  }
}
export function speichereSucheAus(aus: boolean, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_SUCHEAUS, aus ? '1' : '0');
  } catch {
    // Ohne Speicher gilt die Einstellung nur bis zum Schliessen der App.
  }
}
