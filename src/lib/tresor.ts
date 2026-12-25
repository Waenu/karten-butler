import type { Entwurf, Karte } from './db';
import type { CodeTyp } from './codes';
import { bereinigeBankdaten, type Bankdaten } from './arten';
import { erzeugeVorschau } from './foto';

/**
 * Tresor (0.16.0.0): gesperrte Karten sind verschlüsselt. Nummer, Codetyp und Notiz liegen in einem Block (`gesperrt`), die Fotos in
 * einem zweiten (`gesperrtFotos`, damit sie nie ins Drive-Hub müssen). Name, Farbe und Rubrik bleiben lesbar.
 * Ein gemeinsames Passwort für alle gesperrten Karten: AES-256-GCM, Schlüssel per PBKDF2-SHA256 (600 000 Runden, wie die Sicherung).
 * Das Passwort wird nirgends gespeichert. Salt und ein verschlüsselter Prüftext (`TresorDaten`) liegen in der Datenbank und in der Sicherung.
 */
export interface TresorDaten {
  /** Kennung = Salt (Base64). Jeder Block ist an diese Kennung gebunden. */
  id: string;
  iter: number;
  /** Verschlüsselter Prüftext: so erkennt die App ein falsches Passwort */
  pruef: string;
  /** Freiwilliger Hinweis (lesbar!). Nie das Passwort selbst. */
  hinweis: string;
  erstellt: number;
}

export const MIN_TRESOR_PASSWORT = 10;
export const TRESOR_ITER = 600_000;
const PRUEFTEXT = 'karten-butler-tresor-v1';
const enc = new TextEncoder();
const dec = new TextDecoder();

const zuB64 = (b: Uint8Array): string => {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
};
const vonB64 = (s: string): Uint8Array<ArrayBuffer> => {
  const roh = atob(s);
  const out = new Uint8Array(roh.length);
  for (let i = 0; i < roh.length; i++) out[i] = roh.charCodeAt(i);
  return out;
};

const BLOCK = /^v1\.[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]+$/;
export const MAX_BLOCK = 20_000;
export const MAX_FOTO_BLOCK = 3_000_000;
export const istBlock = (x: unknown, max = MAX_BLOCK): x is string => typeof x === 'string' && x.length <= max && BLOCK.test(x);

export const istGesperrt = (k: Pick<Karte, 'gesperrt'>): boolean => typeof k.gesperrt === 'string' && k.gesperrt !== '';

export function pruefeTresorPasswort(pw: string): string | null {
  return pw.length >= MIN_TRESOR_PASSWORT ? null : `Das Passwort braucht mindestens ${MIN_TRESOR_PASSWORT} Zeichen.`;
}

async function leite(pw: string, salt: Uint8Array<ArrayBuffer>, iter: number): Promise<CryptoKey> {
  const roh = await crypto.subtle.importKey('raw', enc.encode(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, roh, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function verschluesselText(key: CryptoKey, id: string, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode('tresor|' + id) }, key, enc.encode(text)));
  return `v1.${zuB64(iv)}.${zuB64(ct)}`;
}

export async function entschluesselText(key: CryptoKey, id: string, block: string): Promise<string> {
  const t = block.split('.');
  if (t.length !== 3 || t[0] !== 'v1') throw new Error('Block ungültig');
  const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: vonB64(t[1]!), additionalData: enc.encode('tresor|' + id) }, key, vonB64(t[2]!));
  return dec.decode(klar);
}

/** Neuer Tresor mit neuem Salt. */
export async function erzeugeTresor(pw: string, hinweis = '', iter = TRESOR_ITER, jetzt = Date.now()): Promise<{ daten: TresorDaten; key: CryptoKey }> {
  const fehler = pruefeTresorPasswort(pw);
  if (fehler) throw new Error(fehler);
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const id = zuB64(saltBytes);
  const key = await leite(pw, saltBytes, iter);
  const pruef = await verschluesselText(key, id, PRUEFTEXT);
  return { daten: { id, iter, pruef, hinweis: bereinigeTresorHinweis(hinweis, pw), erstellt: jetzt }, key };
}

/** Öffnet den Tresor. Falsches Passwort: `null`. */
export async function oeffneTresor(daten: TresorDaten, pw: string): Promise<CryptoKey | null> {
  try {
    const key = await leite(pw, vonB64(daten.id), daten.iter);
    return (await entschluesselText(key, daten.id, daten.pruef)) === PRUEFTEXT ? key : null;
  } catch {
    return null;
  }
}

const MAX_HINWEIS = 120;
/** Bereinigt den Hinweis und verweigert (leer), wenn er das Passwort enthält. */
export function bereinigeTresorHinweis(t: unknown, pw = ''): string {
  if (typeof t !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  const h = t.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_HINWEIS);
  if (pw.length >= 4 && h.toLocaleLowerCase('de-CH').includes(pw.toLocaleLowerCase('de-CH'))) throw new Error('Der Hinweis enthält das Passwort. Bitte einen anderen Hinweis wählen.');
  return h;
}

/** Prüft Tresordaten aus einer Sicherungsdatei. */
export function pruefeTresorDaten(x: unknown): TresorDaten | null {
  if (x === null || x === undefined) return null;
  const t = x as Record<string, unknown>;
  if (
    typeof x !== 'object' ||
    typeof t.id !== 'string' ||
    !/^[A-Za-z0-9+/=]{24}$/.test(t.id) ||
    typeof t.iter !== 'number' ||
    !Number.isInteger(t.iter) ||
    t.iter < 1000 ||
    t.iter > 5_000_000 ||
    !istBlock(t.pruef) ||
    typeof t.erstellt !== 'number' ||
    !Number.isFinite(t.erstellt)
  ) {
    throw new Error('Die Tresordaten in der Datei sind ungültig.');
  }
  return { id: t.id, iter: t.iter, pruef: t.pruef as string, hinweis: bereinigeTresorHinweis(t.hinweis), erstellt: t.erstellt };
}

interface Geheim {
  nummer: string;
  typ: CodeTyp;
  notiz: string;
  bank?: Bankdaten;
}
interface GeheimFotos {
  foto1?: string;
  foto2?: string;
}

/** Aus einem Entwurf einen gesperrten Entwurf machen: Nummer, Typ, Notiz und Fotos verschwinden aus den Klartextfeldern. */
export async function sperreEntwurf(e: Entwurf, key: CryptoKey, id: string, vorschauStufe = 0): Promise<Entwurf> {
  const geheim: Geheim = { nummer: e.nummer, typ: e.typ, notiz: e.notiz };
  if (e.art === 'bank' && e.bank) geheim.bank = bereinigeBankdaten(e.bank);
  const gesperrt = await verschluesselText(key, id, JSON.stringify(geheim));
  const f: GeheimFotos = {};
  if (e.foto1) f.foto1 = e.foto1;
  if (e.foto2) f.foto2 = e.foto2;
  const gesperrtFotos = f.foto1 || f.foto2 ? await verschluesselText(key, id, JSON.stringify(f)) : undefined;
  const vorschau = e.foto1 ? await erzeugeVorschau(e.foto1, vorschauStufe) : undefined;
  return { name: e.name, farbe: e.farbe, rubrikId: e.rubrikId, nummer: '', typ: 'code128', notiz: '', ...(e.art ? { art: e.art } : {}), ...(e.kategorien && e.kategorien.length > 0 ? { kategorien: e.kategorien } : {}), gesperrt, ...(gesperrtFotos ? { gesperrtFotos } : {}), ...(vorschau ? { vorschau } : {}) };
}

/** Entschlüsselte Fassung einer gesperrten Karte (nur im Arbeitsspeicher, nie speichern). Wirft bei falschem Schlüssel. */
export async function entsperreKarte(k: Karte, key: CryptoKey, id: string): Promise<Karte> {
  if (!k.gesperrt) return k;
  const g = JSON.parse(await entschluesselText(key, id, k.gesperrt)) as Partial<Geheim>;
  if (typeof g.nummer !== 'string' || typeof g.notiz !== 'string' || typeof g.typ !== 'string') throw new Error('Block ungültig');
  const klar: Karte = { ...k, nummer: g.nummer, typ: g.typ as CodeTyp, notiz: g.notiz };
  if (g.bank) klar.bank = bereinigeBankdaten(g.bank);
  if (k.gesperrtFotos) {
    const f = JSON.parse(await entschluesselText(key, id, k.gesperrtFotos)) as GeheimFotos;
    if (typeof f.foto1 === 'string') klar.foto1 = f.foto1;
    if (typeof f.foto2 === 'string') klar.foto2 = f.foto2;
  }
  return klar;
}

/**
 * Vorschaubilder aller gesperrten Karten mit der gewählten Schärfe neu erzeugen (0.31.0.0). Öffnet jede Karte mit dem Schlüssel im
 * Arbeitsspeicher, rechnet das Vorderseitenfoto herunter und gibt die geänderten Karten zurück (nichts wird im Klartext gespeichert).
 * Karten ohne Foto oder ohne Browser-Unterstützung bleiben unverändert. `fehler` zählt Karten, die sich nicht öffnen liessen.
 */
export async function erneuereVorschauBilder(karten: readonly Karte[], key: CryptoKey, id: string, stufe: number, jetzt = Date.now()): Promise<{ karten: Karte[]; fehler: number }> {
  const aus: Karte[] = [];
  let fehler = 0;
  for (const k of karten) {
    if (!k.gesperrt || !k.gesperrtFotos) continue;
    try {
      const klar = await entsperreKarte(k, key, id);
      if (!klar.foto1) continue;
      const v = await erzeugeVorschau(klar.foto1, stufe);
      if (v && v !== k.vorschau) aus.push({ ...k, vorschau: v, geaendert: jetzt });
    } catch {
      fehler++;
    }
  }
  return { karten: aus, fehler };
}

/**
 * Neues Passwort: alle gesperrten Karten mit dem alten Schlüssel öffnen und mit einem neuen Tresor wieder sperren.
 * Karten, die sich nicht öffnen lassen, bleiben unverändert und werden gemeldet (dann bricht die Änderung ab).
 */
export async function aenderePasswort(
  karten: readonly Karte[],
  alt: { key: CryptoKey; id: string },
  neuesPw: string,
  hinweis: string,
  jetzt = Date.now(),
  iter = TRESOR_ITER,
): Promise<{ daten: TresorDaten; key: CryptoKey; karten: Karte[] }> {
  const neu = await erzeugeTresor(neuesPw, hinweis, iter, jetzt);
  const ergebnis: Karte[] = [];
  for (const k of karten) {
    if (!k.gesperrt) continue;
    const klar = await entsperreKarte(k, alt.key, alt.id);
    const e = await sperreEntwurf({ name: k.name, nummer: klar.nummer, typ: klar.typ, farbe: k.farbe, notiz: klar.notiz, rubrikId: k.rubrikId, foto1: klar.foto1, foto2: klar.foto2, art: k.art, bank: klar.bank }, neu.key, neu.daten.id);
    const aus: Karte = { ...k, gesperrt: e.gesperrt, geaendert: jetzt };
    if (e.gesperrtFotos) aus.gesperrtFotos = e.gesperrtFotos;
    else delete aus.gesperrtFotos;
    ergebnis.push(aus);
  }
  return { daten: neu.daten, key: neu.key, karten: ergebnis };
}

export interface TresorEntscheid {
  art: 'behalten' | 'uebernehmen' | 'fehler';
  meldung?: string;
}

/**
 * Beim Einlesen einer Sicherung: Welcher Tresor gilt? Gleicher oder keiner in der Datei: der eigene bleibt. Hat dieses Gerät keinen: der der Datei.
 * Zwei verschiedene Tresore: Nur wenn eine Seite keine gesperrten Karten hat, lässt sich der Tresor der anderen übernehmen.
 */
export function entscheideTresor(lokal: TresorDaten | null, fremd: TresorDaten | null, lokaleGesperrte: number, fremdeGesperrte: number): TresorEntscheid {
  if (fremdeGesperrte > 0 && !fremd) return { art: 'fehler', meldung: 'Die Datei enthält gesperrte Karten, aber keinen Tresor. Sie ist unvollständig.' };
  if (!fremd) return { art: 'behalten' };
  if (!lokal) return { art: 'uebernehmen' };
  if (lokal.id === fremd.id) return { art: 'behalten' };
  if (fremdeGesperrte === 0) return { art: 'behalten' };
  if (lokaleGesperrte === 0) return { art: 'uebernehmen' };
  return { art: 'fehler', meldung: 'Dieses Gerät und die Datei haben verschiedene Tresor-Passwörter mit gesperrten Karten. Das lässt sich nicht mischen. Entsperre die gesperrten Karten auf einem der beiden Geräte (Karte bearbeiten, Sperre aus), mache eine neue Sicherung und lies sie dann ein.' };
}

/** Rohbytes des Tresor-Schlüssels (nur für das Komfort-Entsperren, siehe komfort.ts) */
export async function exportiereSchluessel(key: CryptoKey): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.exportKey('raw', key));
}
export async function importiereSchluessel(roh: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', roh, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}
/** Prüft, ob ein Schlüssel zu diesem Tresor gehört (entschlüsselt den Prüftext) */
export async function schluesselPasst(daten: TresorDaten, key: CryptoKey): Promise<boolean> {
  try {
    return (await entschluesselText(key, daten.id, daten.pruef)) === PRUEFTEXT;
  } catch {
    return false;
  }
}
