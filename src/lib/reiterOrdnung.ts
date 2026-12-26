import { TESTVERSION } from './variante';

/** Reihenfolge der Reiter in den Einstellungen (0.35.0.0): nur auf diesem Gerät (localStorage), nicht in der Sicherung. */
export const KEY_REITERORDNUNG = TESTVERSION ? 'kb-reiterordnung-test' : 'kb-reiterordnung';

/** Bringt die Reiter in die gespeicherte Reihenfolge. Unbekannte Kennungen fallen weg, neue Reiter kommen am Ende in der Standardfolge. */
export function ordneReiter<T extends { id: string }>(reiter: readonly T[], ordnung: readonly string[]): T[] {
  const aus: T[] = [];
  for (const id of ordnung) {
    const r = reiter.find((x) => x.id === id);
    if (r && !aus.includes(r)) aus.push(r);
  }
  for (const r of reiter) if (!aus.includes(r)) aus.push(r);
  return aus;
}

/** Verschiebt einen Eintrag um einen Platz nach oben (-1) oder unten (+1). */
export function verschiebeReiter(ids: readonly string[], id: string, richtung: -1 | 1): string[] {
  const neu = [...ids];
  const i = neu.indexOf(id);
  const j = i + richtung;
  if (i < 0 || j < 0 || j >= neu.length) return neu;
  [neu[i], neu[j]] = [neu[j]!, neu[i]!];
  return neu;
}

type Speicher = Pick<Storage, 'getItem' | 'setItem'>;
const standardSpeicher = (): Speicher | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export function ladeReiterOrdnung(s: Speicher | null = standardSpeicher()): string[] {
  try {
    const t = s?.getItem(KEY_REITERORDNUNG);
    const v: unknown = t ? JSON.parse(t) : [];
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function speichereReiterOrdnung(ids: readonly string[], s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_REITERORDNUNG, JSON.stringify(ids));
  } catch {
    // Ohne Speicher gilt die Reihenfolge nur bis zum Schliessen der App.
  }
}
