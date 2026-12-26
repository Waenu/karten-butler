import type { Karte } from './db';
import { ALLE_RUBRIKEN_SICHTBAR, HAEUFIG_SICHTBAR, MINIATUR_NAME_AUSSEN_SICHTBAR, MINIATUR_SICHTBAR } from './variante';

/** Reihenfolge der Karten in einer Rubrik. Der Sortierknopf schaltet bei jedem Tippen zum nächsten Eintrag. */
export const ALLE_SORTIERUNGEN = [
  { id: 0, name: 'Alphabet', kurz: 'A–Z' },
  { id: 1, name: 'Zuletzt benutzt', kurz: 'Zuletzt' },
  { id: 2, name: 'Frei', kurz: 'Frei' },
  { id: 3, name: 'Häufig', kurz: 'Häufig' },
  { id: 4, name: 'Alle Rubriken', kurz: 'Alle' },
] as const;
/** 4 = Alphabet über die Karten aller Rubriken */
export const SORT_ALLE_RUBRIKEN = 4;
export type Sortierung = 0 | 1 | 2 | 3 | 4;
/** «Häufig» (0.22.0.0) gibt es zuerst nur in der Testversion */
export const SORTIERUNGEN = ALLE_SORTIERUNGEN.filter((s) => (s.id !== 3 || HAEUFIG_SICHTBAR) && (s.id !== 4 || ALLE_RUBRIKEN_SICHTBAR));

export const ALLE_ANSICHTEN = [
  { id: 0, name: 'Liste' },
  { id: 1, name: 'Karten' },
  { id: 2, name: 'Miniaturen' },
] as const;
export type KartenAnsicht = 0 | 1 | 2;
/** «Miniaturen» (0.23.0.0) gibt es zuerst nur in der Testversion */
export const ANSICHTEN = ALLE_ANSICHTEN.filter((a) => a.id !== 2 || (MINIATUR_SICHTBAR && MINIATUR_NAME_AUSSEN_SICHTBAR));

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
/** Gespeichert wird die Schriftgrösse in Prozent (70 bis 200, Schritte zu 5). Ältere Stände hatten die Stufen 0 bis 3. */
export type Schrift = number;
export const SCHRIFT_MIN = 70;
export const SCHRIFT_MAX = 200;
export const SCHRIFT_SCHRITT = 5;
export const SCHRIFT_STANDARD = 100;

/** Rundet auf 5 % und hält 70 bis 200 ein. Kein gültiger Wert gibt 100. */
export function begrenzeSchrift(p: number): number {
  if (typeof p !== 'number' || !Number.isFinite(p)) return SCHRIFT_STANDARD;
  const r = Math.round(p / SCHRIFT_SCHRITT) * SCHRIFT_SCHRITT;
  return Math.min(SCHRIFT_MAX, Math.max(SCHRIFT_MIN, r));
}

/** Liest den gespeicherten Wert: 0 bis 3 sind die alten Stufen, ab 70 Prozent. */
export function schriftAusMeta(v: number | undefined): number {
  if (v === undefined) return SCHRIFT_STANDARD;
  if (Number.isInteger(v) && v >= 0 && v <= 3) return SCHRIFTEN[v as 0 | 1 | 2 | 3].prozent;
  return begrenzeSchrift(v);
}

/** Der Knopf auf der Startseite springt durch diese Stufen (nächste grössere, nach der letzten wieder die kleinste). */
export const SCHRIFT_STUFEN = [92, 100, 115, 130, 150] as const;
export function naechsteSchriftStufe(p: number): number {
  return SCHRIFT_STUFEN.find((s) => s > p) ?? SCHRIFT_STUFEN[0];
}

export type KnopfId = 'suche' | 'thema' | 'sortieren' | 'ansicht' | 'schrift' | 'haus' | 'spalten' | 'einstellungen';

/** Knöpfe der Funktionsleiste: jeder lässt sich in den Einstellungen ein- und ausschalten. */
export const KNOEPFE = [
  { id: 'suche', bit: 1, name: 'Suche', info: 'Das Suchfeld erst nach Tippen auf die Lupe zeigen. Aus: Das Feld ist immer sichtbar.', standard: false },
  { id: 'thema', bit: 2, name: 'Hell / Dunkel', info: 'Wechselt zwischen System, Hell und Dunkel.', standard: true },
  { id: 'sortieren', bit: 4, name: 'Sortieren', info: 'Alphabet, zuletzt benutzt oder frei: ein Knopf, mehrmals tippen.', standard: true },
  { id: 'ansicht', bit: 8, name: 'Ansicht', info: 'Karten als Liste oder als kleine Karten.', standard: true },
  { id: 'schrift', bit: 16, name: 'Schriftgrösse', info: 'Springt durch die Stufen 92, 100, 115, 130 und 150 %. Genau einstellen: Allgemein.', standard: true },
  { id: 'haus', bit: 32, name: 'Home', info: 'Springt von jeder Rubrik zurück auf die Startseite.', standard: true },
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
  if (modus === 3) return k.sort((a, b) => (b.aufrufe ?? 0) - (a.aufrufe ?? 0) || b.zuletzt - a.zuletzt || nach(a.name, b.name));
  if (modus === 2) return k.sort((a, b) => a.position - b.position || nach(a.name, b.name));
  return k.sort((a, b) => nach(a.name, b.name));
}

export function naechste<T extends { id: number }>(liste: readonly T[], aktuell: number): T {
  const i = liste.findIndex((x) => x.id === aktuell);
  return liste[(i + 1) % liste.length] as T;
}

/** Mögliche Abstände der Backup-Erinnerung in Tagen. 0 = aus. */
export const BACKUP_TAGE_WAHL: readonly number[] = [3, 7, 14, 30, 0];
