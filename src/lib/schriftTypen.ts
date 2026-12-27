import { TESTVERSION } from './variante';

/**
 * Schrift pro Texttyp (0.34.0.0): Der Knopf «AAA» springt durch drei Stufen. Jede Stufe hat eigene Grössen für
 * Kartenname, Kartennummer und Nebentext (je in 1-%-Schritten) und jeder Texttyp eine Schriftart.
 * Die Werte liegen nur auf diesem Gerät (localStorage) und kommen nicht in die Sicherung.
 */
export const KEY_SCHRIFTTYPEN = TESTVERSION ? 'kb-schrifttypen-test' : 'kb-schrifttypen';

export const TYPEN = [
  { id: 'name', name: 'Kartenname', beispiel: 'Migros Cumulus' },
  { id: 'nr', name: 'Kartennummer', beispiel: 'Karte Nr. 2000 1234 5678' },
  { id: 'text', name: 'Beispieltext', beispiel: 'Beispieltext: Kasse, Rubrik, Einstellungen' },
] as const;
export type TypId = (typeof TYPEN)[number]['id'];

export const ARTEN = [
  { id: '', name: 'Standard', css: '' },
  { id: 'fraunces', name: 'Fraunces', css: "'Fraunces Variable', Georgia, serif" },
  { id: 'robotoslab', name: 'Roboto Slab', css: "'Roboto Slab Variable', Georgia, serif" },
  { id: 'spacemono', name: 'Space Mono', css: "'Space Mono', ui-monospace, monospace" },
  { id: 'atkinson', name: 'Atkinson Hyperlegible', css: "'Atkinson Hyperlegible', system-ui, sans-serif" },
  { id: 'caveat', name: 'Caveat', css: "'Caveat Variable', cursive" },
  { id: 'bebas', name: 'Bebas Neue', css: "'Bebas Neue', Impact, sans-serif" },
] as const;

export const GROESSE_MIN = 50;
export const GROESSE_MAX = 200;
export const STUFEN = 3;
export const STANDARD_GROESSEN: readonly (readonly number[])[] = [
  [85, 85, 85],
  [100, 100, 100],
  [115, 115, 115],
];

export type Stufe = 0 | 1 | 2;
export interface SchriftTypen {
  /** aktive Stufe (das erste, zweite oder dritte A) */
  stufe: Stufe;
  /** groessen[stufe][typ] in Prozent */
  groessen: number[][];
  /** arten[typ] = Kennung aus ARTEN */
  arten: string[];
}

export function standardSchriftTypen(): SchriftTypen {
  return { stufe: 1, groessen: STANDARD_GROESSEN.map((z) => [...z]), arten: TYPEN.map(() => '') };
}

export function begrenzeGroesse(p: unknown, standard = 100): number {
  if (typeof p !== 'number' || !Number.isFinite(p)) return standard;
  return Math.min(GROESSE_MAX, Math.max(GROESSE_MIN, Math.round(p)));
}

/** Macht aus beliebigen gespeicherten Daten einen gültigen Stand. */
export function bereinigeSchriftTypen(x: unknown): SchriftTypen {
  const s = standardSchriftTypen();
  if (typeof x !== 'object' || x === null) return s;
  const o = x as Record<string, unknown>;
  if (o.stufe === 0 || o.stufe === 1 || o.stufe === 2) s.stufe = o.stufe;
  if (Array.isArray(o.groessen)) {
    for (let i = 0; i < STUFEN; i++) {
      const z = o.groessen[i];
      if (!Array.isArray(z)) continue;
      for (let t = 0; t < TYPEN.length; t++) s.groessen[i]![t] = begrenzeGroesse(z[t], STANDARD_GROESSEN[i]![t]);
    }
  }
  if (Array.isArray(o.arten)) {
    for (let t = 0; t < TYPEN.length; t++) {
      const a = o.arten[t];
      s.arten[t] = typeof a === 'string' && ARTEN.some((e) => e.id === a) ? a : '';
    }
  }
  return s;
}

export function naechsteStufe(s: SchriftTypen): SchriftTypen {
  return { ...s, stufe: ((s.stufe + 1) % STUFEN) as Stufe };
}

export function setzeStufe(s: SchriftTypen, stufe: Stufe): SchriftTypen {
  return { ...s, stufe };
}

export function setzeGroesse(s: SchriftTypen, stufe: number, typ: number, wert: number): SchriftTypen {
  const groessen = s.groessen.map((z) => [...z]);
  const zeile = groessen[stufe];
  if (!zeile || typ < 0 || typ >= TYPEN.length) return s;
  zeile[typ] = begrenzeGroesse(wert, zeile[typ]);
  return { ...s, groessen };
}

export function setzeArt(s: SchriftTypen, typ: number, art: string): SchriftTypen {
  if (typ < 0 || typ >= TYPEN.length || !ARTEN.some((e) => e.id === art)) return s;
  const arten = [...s.arten];
  arten[typ] = art;
  return { ...s, arten };
}

export function naechsteArt(aktuell: string): string {
  const i = ARTEN.findIndex((e) => e.id === aktuell);
  return ARTEN[(i + 1) % ARTEN.length]!.id;
}

export const artName = (id: string): string => ARTEN.find((e) => e.id === id)?.name ?? 'Standard';

/** CSS-Variablen für die Wurzel: Faktor und Schriftfamilie je Texttyp bei der aktiven Stufe. */
export function cssVariablen(s: SchriftTypen): Record<string, string> {
  const v: Record<string, string> = {};
  TYPEN.forEach((t, i) => {
    v[`--st-${t.id}`] = String((s.groessen[s.stufe]?.[i] ?? 100) / 100);
    const css = ARTEN.find((e) => e.id === s.arten[i])?.css ?? '';
    v[`--st-fam-${t.id}`] = css || 'inherit';
  });
  // grösste Stufe des Namens: daran misst passeWort.ts, wie stark lange Namen verkleinert werden
  v['--st-name-max'] = String(Math.max(...s.groessen.map((g) => g[0] ?? 100)) / 100);
  return v;
}

type Speicher = Pick<Storage, 'getItem' | 'setItem'>;
const standardSpeicher = (): Speicher | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export function ladeSchriftTypen(sp: Speicher | null = standardSpeicher()): SchriftTypen {
  try {
    const t = sp?.getItem(KEY_SCHRIFTTYPEN);
    return bereinigeSchriftTypen(t ? JSON.parse(t) : undefined);
  } catch {
    return standardSchriftTypen();
  }
}

export function speichereSchriftTypen(s: SchriftTypen, sp: Speicher | null = standardSpeicher()): void {
  try {
    sp?.setItem(KEY_SCHRIFTTYPEN, JSON.stringify(s));
  } catch {
    // Ohne Speicher gilt die Einstellung nur bis zum Schliessen der App.
  }
}
