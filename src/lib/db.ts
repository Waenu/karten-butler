import Dexie, { type Table } from 'dexie';
import type { CodeTyp } from './codes';
import { TESTVERSION } from './variante';
import type { TresorDaten } from './tresor';
import type { Bankdaten, KartenArt } from './arten';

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
  /** Platz in der Rubrik bei freier Sortierung, kleinere Zahl zuerst (0.4.0.0) */
  position: number;
  /** Wann die Karte zuletzt geöffnet wurde (0 = noch nie). Ändert `geaendert` bewusst nicht. */
  zuletzt: number;
  /** Wie oft die Karte geöffnet wurde (0.22.0.0), für die Sortierung «Häufig». Ändert `geaendert` bewusst nicht. */
  aufrufe?: number;
  /** Foto der Vorderseite und der Rückseite (0.10.0.0): verkleinertes JPEG als Daten-Adresse. Nur auf dem Gerät und in der Sicherungsdatei, nie im Drive-Hub. */
  foto1?: string;
  foto2?: string;
  /** Gesperrte Karte (0.16.0.0): verschlüsselter Block mit Nummer, Codetyp und Notiz (siehe tresor.ts). Dann sind nummer und notiz leer. */
  gesperrt?: string;
  /** Verschlüsselter Block mit den Fotos einer gesperrten Karte (geht nie ins Hub) */
  gesperrtFotos?: string;
  /** Nur gesperrte Karten (0.24.0.0): winziges Vorschaubild (24 × 15 Punkte) der Vorderseite, unverschlüsselt, nur zum verschwommenen Anzeigen. Zu klein, um etwas zu lesen. */
  vorschau?: string;
  /** Kartenart (0.19.0.0): Bankkarte oder Führerausweis, sonst gewöhnliche Karte. Die Art selbst ist kein Geheimnis. */
  art?: KartenArt;
  /** Nur Führerausweis: die Kategorien (kein Geheimnis) */
  kategorien?: string[];
  /** Nur im Arbeitsspeicher einer entsperrten Bankkarte, wird nie gespeichert */
  bank?: Bankdaten;
  erstellt: number;
  geaendert: number;
  geloescht: number | null;
}

export type Entwurf = Pick<Karte, 'name' | 'nummer' | 'typ' | 'farbe' | 'notiz' | 'rubrikId'> & Partial<Pick<Karte, 'foto1' | 'foto2' | 'gesperrt' | 'gesperrtFotos' | 'vorschau' | 'art' | 'kategorien' | 'bank'>>;

/** Was das Formular liefert: der Entwurf und ob die Karte gesperrt (verschlüsselt) werden soll */
export type KartenEntwurf = Entwurf & { sperren?: boolean };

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
  /** Kachel auf der Startseite ausgeblendet (0.29.0.0). Die Karten bleiben erreichbar. */
  versteckt?: boolean;
  /** Von Hand gewähltes Kachel-Symbol (0.35.0.0), leer = passend zum Namen */
  symbol?: string;
}

export type RubrikEntwurf = Pick<Rubrik, 'name' | 'farbe' | 'versteckt' | 'symbol'>;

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

/** Einstellungen (0.4.0.0), als Zahlen in der Meta-Tabelle: nur auf diesem Gerät, nicht im Backup. */
export const META_SORTIERUNG = 'sortierung';
export const META_ANSICHT = 'ansicht';
export const META_THEMA = 'thema';
export const META_SCHRIFT = 'schrift';
export const META_KNOEPFE = 'knoepfe';
/** Plätze der Leiste auf der Startseite (0.8.0.0), siehe startleiste.ts. Fehlt der Eintrag, gilt die Standardordnung. */
export const META_LEISTE_LAYOUT = 'leisteLayout';
/** Layout der Knopfleiste in den Rubriken (0.35.0.0), gleiche Kodierung wie das der Startseite */
export const META_RUBRIK_LEISTE = 'rubrikLeiste';
/** 1 = Leiste oben unter dem Kopf, sonst unten */
export const META_LEISTE_OBEN = 'leisteOben';
/** Suchfeld unten statt oben (0.25.0.0): 1 = unten */
export const META_SUCHE_UNTEN = 'sucheUnten';
/** Nach so vielen Tagen ohne Backup (bei Änderungen) erinnert die App. 0 = nicht erinnern. */
export const META_BACKUP_TAGE = 'backupTage';
/** Bis dahin (Millisekunden) ist die Backup-Erinnerung mit «Später» ausgeblendet. */
export const META_BACKUP_SPAETER = 'backupSpaeter';
export const BACKUP_TAGE_STANDARD = 30;
export const TAG_MS = 86_400_000;

/** Eine gemerkte Farbe («Meine Farben»). `erstellt` bestimmt die Reihenfolge, die neuste steht vorn. */
export interface MeineFarbe {
  hex: string;
  erstellt: number;
}
/** So viele Farben fasst «Meine Farben» (wie in Zeit Butler). Die älteste fällt heraus. */
export const MAX_MEINE_FARBEN = 12;

export interface Meta {
  key: string;
  wert: number;
}

/** Zeitpunkt des letzten Backups (Millisekunden) */
export const META_LETZTES_BACKUP = 'letztesBackup';
/** Spalten der Kacheln auf der Startseite (2 oder 3) */
export const META_SPALTEN = 'spalten';

/** Der Stand vor dem letzten Abgleich oder Zurückholen. Nur einer, im Browser-Speicher (geht mit diesem verloren). */
export interface Schnappschuss {
  id: 'letzter';
  erstellt: number;
  grund: string;
  karten: Karte[];
  rubriken: Rubrik[];
}

/** Der Tresor in der Datenbank: höchstens ein Eintrag mit dem festen Schlüssel «tresor» */
export type TresorDatensatz = TresorDaten & { schluessel: 'tresor' };

/** Komfort-Entsperren: WebAuthn-Kennung, geräteeigener nicht auslesbarer Schlüssel und der damit verpackte Tresor-Schlüssel */
export interface KomfortDatensatz {
  schluessel: 'komfort';
  tresorId: string;
  credId: ArrayBuffer;
  geraeteKey: CryptoKey;
  verpackt: string;
}

export class KartenDb extends Dexie {
  schnappschuss!: Table<Schnappschuss, string>;
  karten!: Table<Karte, string>;
  meta!: Table<Meta, string>;
  rubriken!: Table<Rubrik, string>;
  farben!: Table<MeineFarbe, string>;
  tresor!: Table<TresorDatensatz, string>;
  komfort!: Table<KomfortDatensatz, string>;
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
    // Version 4 (0.5.0.0): Platz für den Stand vor dem letzten Abgleich.
    this.version(4).stores({ karten: 'id, geaendert', meta: 'key', rubriken: 'id, geaendert', schnappschuss: 'id' });
    // Version 5 (0.7.0.0): «Meine Farben», selbst gemischte und gemerkte Kachelfarben.
    this.version(5).stores({ karten: 'id, geaendert', meta: 'key', rubriken: 'id, geaendert', schnappschuss: 'id', farben: 'hex' });
    // Version 6 (0.16.0.0): Tresor für gesperrte Karten (höchstens ein Eintrag, Kennung 'tresor').
    this.version(6).stores({ karten: 'id, geaendert', meta: 'key', rubriken: 'id, geaendert', schnappschuss: 'id', farben: 'hex', tresor: 'schluessel' });
    // Version 7 (0.20.0.0): Komfort-Entsperren mit der Handy-Sperre, nur auf diesem Gerät (nie in der Sicherung).
    this.version(7).stores({ karten: 'id, geaendert', meta: 'key', rubriken: 'id, geaendert', schnappschuss: 'id', farben: 'hex', tresor: 'schluessel', komfort: 'schluessel' });
  }
}

/** Testversion und normale App haben getrennte Datenbanken. */
export const db = new KartenDb(TESTVERSION ? 'karten-butler-test' : 'karten-butler');

/** Karten aus Versionen vor 0.4.0.0 haben noch keinen Platz und keinen Öffnungszeitpunkt. */
export function normiereKarte(k: Karte): Karte {
  return { ...k, position: typeof k.position === 'number' ? k.position : 0, zuletzt: typeof k.zuletzt === 'number' ? k.zuletzt : 0 };
}

export async function alleKarten(d: KartenDb = db): Promise<Karte[]> {
  const alle = await alleKartenRoh(d);
  return alle.filter((k) => k.geloescht === null);
}

/** Alle Karten, auch die zum Schein gelöschten (für Backup und Abgleich). */
export async function alleKartenRoh(d: KartenDb = db): Promise<Karte[]> {
  return (await d.karten.toArray()).map(normiereKarte);
}

/** Schreibt Karten unverändert in die Datenbank (für den Abgleich, ohne den Änderungszeitpunkt anzufassen). */
export async function kartenSchreiben(karten: readonly Karte[], d: KartenDb = db): Promise<void> {
  await d.karten.bulkPut([...karten]);
}

export async function tresorLesen(d: KartenDb = db): Promise<TresorDaten | null> {
  const t = await d.tresor.get('tresor');
  if (!t) return null;
  const { schluessel: _s, ...daten } = t;
  return daten;
}

export async function tresorSchreiben(daten: TresorDaten, d: KartenDb = db): Promise<void> {
  await d.tresor.put({ ...daten, schluessel: 'tresor' });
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

export type BackupHinweis = 'nie' | 'faellig' | null;

/**
 * Wann die App ans Backup erinnert: nie gesichert (sobald es Karten gibt) oder letztes Backup älter als `tage` Tage UND seither
 * Änderungen. Ohne Änderungen ist das alte Backup ja noch aktuell. `spaeterBis` blendet die Erinnerung zeitweise aus.
 */
export function backupHinweis(p: { karten: number; offen: number; letztesBackup: number | undefined; jetzt: number; tage: number; spaeterBis?: number }): BackupHinweis {
  if (p.karten === 0) return null;
  if (p.spaeterBis !== undefined && p.jetzt < p.spaeterBis) return null;
  if (p.letztesBackup === undefined) return 'nie';
  if (p.tage <= 0) return null;
  return p.offen > 0 && p.jetzt - p.letztesBackup >= p.tage * TAG_MS ? 'faellig' : null;
}

export async function karteLaden(id: string, d: KartenDb = db): Promise<Karte | undefined> {
  const k = await d.karten.get(id);
  return k && k.geloescht === null ? k : undefined;
}

export async function karteSpeichern(entwurf: Entwurf, id?: string, d: KartenDb = db): Promise<Karte> {
  const jetzt = Date.now();
  const bisher = id ? await d.karten.get(id) : undefined;
  const rubrikId = entwurf.rubrikId || bisher?.rubrikId || STANDARD_RUBRIK_ID;
  // Neue Karten und Karten, die in eine andere Rubrik wechseln, kommen ans Ende der Rubrik.
  let position = bisher?.position ?? 0;
  if (!bisher || bisher.rubrikId !== rubrikId) {
    const andere = (await d.karten.toArray()).filter((x) => x.rubrikId === rubrikId && x.geloescht === null);
    position = andere.reduce((m, x) => Math.max(m, typeof x.position === 'number' ? x.position : 0), -1) + 1;
  }
  const karte: Karte = {
    id: bisher?.id ?? crypto.randomUUID(),
    name: entwurf.name.trim(),
    nummer: entwurf.nummer,
    typ: entwurf.typ,
    farbe: entwurf.farbe,
    notiz: entwurf.notiz.trim(),
    rubrikId,
    position,
    zuletzt: bisher?.zuletzt ?? 0,
    erstellt: bisher?.erstellt ?? jetzt,
    geaendert: jetzt,
    geloescht: null,
  };
  if (entwurf.foto1) karte.foto1 = entwurf.foto1;
  if (entwurf.foto2) karte.foto2 = entwurf.foto2;
  if (entwurf.art) karte.art = entwurf.art;
  if (entwurf.kategorien && entwurf.kategorien.length > 0) karte.kategorien = entwurf.kategorien;
  // Bankdaten (entwurf.bank) werden nie gespeichert, nur verschlüsselt im Block `gesperrt`.
  if (bisher?.aufrufe) karte.aufrufe = bisher.aufrufe;
  if (entwurf.gesperrt) karte.gesperrt = entwurf.gesperrt;
  if (entwurf.gesperrtFotos) karte.gesperrtFotos = entwurf.gesperrtFotos;
  if (entwurf.gesperrt && entwurf.vorschau) karte.vorschau = entwurf.vorschau;
  await d.karten.put(karte);
  return karte;
}

/** Merkt sich das Öffnen für «zuletzt benutzt». Der Änderungszeitpunkt bleibt, damit es weder den Backup-Hinweis noch den Abgleich auslöst. */
export async function karteGeoeffnet(id: string, d: KartenDb = db): Promise<number | undefined> {
  const k = await d.karten.get(id);
  if (!k || k.geloescht !== null) return undefined;
  const jetzt = Date.now();
  await d.karten.put({ ...normiereKarte(k), zuletzt: jetzt, aufrufe: (k.aufrufe ?? 0) + 1 });
  return jetzt;
}

/** Setzt die Plätze einer Rubrik nach der Liste der Kennungen. Nur Karten, deren Platz sich ändert, bekommen einen neuen Zeitpunkt. */
export async function kartenOrdnen(ids: readonly string[], d: KartenDb = db): Promise<void> {
  const jetzt = Date.now();
  const alle = new Map((await d.karten.toArray()).map((k) => [k.id, normiereKarte(k)] as const));
  const neu: Karte[] = [];
  ids.forEach((id, i) => {
    const k = alle.get(id);
    if (k && k.position !== i) neu.push({ ...k, position: i, geaendert: jetzt });
  });
  if (neu.length > 0) await d.karten.bulkPut(neu);
}

/** Löscht nur zum Schein (Löschzeitpunkt setzen), damit der Abgleich das Löschen weitergeben kann. */
export async function karteLoeschen(id: string, d: KartenDb = db): Promise<void> {
  const k = await d.karten.get(id);
  if (!k) return;
  const jetzt = Date.now();
  await d.karten.put({ ...k, geloescht: jetzt, geaendert: jetzt });
}

/** Papierkorb (0.37.0.0): eine gelöschte Karte zurückholen. Die neue Änderungszeit sorgt dafür, dass sie auch beim Abgleich gewinnt. */
export async function karteZurueckholen(id: string, d: KartenDb = db): Promise<void> {
  const k = await d.karten.get(id);
  if (!k || k.geloescht === null) return;
  await d.karten.put({ ...k, geloescht: null, geaendert: Math.max(Date.now(), k.geaendert + 1) });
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
  const versteckt = entwurf.versteckt ?? bisher?.versteckt;
  if (versteckt) rubrik.versteckt = true;
  // leerer Text = zurück zu «automatisch», undefined = unverändert
  const symbol = entwurf.symbol !== undefined ? entwurf.symbol : bisher?.symbol;
  if (symbol) rubrik.symbol = symbol;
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

// ---- Stand vor dem Abgleich ----

/**
 * Legt den jetzigen Stand als «letzten Stand» ab. Ein Gerät ohne Karten wird nicht abgelegt, damit ein früher gesicherter Stand
 * nicht von einem leeren überschrieben wird. Gibt an, ob etwas abgelegt wurde.
 */
export async function schnappschussSpeichern(grund: string, d: KartenDb = db): Promise<boolean> {
  const karten = await alleKartenRoh(d);
  if (karten.every((k) => k.geloescht !== null)) return false;
  await d.schnappschuss.put({ id: 'letzter', erstellt: Date.now(), grund, karten, rubriken: await d.rubriken.toArray() });
  return true;
}

export async function schnappschussLesen(d: KartenDb = db): Promise<Schnappschuss | undefined> {
  return d.schnappschuss.get('letzter');
}

/**
 * Holt den abgelegten Stand zurück und legt den jetzigen als neuen «letzten Stand» ab. So lässt sich auch das Zurückholen
 * rückgängig machen. Gibt es nichts Abgelegtes, passiert nichts.
 */
export async function schnappschussZurueck(d: KartenDb = db): Promise<boolean> {
  return d.transaction('rw', d.karten, d.rubriken, d.schnappschuss, async () => {
    const alt = await d.schnappschuss.get('letzter');
    if (!alt) return false;
    const jetztKarten = (await d.karten.toArray()).map(normiereKarte);
    const jetztRubriken = await d.rubriken.toArray();
    await d.karten.clear();
    await d.rubriken.clear();
    await d.karten.bulkPut(alt.karten);
    await d.rubriken.bulkPut(alt.rubriken);
    await d.schnappschuss.put({ id: 'letzter', erstellt: Date.now(), grund: 'vor dem Zurückholen', karten: jetztKarten, rubriken: jetztRubriken });
    return true;
  });
}

// ---- Meine Farben (0.7.0.0) ----

const HEX = /^#[0-9a-f]{6}$/i;

/** Gemerkte Farben, die neuste zuerst. */
export async function meineFarben(d: KartenDb = db): Promise<string[]> {
  return (await d.farben.toArray()).sort((a, b) => b.erstellt - a.erstellt).map((f) => f.hex);
}

async function kuerzeFarben(d: KartenDb): Promise<void> {
  const alle = (await d.farben.toArray()).sort((a, b) => b.erstellt - a.erstellt);
  const zuviel = alle.slice(MAX_MEINE_FARBEN);
  if (zuviel.length > 0) await d.farben.bulkDelete(zuviel.map((f) => f.hex));
}

/** Merkt eine Farbe; eine schon gemerkte rückt nach vorn. */
export async function farbeMerken(hex: string, d: KartenDb = db): Promise<void> {
  if (!HEX.test(hex)) return;
  await d.farben.put({ hex: hex.toUpperCase(), erstellt: Date.now() });
  await kuerzeFarben(d);
}

export async function farbeVergessen(hex: string, d: KartenDb = db): Promise<void> {
  await d.farben.delete(hex.toUpperCase());
}

/**
 * Übernimmt Farben aus einem Backup (neuste zuerst): Was hier fehlt, kommt dazu und liegt hinter den eigenen. Nichts wird gelöscht,
 * denn was in einer Datei fehlt, gilt nie als gelöscht.
 */
export async function farbenZusammenfuehren(fremd: readonly string[], d: KartenDb = db): Promise<void> {
  const da = new Set((await d.farben.toArray()).map((f) => f.hex));
  const neu = fremd.filter((h) => HEX.test(h)).map((h) => h.toUpperCase()).filter((h, i, l) => !da.has(h) && l.indexOf(h) === i);
  if (neu.length === 0) return;
  await d.farben.bulkPut(neu.map((hex, i) => ({ hex, erstellt: neu.length - i })));
  await kuerzeFarben(d);
}
