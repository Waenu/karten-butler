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
  erstellt: number;
  geaendert: number;
  geloescht: number | null;
}

export type Entwurf = Pick<Karte, 'name' | 'nummer' | 'typ' | 'farbe' | 'notiz'>;

export const FARBEN = ['#D32F36', '#E07B1F', '#E2B71F', '#3A9D5D', '#2A9DA8', '#3568C9', '#7A4FC4', '#6B7280'] as const;

export interface Meta {
  key: string;
  wert: number;
}

/** Zeitpunkt des letzten Backups (Millisekunden) */
export const META_LETZTES_BACKUP = 'letztesBackup';

export class KartenDb extends Dexie {
  karten!: Table<Karte, string>;
  meta!: Table<Meta, string>;
  constructor(name: string) {
    super(name);
    this.version(1).stores({ karten: 'id, geaendert' });
    // Version 2 (0.2.0.0): Tabelle für kleine Angaben wie den Zeitpunkt des letzten Backups. Die Karten bleiben unverändert.
    this.version(2).stores({ karten: 'id, geaendert', meta: 'key' });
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
export function ungesichert(roh: readonly Karte[], letztesBackup: number | undefined): number {
  if (letztesBackup === undefined) return roh.filter((k) => k.geloescht === null).length;
  return roh.filter((k) => k.geaendert > letztesBackup).length;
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
