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

export class KartenDb extends Dexie {
  karten!: Table<Karte, string>;
  constructor(name: string) {
    super(name);
    this.version(1).stores({ karten: 'id, geaendert' });
  }
}

/** Testversion und normale App haben getrennte Datenbanken. */
export const db = new KartenDb(TESTVERSION ? 'karten-butler-test' : 'karten-butler');

export async function alleKarten(d: KartenDb = db): Promise<Karte[]> {
  const alle = await d.karten.toArray();
  return alle.filter((k) => k.geloescht === null);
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
