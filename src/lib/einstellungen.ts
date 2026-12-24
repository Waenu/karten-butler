import type { Karte } from './db';

/** Reihenfolge der Karten in einer Rubrik. Der Sortierknopf schaltet bei jedem Tippen zum nächsten Eintrag. */
export const SORTIERUNGEN = [
  { id: 0, name: 'Alphabet', kurz: 'A–Z' },
  { id: 1, name: 'Zuletzt benutzt', kurz: 'Zuletzt' },
  { id: 2, name: 'Frei', kurz: 'Frei' },
] as const;
export type Sortierung = 0 | 1 | 2;

export const ANSICHTEN = [
  { id: 0, name: 'Liste' },
  { id: 1, name: 'Karten' },
] as const;
export type KartenAnsicht = 0 | 1;

export const THEMEN = [
  { id: 0, name: 'System' },
  { id: 1, name: 'Hell' },
  { id: 2, name: 'Dunkel' },
] as const;
export type Thema = 0 | 1 | 2;

/** Schriftgrösse als Prozent der Grundgrösse. */
export const SCHRIFTEN = [
  { id: 0, name: 'Klein', prozent: 92 },
  { id: 1, name: 'Mittel', prozent: 100 },
  { id: 2, name: 'Gross', prozent: 115 },
  { id: 3, name: 'Sehr gross', prozent: 130 },
] as const;
export type Schrift = 0 | 1 | 2 | 3;

export type KnopfId = 'suche' | 'thema' | 'sortieren' | 'ansicht' | 'schrift' | 'haus' | 'spalten' | 'einstellungen';

/** Knöpfe der Funktionsleiste: jeder lässt sich in den Einstellungen ein- und ausschalten. */
export const KNOEPFE = [
  { id: 'suche', bit: 1, name: 'Suche', info: 'Das Suchfeld erst nach Tippen auf die Lupe zeigen. Aus: Das Feld ist immer sichtbar.', standard: false },
  { id: 'thema', bit: 2, name: 'Hell / Dunkel', info: 'Wechselt zwischen System, Hell und Dunkel.', standard: true },
  { id: 'sortieren', bit: 4, name: 'Sortieren', info: 'Alphabet, zuletzt benutzt oder frei: ein Knopf, mehrmals tippen.', standard: true },
  { id: 'ansicht', bit: 8, name: 'Ansicht', info: 'Karten als Liste oder als kleine Karten.', standard: true },
  { id: 'schrift', bit: 16, name: 'Schriftgrösse', info: 'Wechselt zwischen klein, mittel, gross und sehr gross.', standard: true },
  { id: 'haus', bit: 32, name: 'Haus', info: 'Springt von jeder Rubrik zurück auf die Startseite.', standard: true },
  { id: 'spalten', bit: 64, name: 'Spalten', info: 'Wechselt zwischen 2 und 3 Spalten.', standard: true },
  { id: 'einstellungen', bit: 128, name: 'Einstellungen', info: 'Knopf in der Leiste der Startseite. Aus: Die Einstellungen öffnest du in einer Rubrik oben rechts.', standard: false },
] as const;

/** So viele Knöpfe passen in die Leiste unten. Es zählen die eingeschalteten, in dieser Reihenfolge. */
export const MAX_KNOEPFE = 4;
/** Reihenfolge in der Leiste unten (links nach rechts). */
export const LEISTE_REIHENFOLGE: readonly KnopfId[] = ['haus', 'suche', 'sortieren', 'ansicht', 'schrift', 'thema', 'spalten', 'einstellungen'];

export const STANDARD_KNOEPFE: number = KNOEPFE.reduce((m, k) => (k.standard ? m | k.bit : m), 0);

export function knopfAn(maske: number, id: KnopfId): boolean {
  const k = KNOEPFE.find((x) => x.id === id);
  return !!k && (maske & k.bit) !== 0;
}

export function knopfSchalten(maske: number, id: KnopfId): number {
  const k = KNOEPFE.find((x) => x.id === id);
  return k ? maske ^ k.bit : maske;
}

/** Wert aus der Datenbank auf einen erlaubten Wert bringen. */
export function waehle<T extends number>(erlaubt: readonly T[], wert: number | undefined, standard: T): T {
  return erlaubt.find((e) => e === wert) ?? standard;
}

function nach(a: string, b: string): number {
  return a.localeCompare(b, 'de-CH', { sensitivity: 'base' });
}

/** Sortiert Karten nach Modus. Bei Gleichstand entscheidet der Name, damit die Reihenfolge nie wackelt. */
export function sortiereKarten(karten: readonly Karte[], modus: Sortierung): Karte[] {
  const k = [...karten];
  if (modus === 1) return k.sort((a, b) => b.zuletzt - a.zuletzt || nach(a.name, b.name));
  if (modus === 2) return k.sort((a, b) => a.position - b.position || nach(a.name, b.name));
  return k.sort((a, b) => nach(a.name, b.name));
}

export function naechste<T extends { id: number }>(liste: readonly T[], aktuell: number): T {
  const i = liste.findIndex((x) => x.id === aktuell);
  return liste[(i + 1) % liste.length] as T;
}

/** Mögliche Abstände der Backup-Erinnerung in Tagen. 0 = aus. */
export const BACKUP_TAGE_WAHL: readonly number[] = [3, 7, 14, 30, 0];
