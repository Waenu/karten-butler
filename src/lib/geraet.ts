import { TESTVERSION } from './variante';

/**
 * Einstellungen mit Text (0.11.0.0): Name im Kopf der Startseite und Startoption. Sie liegen nur auf diesem Gerät
 * (localStorage, eigener Schlüssel in der Testversion) und kommen nicht in die Sicherung.
 */
export const KEY_NAME = TESTVERSION ? 'kb-name-test' : 'kb-name';
export const KEY_START = TESTVERSION ? 'kb-start-test' : 'kb-start';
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
