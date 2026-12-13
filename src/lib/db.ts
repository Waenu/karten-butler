import Dexie, { type Table } from 'dexie';
import type { CodeTyp } from './codes';
import { TESTVERSION } from './variante';

/**
 * Eine Karte. `geaendert` und `geloescht` (Löschzeitpunkt oder null) sind schon jetzt da, damit der Abgleich mit dem
 * Laptop in 0.2.0.0 pro Karte die neuere Änderung übernehmen kann, ohne dass sich das Datenformat ändern muss.
 */
export interface Karte {
  id: string;
  name: string;
  nummer: string;
  typ: CodeTyp;
  /** Farbe als Hex-Wert, nur zum Wiedererkennen in der Liste */
  farbe: string;
  notiz: string;
  /** Rubrik, in der die Karte liegt (0.3.0.0) */
  rubrikId: string;
  erstellt: number;
  geaendert: number;
  geloescht: number | null;
}

export type Entwurf = Pick<Karte, 'name' | 'nummer' | 'typ' | 'farbe' | 'notiz' | 'rubrikId'>;

/**
 * Eine Rubrik (Kachel auf der Startseite), zum Beispiel «Kreditkarten». Wie die Karten mit `geaendert` und `geloescht`,
 * damit der Abgleich Änderungen und Löschungen pro Rubrik übernehmen kann.
 */
export interface Rubrik {
  id: string;
  name: string;
  /** Kachelfarbe als Hex-Wert (#RRGGBB) */
  farbe: string;
  /** Platz auf der Startseite, kleinere Zahl zuerst */
  position: number;
  erstellt: number;
  geaendert: number;
  geloescht: number | null;
}

export type RubrikEntwurf = Pick<Rubrik, 'name' | 'farbe'>;

/** Feste Kennungen: Auf jedem Gerät dieselben, damit der Abgleich keine doppelten Rubriken erzeugt. */
export const STANDARD_RUBRIKEN: readonly Pick<Rubrik, 'id' | 'name' | 'farbe'>[] = [
  { id: 'rubrik-einkaufen', name: 'Einkaufen', farbe: '#3A9D5D' },
  { id: 'rubrik-kreditkarten', name: 'Kreditkarten', farbe: '#3568C9' },
  { id: 'rubrik-id-pass', name: 'ID und Pass', farbe: '#7A4FC4' },
];
/** Kennung der Sammelkachel für Karten, deren Rubrik es nicht mehr gibt (zum Beispiel nach einem Abgleich). Keine echte Rubrik. */
export const OHNE_RUBRIK = '__ohne';
/** Hierhin gehören Karten ohne Rubrik (alle Karten aus den Versionen vor 0.3.0.0). */
export const STANDARD_RUBRIK_ID = 'rubrik-einkaufen';

export const FARBEN = ['#D32F36', '#E07B1F', '#E2B71F', '#3A9D5D', '#2A9DA8', '#3568C9', '#7A4FC4', '#6B7280'] as const;

export interface Meta {
  key: string;
  wert: number;
}

/** Zeitpunkt des letzten Backups (Millisekunden) */
export const META_LETZTES_BACKUP = 'letztesBackup';
/** Spalten der Kacheln auf der Startseite (2 oder 3) */
export const META_SPALTEN = 'spalten';

export class KartenDb extends Dexie {
  karten!: Table<Karte, string>;
  meta!: Table<Meta, string>;
  rubriken!: Table<Rubrik, string>;
  constructor(name: string) {
    super(name);
    this.version(1).stores({ karten: 'id, geaendert' });
    // Version 2 (0.2.0.0): Tabelle für kleine Angaben wie den Zeitpunkt des letzten Backups. Die Karten bleiben unverändert.
    this.version(2).stores({ karten: 'id, geaendert', meta: 'key' });
    // Version 3 (0.3.0.0): Rubriken. Bestehende Karten kommen in die Standardrubrik. Der Änderungszeitpunkt bleibt unberührt,
    // damit der Backup-Hinweis nicht wegen dieser stillen Umstellung auftaucht.
    this.version(3)
      .stores({ karten: 'id, geaendert', meta: 'key', rubriken: 'id, geaendert' })
      .upgrade((tx) =>
        tx
          .table('karten')
          .toCollection()
          .modify((k: Partial<Karte>) => {
            if (!k.rubrikId) k.rubrikId = STANDARD_RUBRIK_ID;
          }),
      );
  }
}

/** Testversion und normale App haben getrennte Datenbanken. */
export const db = new KartenDb(TESTVERSION ? 'karten-butler-test' : 'karten-butler');

export async function alleKarten(d: KartenDb = db): Promise<Karte[]> {
  const alle = await d.karten.toArray();
  return alle.filter((k) => k.geloescht === null);
}

/** Alle Karten, auch die zum Schein gelöschten (für Backup und Abgleich). */
export async function alleKartenRoh(d: KartenDb = db): Promise<Karte[]> {
  return d.karten.toArray();
}

/** Schreibt Karten unverändert in die Datenbank (für den Abgleich, ohne den Änderungszeitpunkt anzufassen). */
export async function kartenSchreiben(karten: readonly Karte[], d: KartenDb = db): Promise<void> {
  await d.karten.bulkPut([...karten]);
}

export async function metaLesen(key: string, d: KartenDb = db): Promise<number | undefined> {
  return (await d.meta.get(key))?.wert;
}

export async function metaSchreiben(key: string, wert: number, d: KartenDb = db): Promise<void> {
  await d.meta.put({ key, wert });
}

/**
 * Wie viele Karten seit dem letzten Backup neu oder geändert sind (inklusive Löschungen).
 * Ohne bisheriges Backup zählen alle vorhandenen Karten.
 */
export function ungesichert(roh: readonly Karte[], letztesBackup: number | undefined, rubriken: readonly Rubrik[] = []): number {
  if (letztesBackup === undefined) return roh.filter((k) => k.geloescht === null).length;
  return roh.filter((k) => k.geaendert > letztesBackup).length + rubriken.filter((r) => r.geaendert > letztesBackup).length;
}

export async function karteLaden(id: string, d: KartenDb = db): Promise<Karte | undefined> {
  const k = await d.karten.get(id);
  return k && k.geloescht === null ? k : undefined;
}

export async function karteSpeichern(entwurf: Entwurf, id?: string, d: KartenDb = db): Promise<Karte> {
  const jetzt = Date.now();
  const bisher = id ? await d.karten.get(id) : undefined;
  const karte: Karte = {
    id: bisher?.id ?? crypto.randomUUID(),
    name: entwurf.name.trim(),
    nummer: entwurf.nummer,
    typ: entwurf.typ,
    farbe: entwurf.farbe,
    notiz: entwurf.notiz.trim(),
    rubrikId: entwurf.rubrikId || bisher?.rubrikId || STANDARD_RUBRIK_ID,
    erstellt: bisher?.erstellt ?? jetzt,
    geaendert: jetzt,
    geloescht: null,
  };
  await d.karten.put(karte);
  return karte;
}

/** Löscht nur zum Schein (Löschzeitpunkt setzen), damit der Abgleich das Löschen weitergeben kann. */
export async function karteLoeschen(id: string, d: KartenDb = db): Promise<void> {
  const k = await d.karten.get(id);
  if (!k) return;
  const jetzt = Date.now();
  await d.karten.put({ ...k, geloescht: jetzt, geaendert: jetzt });
}

// ---- Rubriken ----

/** Reihenfolge auf der Startseite: nach Platz, bei Gleichstand nach Name. */
export function sortiereRubriken<T extends Pick<Rubrik, 'position' | 'name'>>(liste: readonly T[]): T[] {
  return [...liste].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name, 'de-CH', { sensitivity: 'base' }));
}

/** Alle Rubriken, auch die zum Schein gelöschten (für Backup und Abgleich). */
export async function alleRubrikenRoh(d: KartenDb = db): Promise<Rubrik[]> {
  return d.rubriken.toArray();
}

/** Schreibt Rubriken unverändert in die Datenbank (für den Abgleich). */
export async function rubrikenSchreiben(rubriken: readonly Rubrik[], d: KartenDb = db): Promise<void> {
  await d.rubriken.bulkPut([...rubriken]);
}

/**
 * Legt die drei Standardrubriken an, aber nur in einer ganz leeren Rubriken-Tabelle (auch ohne zum Schein gelöschte).
 * Zeitpunkt 0: Jede echte Änderung, auch aus einem Backup, ist neuer und gewinnt, und der Backup-Hinweis bleibt still.
 */
export async function standardRubrikenAnlegen(d: KartenDb = db): Promise<void> {
  if ((await d.rubriken.count()) > 0) return;
  await d.rubriken.bulkPut(
    STANDARD_RUBRIKEN.map((r, i) => ({ ...r, position: i, erstellt: 0, geaendert: 0, geloescht: null })),
  );
}

export async function rubrikSpeichern(entwurf: RubrikEntwurf, id?: string, d: KartenDb = db): Promise<Rubrik> {
  const jetzt = Date.now();
  const bisher = id ? await d.rubriken.get(id) : undefined;
  const alle = bisher ? [] : await d.rubriken.toArray();
  const rubrik: Rubrik = {
    id: bisher?.id ?? crypto.randomUUID(),
    name: entwurf.name.trim(),
    farbe: entwurf.farbe,
    position: bisher?.position ?? alle.reduce((m, r) => Math.max(m, r.position), -1) + 1,
    erstellt: bisher?.erstellt ?? jetzt,
    geaendert: jetzt,
    geloescht: null,
  };
  await d.rubriken.put(rubrik);
  return rubrik;
}

/** Setzt die Plätze nach der Liste der Kennungen. Nur Rubriken, deren Platz sich ändert, bekommen einen neuen Zeitpunkt. */
export async function rubrikenOrdnen(ids: readonly string[], d: KartenDb = db): Promise<void> {
  const jetzt = Date.now();
  const alle = new Map((await d.rubriken.toArray()).map((r) => [r.id, r] as const));
  const neu: Rubrik[] = [];
  ids.forEach((id, i) => {
    const r = alle.get(id);
    if (r && r.position !== i) neu.push({ ...r, position: i, geaendert: jetzt });
  });
  if (neu.length > 0) await d.rubriken.bulkPut(neu);
}

/** Anzahl Karten (nicht gelöscht) in einer Rubrik. */
export async function kartenInRubrik(id: string, d: KartenDb = db): Promise<number> {
  return (await d.karten.toArray()).filter((k) => k.geloescht === null && k.rubrikId === id).length;
}

/** Löscht nur zum Schein und nur eine leere Rubrik. Sonst gibt es einen Fehler, damit nie Karten ihre Rubrik verlieren. */
export async function rubrikLoeschen(id: string, d: KartenDb = db): Promise<void> {
  const r = await d.rubriken.get(id);
  if (!r) return;
  if ((await kartenInRubrik(id, d)) > 0) throw new Error('Die Rubrik enthält noch Karten.');
  const jetzt = Date.now();
  await d.rubriken.put({ ...r, geloescht: jetzt, geaendert: jetzt });
}
