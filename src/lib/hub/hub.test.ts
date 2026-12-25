import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_SCHEMA, entschluessle, verschluessle } from '../backup';
import type { Karte } from '../db';
import { sha256Hex } from './hubClient';
import { HUB_APP_NAME, KEY_HUB, ladeHubEinstellung, loescheHubEinstellung, normalisiereHubUrl, speichereHubEinstellung } from './hubEinstellung';
import { pruefeVerbindung, sendeAnHub, zaehleKarten } from './hubSicherung';

// Alles erfundene Testdaten und eine Nachbildung des Hubs (Standard v1, docs/STANDARD.md). Das echte Hub wird hier nicht angefasst.
const ITER = 1000;
const PW = 'test-passwort-123';
const SCHLUESSEL = 'erfundener-testschluessel';
const URL_OK = 'https://script.google.com/macros/s/AKfycbTESTTESTTEST/exec';

const karte = (n: number, geloescht: number | null = null): Karte => ({
  id: 'karte-' + String(n).padStart(4, '0'),
  name: 'Testladen ' + n,
  nummer: '4006381333931',
  typ: 'ean13',
  farbe: '#D32F36',
  notiz: '',
  rubrikId: 'rubrik-einkaufen',
  position: 0,
  zuletzt: 0,
  erstellt: 1000,
  geaendert: 2000,
  geloescht,
});
const viele = (n: number) => Array.from({ length: n }, (_, i) => karte(i + 1));

interface Anfrage {
  action: string;
  [k: string]: unknown;
}

function falschesHub(opt: { schluessel?: string } = {}) {
  const anfragen: Anfrage[] = [];
  const stand: { payload: string; itemCount: number }[] = [];
  const f = vi.fn(async (_url: string, init: { body: string }) => {
    const req = JSON.parse(init.body) as Anfrage;
    anfragen.push(req);
    const antwort = (o: object) => ({ text: async () => JSON.stringify(o) });
    if (req.token !== (opt.schluessel ?? SCHLUESSEL)) return antwort({ ok: false, error: 'auth' });
    if (req.action === 'ping') return antwort({ ok: true, version: '0.3.1.0', time: 1 });
    if (req.action === 'push') {
      const payload = String(req.payload);
      if ((await sha256Hex(payload)) !== req.sha256) return antwort({ ok: false, error: 'checksum' });
      const letzter = stand[stand.length - 1];
      const n = Number(req.itemCount);
      if (letzter && payload === letzter.payload) return antwort({ ok: true, status: 'unchanged' });
      if (!req.force && letzter && n < letzter.itemCount / 2) return antwort({ ok: true, status: 'quarantined', reason: 'Zahl der Karten um mehr als die Hälfte gefallen.' });
      stand.push({ payload, itemCount: n });
      return antwort({ ok: true, status: 'saved' });
    }
    return antwort({ ok: false, error: 'unknown_action' });
  });
  vi.stubGlobal('fetch', f);
  return { anfragen, stand };
}

const hub = { url: URL_OK, token: SCHLUESSEL };

afterEach(() => vi.unstubAllGlobals());

describe('Senden ans Hub', () => {
  it('schickt genau den verschlüsselten Text, mit Kartenzahl ohne gelöschte, Schema und App-Name', async () => {
    const h = falschesHub();
    const karten = [...viele(4), karte(99, 3000)];
    const text = await verschluessle(karten, PW, ITER);
    const r = await sendeAnHub(text, zaehleKarten(karten), hub, '0.6.0.0');
    expect(r).toEqual({ art: 'gesichert', unveraendert: false });
    expect(h.anfragen).toHaveLength(1);
    const a = h.anfragen[0]!;
    expect(a.action).toBe('push');
    expect(a.payload).toBe(text);
    expect(a.itemCount).toBe(4);
    expect(a.schema).toBe(BACKUP_SCHEMA);
    expect(a.appVersion).toBe('0.6.0.0');
    expect(a.app).toBe(HUB_APP_NAME);
    expect(a.force).toBe(false);
    // Keine Automatik: kein Lebenszeichen, kein «ungesichert seit»
    expect(a.dirtySince).toBeNull();
    expect(h.anfragen.some((x) => x.action === 'heartbeat')).toBe(false);
  });

  it('sendet kein Passwort und der abgelegte Text lässt sich mit dem Passwort wie eine Datei einlesen', async () => {
    const h = falschesHub();
    const text = await verschluessle(viele(3), PW, ITER);
    await sendeAnHub(text, 3, hub, '0.6.0.0');
    const alles = JSON.stringify(h.anfragen);
    expect(alles).not.toContain(PW);
    const inhalt = await entschluessle(h.stand[0]!.payload, PW);
    expect(inhalt.karten).toHaveLength(3);
  });

  it('erkennt einen gleichen Stand als unverändert', async () => {
    falschesHub();
    const text = await verschluessle(viele(3), PW, ITER);
    await sendeAnHub(text, 3, hub, '0.6.0.0');
    expect(await sendeAnHub(text, 3, hub, '0.6.0.0')).toEqual({ art: 'gesichert', unveraendert: true });
  });

  it('meldet «verdächtig», wenn die Kartenzahl einbricht, und übernimmt mit force', async () => {
    const h = falschesHub();
    await sendeAnHub(await verschluessle(viele(10), PW, ITER), 10, hub, '0.6.0.0');
    const klein = await verschluessle(viele(3), PW, ITER);
    const r = await sendeAnHub(klein, 3, hub, '0.6.0.0');
    expect(r.art).toBe('verdaechtig');
    expect(h.stand).toHaveLength(1);
    const r2 = await sendeAnHub(klein, 3, hub, '0.6.0.0', { force: true });
    expect(r2).toEqual({ art: 'gesichert', unveraendert: false });
    expect(h.stand).toHaveLength(2);
  });

  it('meldet einen falschen Schlüssel mit Grund', async () => {
    falschesHub({ schluessel: 'ein-anderer' });
    const r = await sendeAnHub(await verschluessle(viele(2), PW, ITER), 2, hub, '0.6.0.0');
    expect(r).toMatchObject({ art: 'fehler', code: 'auth' });
    if (r.art === 'fehler') expect(r.text).toContain('Schlüssel');
  });

  it('meldet fehlende Verbindung, Zeitüberschreitung und unlesbare Antwort', async () => {
    const text = await verschluessle(viele(2), PW, ITER);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    expect(await sendeAnHub(text, 2, hub, '0.6.0.0')).toMatchObject({ art: 'fehler', code: 'network' });
    vi.stubGlobal('fetch', vi.fn(async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); }));
    const z = await sendeAnHub(text, 2, hub, '0.6.0.0');
    expect(z).toMatchObject({ art: 'fehler', code: 'network' });
    if (z.art === 'fehler') expect(z.text).toContain('rechtzeitig');
    vi.stubGlobal('fetch', vi.fn(async () => ({ text: async () => '<html>Anmelden</html>' })));
    expect(await sendeAnHub(text, 2, hub, '0.6.0.0')).toMatchObject({ art: 'fehler', code: 'antwort' });
  });

  it('prüft die Verbindung mit ping und sendet dabei keine Daten', async () => {
    const h = falschesHub();
    expect(await pruefeVerbindung(hub)).toEqual({ ok: true, version: '0.3.1.0' });
    expect(h.anfragen.map((a) => a.action)).toEqual(['ping']);
    expect(h.anfragen[0]).not.toHaveProperty('payload');
    falschesHub({ schluessel: 'x' });
    expect(await pruefeVerbindung(hub)).toMatchObject({ ok: false });
  });
});

describe('Hub-Einstellung (nur Gerätespeicher)', () => {
  const speicher = new Map<string, string>();
  beforeEach(() => {
    speicher.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => speicher.get(k) ?? null,
      setItem: (k: string, v: string) => void speicher.set(k, v),
      removeItem: (k: string) => void speicher.delete(k),
    });
  });

  it('prüft die Adresse', () => {
    expect(normalisiereHubUrl(' ' + URL_OK + ' ')).toBe(URL_OK);
    expect(normalisiereHubUrl('https://example.com/exec')).toBeNull();
    expect(normalisiereHubUrl('http://script.google.com/macros/s/ABC/exec')).toBeNull();
    expect(normalisiereHubUrl('https://script.google.com/macros/s/ABC/dev')).toBeNull();
  });

  it('speichert, lädt und entfernt, nur im localStorage unter dem eigenen Schlüssel', () => {
    expect(ladeHubEinstellung()).toBeNull();
    speichereHubEinstellung(hub);
    expect([...speicher.keys()]).toEqual([KEY_HUB]);
    expect(ladeHubEinstellung()).toEqual(hub);
    loescheHubEinstellung();
    expect(ladeHubEinstellung()).toBeNull();
  });

  it('kommt mit kaputtem Inhalt zurecht', () => {
    speicher.set(KEY_HUB, '{kaputt');
    expect(ladeHubEinstellung()).toBeNull();
  });

  it('die normale App und die Testversion haben getrennte Namen', () => {
    // In den Tests ist VITE_TEST nicht gesetzt: normale App.
    expect(HUB_APP_NAME).toBe('Karten Butler');
    expect(KEY_HUB).toBe('kb-hub');
  });
});

describe('Schema', () => {
  it('steht auf 6 (Kartenarten); ältere Formate liest backup.test.ts weiter', () => {
    expect(BACKUP_SCHEMA).toBe(6);
  });
});
