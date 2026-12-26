import { bereinigeKategorien, istKartenArt } from './arten';
import { MAX_FOTO_BLOCK, istBlock, pruefeTresorDaten, type TresorDaten } from './tresor';
import { CODE_TYPEN } from './codes';
import { istKachelSymbol } from './kachelSymbole';
import { STANDARD_RUBRIK_ID, type Karte, type Rubrik } from './db';

/**
 * Verschlüsseltes Backup und Abgleich.
 *
 * Datei: ein JSON-Text mit Kopfdaten (Kennung, Version, Schlüsselableitung, Salz, IV) und den verschlüsselten Karten.
 * Verschlüsselung: AES-256-GCM, Schlüssel aus dem Passwort per PBKDF2-SHA256. Die Kopfdaten sind als «zusätzlich
 * authentifizierte Daten» geschützt: Wer sie ändert, kann die Datei nicht mehr entschlüsseln.
 * Das Passwort wird NFKC-normalisiert, damit «ä» auf Handy und Laptop dasselbe ergibt.
 */

export const MIN_PASSWORT = 10;
export const STANDARD_ITER = 600_000;
const MAX_ITER = 5_000_000;
const KENNUNG = 'Karten Butler Backup';
/** Schema-Nummer des Inhalts (`format` im verschlüsselten Teil). Bei jeder Änderung des Datenformats erhöhen, ältere bleiben lesbar. */
/** Neuestes Format. Geschrieben wird 7 nur, wenn eine Karte ein Vorschaubild trägt, sonst 6 (ältere App-Stände bleiben lesefähig). */
export const BACKUP_SCHEMA = 9;
/** Format 9 (0.35.0.0): nur wenn eine Rubrik ein von Hand gewähltes Kachel-Symbol hat */
export const BACKUP_SCHEMA_MIT_SYMBOL = 9;
export const BACKUP_SCHEMA_MIT_VERSTECKT = 8;
export const BACKUP_SCHEMA_MIT_VORSCHAU = 7;
export const BACKUP_SCHEMA_OHNE_VORSCHAU = 6;
/** Format 8 (0.29.0.0): nur wenn eine Rubrik versteckt ist. Format 7: nur wenn eine Karte ein Vorschaubild trägt. Sonst 6. */
export function schemaFuer(karten: readonly Karte[], rubriken: readonly Rubrik[] = []): number {
  if (rubriken.some((r) => r.symbol)) return BACKUP_SCHEMA_MIT_SYMBOL;
  if (rubriken.some((r) => r.versteckt)) return BACKUP_SCHEMA_MIT_VERSTECKT;
  return karten.some((k) => k.vorschau) ? BACKUP_SCHEMA_MIT_VORSCHAU : BACKUP_SCHEMA_OHNE_VORSCHAU;
}

export class BackupFehler extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupFehler';
  }
}

interface Kopf {
  kb: string;
  v: number;
  kdf: string;
  iter: number;
  salt: string;
  iv: string;
}
interface Datei extends Kopf {
  daten: string;
  /** Freiwilliger Passwort-Hinweis, lesbar im Dateikopf (gehört nicht zum verschlüsselten Teil und nicht zur Prüfsumme) */
  hinweis?: string;
}

export const MAX_HINWEIS = 120;
/** Bereinigt den Hinweis: keine Steuerzeichen, Leerraum zusammengefasst, höchstens 120 Zeichen. */
export function bereinigeHinweis(t: unknown): string {
  if (typeof t !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return t.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_HINWEIS);
}

/** Liest den Passwort-Hinweis aus einer Sicherungsdatei, ohne Passwort. Ohne Hinweis oder bei einer fremden Datei: leer. */
export function leseHinweis(text: string): string {
  try {
    const d = JSON.parse(text) as Partial<Datei>;
    return d && d.kb === KENNUNG ? bereinigeHinweis(d.hinweis) : '';
  } catch {
    return '';
  }
}

export interface Inhalt {
  /** Tresor für gesperrte Karten (ab Format 5), sonst null */
  tresor: TresorDaten | null;
  exportiertAm: number;
  karten: Karte[];
  /** Rubriken (ab Format 2, in älteren Dateien leer) */
  rubriken: Rubrik[];
  /** «Meine Farben», neuste zuerst (ab Format 3, in älteren Dateien leer) */
  farben: string[];
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function zuB64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

function vonB64(s: string): Uint8Array<ArrayBuffer> {
  let roh: string;
  try {
    roh = atob(s);
  } catch {
    throw new BackupFehler('Die Datei ist beschädigt.');
  }
  const out = new Uint8Array(roh.length);
  for (let i = 0; i < roh.length; i++) out[i] = roh.charCodeAt(i);
  return out;
}

function aad(h: Kopf): Uint8Array<ArrayBuffer> {
  return enc.encode([h.kb, h.v, h.kdf, h.iter, h.salt, h.iv].join('|'));
}

async function schluessel(passwort: string, salt: Uint8Array<ArrayBuffer>, iter: number): Promise<CryptoKey> {
  const roh = await crypto.subtle.importKey('raw', enc.encode(passwort.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, roh, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

/** Fehlertext, wenn das Passwort zu kurz ist, sonst null. */
export function pruefePasswort(passwort: string): string | null {
  return passwort.length >= MIN_PASSWORT ? null : `Das Passwort braucht mindestens ${MIN_PASSWORT} Zeichen.`;
}

/** Verschlüsselt alle Karten (auch die zum Schein gelöschten, damit der Abgleich Löschungen weitergeben kann). */
export async function verschluessle(
  karten: readonly Karte[],
  passwort: string,
  iter = STANDARD_ITER,
  jetzt = Date.now(),
  rubriken: readonly Rubrik[] = [],
  farben: readonly string[] = [],
  hinweis = '',
  tresor: TresorDaten | null = null,
): Promise<string> {
  return verschluesseleInhalt({ format: schemaFuer(karten, rubriken), exportiertAm: jetzt, karten, rubriken, farben, tresor }, passwort, iter, hinweis);
}

/** Verschlüsselt einen beliebigen Inhalt im Dateiformat. Eigene Funktion, damit Tests auch alte Formate erzeugen können. */
export async function verschluesseleInhalt(inhalt: object, passwort: string, iter = STANDARD_ITER, hinweis = ''): Promise<string> {
  const fehler = pruefePasswort(passwort);
  if (fehler) throw new BackupFehler(fehler);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const kopf: Kopf = { kb: KENNUNG, v: 1, kdf: 'PBKDF2-SHA256', iter, salt: zuB64(salt), iv: zuB64(iv) };
  const klar = enc.encode(JSON.stringify(inhalt));
  const key = await schluessel(passwort, salt, iter);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(kopf) }, key, klar));
  const h = bereinigeHinweis(hinweis);
  if (h && passwort.length >= 4 && h.toLocaleLowerCase('de-CH').includes(passwort.toLocaleLowerCase('de-CH'))) {
    throw new BackupFehler('Der Hinweis enthält das Passwort. Bitte einen anderen Hinweis wählen.');
  }
  const datei: Datei = { ...kopf, ...(h ? { hinweis: h } : {}), daten: zuB64(ct) };
  return JSON.stringify(datei);
}

function istZahl(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

/** Prüft eine Karte aus einer Datei streng, bevor sie in die Datenbank kommt. */
export function pruefeKarte(x: unknown): Karte {
  const k = x as Record<string, unknown> | null;
  const typen = CODE_TYPEN.map((t) => t.id as string);
  if (
    !k ||
    typeof k !== 'object' ||
    typeof k.id !== 'string' ||
    k.id.length < 8 ||
    k.id.length > 64 ||
    typeof k.name !== 'string' ||
    k.name.length > 200 ||
    typeof k.nummer !== 'string' ||
    k.nummer.length > 2000 ||
    typeof k.typ !== 'string' ||
    !typen.includes(k.typ) ||
    typeof k.farbe !== 'string' ||
    !/^#[0-9a-fA-F]{6}$/.test(k.farbe) ||
    typeof k.notiz !== 'string' ||
    k.notiz.length > 2000 ||
    !(k.rubrikId === undefined || (typeof k.rubrikId === 'string' && k.rubrikId.length >= 1 && k.rubrikId.length <= 64)) ||
    !(k.position === undefined || istZahl(k.position)) ||
    !(k.zuletzt === undefined || istZahl(k.zuletzt)) ||
    !(k.aufrufe === undefined || istZahl(k.aufrufe)) ||
    !(k.foto1 === undefined || istFoto(k.foto1)) ||
    !(k.foto2 === undefined || istFoto(k.foto2)) ||
    !(k.art === undefined || istKartenArt(k.art)) ||
    !(k.kategorien === undefined || (Array.isArray(k.kategorien) && k.kategorien.length <= 20 && k.kategorien.every((x) => typeof x === 'string'))) ||
    !(k.gesperrt === undefined || istBlock(k.gesperrt)) ||
    !(k.gesperrtFotos === undefined || istBlock(k.gesperrtFotos, MAX_FOTO_BLOCK)) ||
    !(k.vorschau === undefined || (typeof k.vorschau === 'string' && k.vorschau.length <= 4000 && k.vorschau.startsWith('data:image/jpeg;base64,'))) ||
    // Eine gesperrte Karte trägt Nummer und Notiz nur im Block, nie im Klartext
    (k.gesperrt !== undefined && (k.nummer !== '' || k.notiz !== '')) ||
    !istZahl(k.erstellt) ||
    !istZahl(k.geaendert) ||
    !(k.geloescht === null || istZahl(k.geloescht))
  ) {
    throw new BackupFehler('Die Datei enthält eine ungültige Karte.');
  }
  const karte: Karte = {
    id: k.id,
    name: k.name,
    nummer: k.nummer,
    typ: k.typ as Karte['typ'],
    farbe: k.farbe,
    notiz: k.notiz,
    // Backups aus Version 0.2 kennen keine Rubriken: Die Karte kommt in die Standardrubrik.
    rubrikId: typeof k.rubrikId === 'string' ? k.rubrikId : STANDARD_RUBRIK_ID,
    // Backups aus Versionen vor 0.4.0.0 kennen weder Platz noch Öffnungszeitpunkt.
    position: istZahl(k.position) ? k.position : 0,
    zuletzt: istZahl(k.zuletzt) ? k.zuletzt : 0,
    erstellt: k.erstellt,
    geaendert: k.geaendert,
    geloescht: k.geloescht,
  };
  if (istZahl(k.aufrufe) && k.aufrufe > 0) karte.aufrufe = k.aufrufe;
  if (typeof k.foto1 === 'string') karte.foto1 = k.foto1;
  if (typeof k.foto2 === 'string') karte.foto2 = k.foto2;
  if (istKartenArt(k.art)) karte.art = k.art;
  const kat = bereinigeKategorien(k.kategorien);
  if (kat.length > 0) karte.kategorien = kat;
  if (typeof k.gesperrt === 'string') karte.gesperrt = k.gesperrt;
  if (typeof k.gesperrtFotos === 'string') karte.gesperrtFotos = k.gesperrtFotos;
  if (k.gesperrt !== undefined && typeof k.vorschau === 'string') karte.vorschau = k.vorschau;
  return karte;
}

const MAX_FOTO = 900_000;
function istFoto(x: unknown): boolean {
  return typeof x === 'string' && x.length <= MAX_FOTO && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x);
}

/** Beim Einlesen: Hat die fremde Karte kein Foto (Sicherung vom Hub), bleibt das eigene Foto erhalten. */
export function fotosBehalten(schreiben: readonly Karte[], lokal: readonly Karte[]): Karte[] {
  const hier = new Map(lokal.map((k) => [k.id, k] as const));
  return schreiben.map((k) => {
    const l = hier.get(k.id);
    if (!l) return k;
    const neu = { ...k };
    if (!neu.foto1 && l.foto1) neu.foto1 = l.foto1;
    if (!neu.foto2 && l.foto2) neu.foto2 = l.foto2;
    if (neu.gesperrt && !neu.gesperrtFotos && l.gesperrtFotos && l.gesperrt) neu.gesperrtFotos = l.gesperrtFotos;
    return neu;
  });
}

/** Prüft eine Rubrik aus einer Datei streng, bevor sie in die Datenbank kommt. */
export function pruefeRubrik(x: unknown): Rubrik {
  const r = x as Record<string, unknown> | null;
  if (
    !r ||
    typeof r !== 'object' ||
    typeof r.id !== 'string' ||
    r.id.length < 8 ||
    r.id.length > 64 ||
    typeof r.name !== 'string' ||
    r.name.length > 200 ||
    typeof r.farbe !== 'string' ||
    !/^#[0-9a-fA-F]{6}$/.test(r.farbe) ||
    !istZahl(r.position) ||
    !istZahl(r.erstellt) ||
    !istZahl(r.geaendert) ||
    !(r.geloescht === null || istZahl(r.geloescht))
  ) {
    throw new BackupFehler('Die Datei enthält eine ungültige Rubrik.');
  }
  const rubrik: Rubrik = { id: r.id, name: r.name, farbe: r.farbe, position: r.position, erstellt: r.erstellt, geaendert: r.geaendert, geloescht: r.geloescht };
  if (r.versteckt === true) rubrik.versteckt = true;
  if (typeof r.symbol === 'string' && istKachelSymbol(r.symbol)) rubrik.symbol = r.symbol;
  return rubrik;
}

export async function entschluessle(text: string, passwort: string): Promise<Inhalt> {
  let d: Partial<Datei>;
  try {
    d = JSON.parse(text) as Partial<Datei>;
  } catch {
    throw new BackupFehler('Das ist keine Sicherungsdatei von Karten Butler.');
  }
  if (!d || d.kb !== KENNUNG) throw new BackupFehler('Das ist keine Sicherungsdatei von Karten Butler.');
  if (d.v !== 1) throw new BackupFehler('Diese Sicherungsdatei stammt von einer neueren Version. Bitte die App aktualisieren.');
  if (d.kdf !== 'PBKDF2-SHA256' || !Number.isInteger(d.iter) || (d.iter as number) < 1000 || (d.iter as number) > MAX_ITER) {
    throw new BackupFehler('Die Datei ist beschädigt.');
  }
  if (typeof d.salt !== 'string' || typeof d.iv !== 'string' || typeof d.daten !== 'string') throw new BackupFehler('Die Datei ist beschädigt.');
  const kopf: Kopf = { kb: d.kb, v: d.v, kdf: d.kdf, iter: d.iter as number, salt: d.salt, iv: d.iv };
  const salt = vonB64(kopf.salt);
  const iv = vonB64(kopf.iv);
  if (salt.length !== 16 || iv.length !== 12) throw new BackupFehler('Die Datei ist beschädigt.');
  const key = await schluessel(passwort, salt, kopf.iter);
  let klar: ArrayBuffer;
  try {
    klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad(kopf) }, key, vonB64(d.daten));
  } catch {
    throw new BackupFehler('Passwort falsch oder Datei beschädigt.');
  }
  let inhalt: { format?: unknown; exportiertAm?: unknown; karten?: unknown; rubriken?: unknown; farben?: unknown; tresor?: unknown };
  try {
    inhalt = JSON.parse(dec.decode(klar)) as typeof inhalt;
  } catch {
    throw new BackupFehler('Die Datei ist beschädigt.');
  }
  // Format 1 (Version 0.2) hat keine Rubriken, Format 2 (ab 0.3.0.0) hat sie, Format 3 (ab 0.7.0.0) auch «Meine Farben», Format 4 (ab 0.10.0.0) Fotos der Karten.
  if (inhalt.format !== 1 && inhalt.format !== 2 && inhalt.format !== 3 && inhalt.format !== 4 && inhalt.format !== 5 && inhalt.format !== 6 && inhalt.format !== 7 && inhalt.format !== 8 && inhalt.format !== 9) throw new BackupFehler('Diese Sicherungsdatei stammt von einer neueren Version. Bitte die App aktualisieren.');
  if (!istZahl(inhalt.exportiertAm) || !Array.isArray(inhalt.karten)) throw new BackupFehler('Die Datei ist beschädigt.');
  if (inhalt.format !== 1 && !Array.isArray(inhalt.rubriken)) throw new BackupFehler('Die Datei ist beschädigt.');
  if (inhalt.format !== undefined && (inhalt.format === 3 || inhalt.format === 4 || inhalt.format === 5 || inhalt.format === 6 || inhalt.format === 7 || inhalt.format === 8 || inhalt.format === 9) && !Array.isArray(inhalt.farben)) throw new BackupFehler('Die Datei ist beschädigt.');
  let tresor: TresorDaten | null;
  try {
    tresor = inhalt.format === 5 || inhalt.format === 6 || inhalt.format === 7 || inhalt.format === 8 || inhalt.format === 9 ? pruefeTresorDaten(inhalt.tresor) : null;
  } catch {
    throw new BackupFehler('Die Datei ist beschädigt.');
  }
  return {
    tresor,
    exportiertAm: inhalt.exportiertAm,
    karten: inhalt.karten.map(pruefeKarte),
    rubriken: Array.isArray(inhalt.rubriken) ? inhalt.rubriken.map(pruefeRubrik) : [],
    farben: Array.isArray(inhalt.farben) ? inhalt.farben.filter((f): f is string => typeof f === 'string' && /^#[0-9a-f]{6}$/i.test(f)) : [],
  };
}

export interface Plan {
  /** Karten, die es hier noch nicht gibt */
  neu: Karte[];
  /** Karten, die in der Datei neuer sind (auch wiederhergestellte) */
  aktualisiert: Karte[];
  /** Karten, die in der Datei als gelöscht und neuer markiert sind */
  geloescht: Karte[];
  /** Anzahl Karten, bei denen sich nichts ändert */
  unveraendert: number;
  /** Alles, was in die Datenbank geschrieben werden muss (auch stille Lösch-Markierungen) */
  schreiben: Karte[];
}

/** Gleicht pro Karte ab: Die neuere Änderung (Zeitpunkt `geaendert`) gewinnt, bei Gleichstand bleibt der lokale Stand. */
export function plane(lokal: readonly Karte[], fremd: readonly Karte[]): Plan {
  const hier = new Map(lokal.map((k) => [k.id, k] as const));
  const plan: Plan = { neu: [], aktualisiert: [], geloescht: [], unveraendert: 0, schreiben: [] };
  for (const f of fremd) {
    const l = hier.get(f.id);
    if (!l) {
      plan.schreiben.push(f);
      if (f.geloescht === null) plan.neu.push(f);
      else plan.unveraendert++;
    } else if (f.geaendert > l.geaendert) {
      plan.schreiben.push(f);
      if (f.geloescht !== null) {
        if (l.geloescht === null) plan.geloescht.push(f);
        else plan.unveraendert++;
      } else {
        plan.aktualisiert.push(f);
      }
    } else {
      plan.unveraendert++;
    }
  }
  return plan;
}

export interface RubrikPlan {
  /** Alles, was geschrieben werden muss (neuere oder fehlende Rubriken) */
  schreiben: Rubrik[];
  /** Davon bisher unbekannt */
  neu: Rubrik[];
  /** Davon geändert, umbenannt, umgefärbt, verschoben oder gelöscht */
  geaendert: Rubrik[];
}

/** Gleicht Rubriken ab wie die Karten: Die neuere Änderung gewinnt, bei Gleichstand bleibt der lokale Stand. */
export function planeRubriken(lokal: readonly Rubrik[], fremd: readonly Rubrik[]): RubrikPlan {
  const hier = new Map(lokal.map((r) => [r.id, r] as const));
  const plan: RubrikPlan = { schreiben: [], neu: [], geaendert: [] };
  for (const f of fremd) {
    const l = hier.get(f.id);
    if (!l) {
      plan.schreiben.push(f);
      if (f.geloescht === null) plan.neu.push(f);
    } else if (f.geaendert > l.geaendert) {
      plan.schreiben.push(f);
      plan.geaendert.push(f);
    }
  }
  return plan;
}

/**
 * Dateiname der Sicherung: Datum und Uhrzeit (Ortszeit) und ein freier Text, z. B. 2026-12-05-12-33-vor-Ferien.kbk.
 * Im Text werden Zeichen, die Windows oder Android in Dateinamen nicht mögen, zu einem Bindestrich. Ohne Text fehlt der Teil.
 */
export function backupDateiname(d = new Date(), text = ''): string {
  const z = (n: number) => String(n).padStart(2, '0');
  const zeit = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}-${z(d.getMinutes())}`;
  const sauber = text
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 60);
  return `${zeit}${sauber ? '-' + sauber : ''}.kbk`;
}

export interface Warnung {
  art: 'loeschen' | 'klein' | 'leer';
  text: string;
  /** Bei true muss der Benutzer das Übernehmen ausdrücklich bestätigen. */
  bestaetigen: boolean;
}

/** Prüft vor dem Übernehmen auf Auffälligkeiten (viele Löschungen, sehr kleine Datei, leeres Gerät). */
export function pruefeVorUebernahme(lokal: readonly Karte[], fremd: readonly Karte[], plan: Plan): Warnung[] {
  const hier = lokal.filter((k) => k.geloescht === null).length;
  const dort = fremd.filter((k) => k.geloescht === null).length;
  const w: Warnung[] = [];
  if (hier === 0 && dort > 0) {
    w.push({ art: 'leer', text: `Dieses Gerät hat noch keine Karten. Alle ${dort} Karten aus der Datei werden übernommen.`, bestaetigen: false });
  }
  const weg = plan.geloescht.length;
  if (weg >= 3 && weg >= hier * 0.3) {
    w.push({ art: 'loeschen', text: `Achtung: Der Abgleich löscht ${weg} von ${hier} Karten auf diesem Gerät, weil sie in der Datei als gelöscht markiert und neuer sind.`, bestaetigen: true });
  }
  if (hier >= 5 && dort < hier * 0.5) {
    w.push({
      art: 'klein',
      text: `Die Datei enthält nur ${dort} Karten, dieses Gerät ${hier}. Das ist in Ordnung, wenn die Datei älter ist: Was nicht in der Datei steht, bleibt hier erhalten. Prüfe, ob es die richtige Datei ist.`,
      bestaetigen: false,
    });
  }
  return w;
}
