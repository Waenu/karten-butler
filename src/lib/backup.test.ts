import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  BackupFehler,
  MIN_PASSWORT,
  STANDARD_ITER,
  backupDateiname,
  entschluessle,
  plane,
  pruefeVorUebernahme,
  planeRubriken,
  pruefeKarte,
  pruefePasswort,
  pruefeRubrik,
  verschluesseleInhalt,
  verschluessle,
  fotosBehalten,
  schemaFuer,
} from './backup';
import { KartenDb, alleKartenRoh, kartenSchreiben, metaLesen, metaSchreiben, ungesichert, type Karte, type Rubrik } from './db';

// Alles erfundene Testdaten. Wenige Runden, damit die Tests schnell bleiben (ein Test prüft den echten Standardwert).
const ITER = 1000;
const PW = 'test-passwort-123';

const karte = (id: string, geaendert: number, extra: Partial<Karte> = {}): Karte => ({
  id,
  name: 'Testladen ' + id,
  nummer: '4006381333931',
  typ: 'ean13',
  farbe: '#D32F36',
  notiz: '',
  rubrikId: 'rubrik-einkaufen',
  position: 0,
  zuletzt: 0,
  erstellt: 1000,
  geaendert,
  geloescht: null,
  ...extra,
});

describe('Passwort', () => {
  it('verlangt eine Mindestlänge', () => {
    expect(pruefePasswort('kurz')).toMatch(String(MIN_PASSWORT));
    expect(pruefePasswort('x'.repeat(MIN_PASSWORT))).toBeNull();
  });
  it('verschlüsseln lehnt zu kurzes Passwort ab', async () => {
    await expect(verschluessle([karte('aaaaaaaa', 1)], 'kurz', ITER)).rejects.toThrow(BackupFehler);
  });
});

describe('Verschlüsselung', () => {
  it('Karte ohne Nummer übersteht Hin und zurück', async () => {
    const k = [karte('cccccccc', 3, { nummer: '', typ: 'code128' })];
    const zurueck = await entschluessle(await verschluessle(k, PW, ITER), PW);
    expect(zurueck.karten).toEqual(k);
  });
  it('Hin und zurück liefert dieselben Karten', async () => {
    const k = [karte('aaaaaaaa', 5), karte('bbbbbbbb', 7, { geloescht: 9, geaendert: 9 })];
    const datei = await verschluessle(k, PW, ITER, 12345);
    const zurueck = await entschluessle(datei, PW);
    expect(zurueck.karten).toEqual(k);
    expect(zurueck.exportiertAm).toBe(12345);
  });

  it('die Datei enthält keine lesbaren Kartendaten', async () => {
    const datei = await verschluessle([karte('aaaaaaaa', 5, { name: 'Geheimladen', nummer: 'GEHEIM-98765' })], PW, ITER);
    expect(datei).not.toContain('Geheimladen');
    expect(datei).not.toContain('GEHEIM-98765');
  });

  it('jede Datei ist anders (zufälliges Salz und IV)', async () => {
    const a = await verschluessle([karte('aaaaaaaa', 1)], PW, ITER);
    const b = await verschluessle([karte('aaaaaaaa', 1)], PW, ITER);
    expect(a).not.toBe(b);
  });

  it('falsches Passwort wird abgelehnt', async () => {
    const datei = await verschluessle([karte('aaaaaaaa', 1)], PW, ITER);
    await expect(entschluessle(datei, 'ganz-anderes-passwort')).rejects.toThrow(/Passwort falsch/);
  });

  it('gleiches Passwort mit anderer Unicode-Schreibweise funktioniert (ä zusammengesetzt oder getrennt)', async () => {
    const datei = await verschluessle([karte('aaaaaaaa', 1)], 'Käsekuchen-2026', ITER);
    const getrennt = 'Käsekuchen-2026';
    const zurueck = await entschluessle(datei, getrennt);
    expect(zurueck.karten).toHaveLength(1);
  });

  it('veränderte Daten werden erkannt', async () => {
    const datei = JSON.parse(await verschluessle([karte('aaaaaaaa', 1)], PW, ITER)) as { daten: string };
    const roh = atob(datei.daten);
    const kaputt = roh.slice(0, 5) + String.fromCharCode(roh.charCodeAt(5) ^ 1) + roh.slice(6);
    datei.daten = btoa(kaputt);
    await expect(entschluessle(JSON.stringify(datei), PW)).rejects.toThrow(/Passwort falsch oder Datei beschädigt/);
  });

  it('veränderte Kopfdaten werden erkannt (Runden herabsetzen geht nicht)', async () => {
    const datei = JSON.parse(await verschluessle([karte('aaaaaaaa', 1)], PW, ITER)) as { iter: number };
    datei.iter = 1001;
    await expect(entschluessle(JSON.stringify(datei), PW)).rejects.toThrow(BackupFehler);
  });

  it('erkennt Dateien, die kein Backup sind', async () => {
    await expect(entschluessle('hallo', PW)).rejects.toThrow(/keine Sicherungsdatei/);
    await expect(entschluessle('{"a":1}', PW)).rejects.toThrow(/keine Sicherungsdatei/);
  });

  it('lehnt unsinnige Rundenzahlen ab', async () => {
    const datei = JSON.parse(await verschluessle([karte('aaaaaaaa', 1)], PW, ITER)) as { iter: number };
    datei.iter = 999_999_999;
    await expect(entschluessle(JSON.stringify(datei), PW)).rejects.toThrow(/beschädigt/);
  });

  it('nimmt für neue Dateien 600000 Runden', async () => {
    expect(STANDARD_ITER).toBe(600_000);
    const datei = JSON.parse(await verschluessle([karte('aaaaaaaa', 1)], PW)) as { iter: number };
    expect(datei.iter).toBe(600_000);
  });
});

describe('Prüfung der Karten aus einer Datei', () => {
  it('lehnt ungültige Karten ab', () => {
    expect(() => pruefeKarte(null)).toThrow(BackupFehler);
    expect(() => pruefeKarte({ ...karte('aaaaaaaa', 1), farbe: 'red; background:url(x)' })).toThrow(BackupFehler);
    expect(() => pruefeKarte({ ...karte('aaaaaaaa', 1), typ: 'gibtsnicht' })).toThrow(BackupFehler);
    expect(() => pruefeKarte({ ...karte('aaaaaaaa', 1), geaendert: 'gestern' })).toThrow(BackupFehler);
    expect(() => pruefeKarte({ ...karte('aaaaaaaa', 1), name: 'x'.repeat(201) })).toThrow(BackupFehler);
  });
  it('nimmt nur bekannte Felder mit', () => {
    const k = pruefeKarte({ ...karte('aaaaaaaa', 1), extra: 'weg' }) as unknown as Record<string, unknown>;
    expect(k.extra).toBeUndefined();
  });
});

describe('Abgleich', () => {
  it('neue Karten kommen dazu', () => {
    const p = plane([karte('aaaaaaaa', 5)], [karte('aaaaaaaa', 5), karte('bbbbbbbb', 6)]);
    expect(p.neu.map((k) => k.id)).toEqual(['bbbbbbbb']);
    expect(p.unveraendert).toBe(1);
    expect(p.aktualisiert).toHaveLength(0);
  });

  it('die neuere Änderung gewinnt, die ältere nicht', () => {
    const lokal = [karte('aaaaaaaa', 10, { name: 'Lokal neu' }), karte('bbbbbbbb', 5, { name: 'Lokal alt' })];
    const fremd = [karte('aaaaaaaa', 8, { name: 'Datei alt' }), karte('bbbbbbbb', 9, { name: 'Datei neu' })];
    const p = plane(lokal, fremd);
    expect(p.aktualisiert.map((k) => k.name)).toEqual(['Datei neu']);
    expect(p.unveraendert).toBe(1);
    expect(p.schreiben.map((k) => k.name)).toEqual(['Datei neu']);
  });

  it('bei Gleichstand bleibt der lokale Stand', () => {
    const p = plane([karte('aaaaaaaa', 5, { name: 'Lokal' })], [karte('aaaaaaaa', 5, { name: 'Datei' })]);
    expect(p.schreiben).toHaveLength(0);
    expect(p.unveraendert).toBe(1);
  });

  it('Löschungen werden übernommen, wenn sie neuer sind', () => {
    const p = plane([karte('aaaaaaaa', 5)], [karte('aaaaaaaa', 9, { geloescht: 9 })]);
    expect(p.geloescht.map((k) => k.id)).toEqual(['aaaaaaaa']);
  });

  it('eine ältere Löschung überschreibt keine neuere Änderung', () => {
    const p = plane([karte('aaaaaaaa', 20, { name: 'Danach geändert' })], [karte('aaaaaaaa', 9, { geloescht: 9 })]);
    expect(p.schreiben).toHaveLength(0);
  });

  it('eine neuere Karte stellt eine gelöschte wieder her', () => {
    const p = plane([karte('aaaaaaaa', 9, { geloescht: 9 })], [karte('aaaaaaaa', 15)]);
    expect(p.aktualisiert).toHaveLength(1);
    expect(p.schreiben[0]?.geloescht).toBeNull();
  });

  it('bereits gelöschte, hier unbekannte Karten werden still als gelöscht vermerkt', () => {
    const p = plane([], [karte('aaaaaaaa', 9, { geloescht: 9 })]);
    expect(p.neu).toHaveLength(0);
    expect(p.schreiben).toHaveLength(1);
  });

  it('zweimal dasselbe Backup einlesen ändert nichts mehr', async () => {
    const d = new KartenDb('abgleich-test');
    const lokal = [karte('aaaaaaaa', 5)];
    const fremd = [karte('aaaaaaaa', 9, { name: 'Neu' }), karte('bbbbbbbb', 3)];
    await kartenSchreiben(lokal, d);
    const p1 = plane(await alleKartenRoh(d), fremd);
    await kartenSchreiben(p1.schreiben, d);
    const p2 = plane(await alleKartenRoh(d), fremd);
    expect(p2.schreiben).toHaveLength(0);
    expect(await alleKartenRoh(d)).toHaveLength(2);
  });
});

describe('Hinweis auf ungesicherte Änderungen', () => {
  it('zählt ohne Backup alle vorhandenen Karten', () => {
    expect(ungesichert([karte('aaaaaaaa', 5), karte('bbbbbbbb', 6, { geloescht: 6 })], undefined)).toBe(1);
  });
  it('zählt nach dem Backup nur neuere Änderungen, auch Löschungen', () => {
    const roh = [karte('aaaaaaaa', 5), karte('bbbbbbbb', 20), karte('cccccccc', 30, { geloescht: 30 })];
    expect(ungesichert(roh, 10)).toBe(2);
    expect(ungesichert(roh, 30)).toBe(0);
  });
  it('speichert den Zeitpunkt des letzten Backups', async () => {
    const d = new KartenDb('meta-test');
    expect(await metaLesen('letztesBackup', d)).toBeUndefined();
    await metaSchreiben('letztesBackup', 4242, d);
    expect(await metaLesen('letztesBackup', d)).toBe(4242);
  });
});

describe('Dateiname', () => {
  it('enthält das Datum', () => {
    expect(backupDateiname(new Date(2026, 11, 4, 9, 5))).toBe('2026-12-04-09-05.kbk');
    expect(backupDateiname(new Date(2026, 11, 5, 12, 33), 'vor Ferien')).toBe('2026-12-05-12-33-vor-Ferien.kbk');
    expect(backupDateiname(new Date(2026, 11, 5, 12, 33), ' Neu: Kreditkarten / Äpfel?? ')).toBe('2026-12-05-12-33-Neu-Kreditkarten-Äpfel.kbk');
    expect(backupDateiname(new Date(2026, 11, 5, 12, 33), '///')).toBe('2026-12-05-12-33.kbk');
  });
});

const rubrik = (id: string, geaendert: number, extra: Partial<Rubrik> = {}): Rubrik => ({
  id,
  name: 'Rubrik ' + id,
  farbe: '#3A9D5D',
  position: 0,
  erstellt: 1000,
  geaendert,
  geloescht: null,
  ...extra,
});

describe('Rubriken im Backup', () => {
  it('Rubriken und Karten mit Rubrik überstehen Hin und zurück', async () => {
    const k = [karte('aaaaaaaa', 5, { rubrikId: 'rubrik-kreditkarten' })];
    const r = [rubrik('rubrik-kreditkarten', 5, { name: 'Kreditkarten', position: 2 })];
    const zurueck = await entschluessle(await verschluessle(k, PW, ITER, 1, r), PW);
    expect(zurueck.karten).toEqual(k);
    expect(zurueck.rubriken).toEqual(r);
  });
  it('ein Backup aus Version 0.2 (Format 1) ist lesbar, die Karten kommen in die Standardrubrik', async () => {
    const alt: Record<string, unknown> = { ...karte('aaaaaaaa', 5) };
    delete alt.rubrikId;
    const datei = await verschluesseleInhalt({ format: 1, exportiertAm: 7, karten: [alt] }, PW, ITER);
    const zurueck = await entschluessle(datei, PW);
    expect(zurueck.rubriken).toEqual([]);
    expect(zurueck.karten[0]!.rubrikId).toBe('rubrik-einkaufen');
  });
  it('ein unbekanntes neueres Format wird nicht still geschluckt', async () => {
    const datei = await verschluesseleInhalt({ format: 10, exportiertAm: 7, karten: [], rubriken: [] }, PW, ITER);
    await expect(entschluessle(datei, PW)).rejects.toThrow(/neueren Version/);
  });
  it('lehnt ungültige Rubriken ab', () => {
    expect(() => pruefeRubrik({ ...rubrik('rubrik-aaaa', 1), farbe: 'rot' })).toThrow(BackupFehler);
    expect(() => pruefeRubrik({ ...rubrik('x', 1) })).toThrow(BackupFehler);
    expect(() => pruefeRubrik(null)).toThrow(BackupFehler);
    expect(pruefeRubrik({ ...rubrik('rubrik-aaaa', 1), extra: 'weg' })).toEqual(rubrik('rubrik-aaaa', 1));
  });
  it('Abgleich der Rubriken: neuere gewinnt, Gleichstand bleibt lokal, neue kommen dazu', () => {
    const lokal = [rubrik('aaaaaaaa', 5, { name: 'Lokal' }), rubrik('bbbbbbbb', 5, { name: 'Gleich' })];
    const fremd = [
      rubrik('aaaaaaaa', 9, { name: 'Neuer' }),
      rubrik('bbbbbbbb', 5, { name: 'Gleich aber anders' }),
      rubrik('cccccccc', 1),
      rubrik('dddddddd', 1, { geloescht: 1 }),
    ];
    const p = planeRubriken(lokal, fremd);
    expect(p.geaendert.map((r) => r.name)).toEqual(['Neuer']);
    expect(p.neu.map((r) => r.id)).toEqual(['cccccccc']);
    expect(p.schreiben.map((r) => r.id).sort()).toEqual(['aaaaaaaa', 'cccccccc', 'dddddddd']);
  });
  it('Rubrikänderungen zählen für den Backup-Hinweis', () => {
    expect(ungesichert([karte('aaaaaaaa', 5)], 10, [rubrik('bbbbbbbb', 20)])).toBe(1);
    expect(ungesichert([karte('aaaaaaaa', 5)], 10, [rubrik('bbbbbbbb', 0)])).toBe(0);
  });
});

describe('Prüfung vor dem Übernehmen', () => {
  const viele = (n: number, geaendert: number, extra: Partial<Karte> = {}) =>
    Array.from({ length: n }, (_, i) => karte(`id-${String(i).padStart(8, '0')}`, geaendert, extra));

  it('leeres Gerät: nur ein Hinweis, keine Bestätigung nötig', () => {
    const fremd = viele(4, 5);
    const w = pruefeVorUebernahme([], fremd, plane([], fremd));
    expect(w.map((x) => x.art)).toEqual(['leer']);
    expect(w[0]!.bestaetigen).toBe(false);
  });

  it('viele Löschungen: Bestätigung nötig', () => {
    const lokal = viele(10, 1);
    const fremd = viele(10, 9, { geloescht: 9 });
    const w = pruefeVorUebernahme(lokal, fremd, plane(lokal, fremd));
    expect(w.some((x) => x.art === 'loeschen' && x.bestaetigen)).toBe(true);
  });

  it('wenige Löschungen: keine Warnung', () => {
    const lokal = viele(20, 1);
    const fremd = [...viele(2, 9, { geloescht: 9 }), ...viele(20, 1).slice(2)];
    expect(pruefeVorUebernahme(lokal, fremd, plane(lokal, fremd))).toEqual([]);
  });

  it('sehr kleine Datei bei vielen lokalen Karten: Hinweis ohne Bestätigung, nichts wird gelöscht', () => {
    const lokal = viele(10, 1);
    const fremd = viele(2, 1);
    const plan = plane(lokal, fremd);
    const w = pruefeVorUebernahme(lokal, fremd, plan);
    expect(w.map((x) => x.art)).toEqual(['klein']);
    expect(w[0]!.bestaetigen).toBe(false);
    expect(plan.schreiben).toEqual([]);
  });

  it('eine leere Datei löscht auf dem Gerät nichts (Abwesenheit ist keine Löschung)', () => {
    const lokal = viele(10, 1);
    const plan = plane(lokal, []);
    expect(plan.schreiben).toEqual([]);
    expect(plan.geloescht).toEqual([]);
  });
});

describe('Backup Format 3: Meine Farben', () => {
  it('trägt die Farben mit und liest Format 2 ohne Farben', async () => {
    const datei = await verschluessle([], PW, ITER, 5, [], ['#112233', '#AABBCC']);
    expect((await entschluessle(datei, PW)).farben).toEqual(['#112233', '#AABBCC']);
    const alt = await verschluesseleInhalt({ format: 2, exportiertAm: 7, karten: [], rubriken: [] }, PW, ITER);
    expect((await entschluessle(alt, PW)).farben).toEqual([]);
    const kaputt = await verschluesseleInhalt({ format: 3, exportiertAm: 7, karten: [], rubriken: [] }, PW, ITER);
    await expect(entschluessle(kaputt, PW)).rejects.toThrow();
  });
});

describe('Fotos (Format 4)', () => {
  const FOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
  it('Fotos überstehen Verschlüsseln und Entschlüsseln', async () => {
    const k = karte('aaaaaaaa', 1, { foto1: FOTO, foto2: FOTO + 'AA' });
    const z = await entschluessle(await verschluessle([k], PW, ITER), PW);
    expect(z.karten[0]?.foto1).toBe(FOTO);
    expect(z.karten[0]?.foto2).toBe(FOTO + 'AA');
  });
  it('Karten ohne Fotos bleiben ohne Foto (ältere Dateien)', async () => {
    const z = await entschluessle(await verschluessle([karte('aaaaaaaa', 1)], PW, ITER), PW);
    expect('foto1' in (z.karten[0] ?? {})).toBe(false);
  });
  it('fremde Daten als Foto werden abgelehnt', async () => {
    const k = karte('aaaaaaaa', 1, { foto1: 'javascript:alert(1)' });
    await expect(entschluessle(await verschluessle([k], PW, ITER), PW)).rejects.toThrow(BackupFehler);
  });
  it('fotosBehalten: eigenes Foto bleibt, wenn die fremde Karte keins hat', () => {
    const lokal = karte('aaaaaaaa', 1, { foto1: FOTO });
    const fremd = karte('aaaaaaaa', 9, { name: 'Neuer Name' });
    const r = fotosBehalten([fremd], [lokal])[0]!;
    expect(r.name).toBe('Neuer Name');
    expect(r.foto1).toBe(FOTO);
  });
  it('fotosBehalten: ein mitgeliefertes Foto gewinnt', () => {
    const lokal = karte('aaaaaaaa', 1, { foto1: FOTO });
    const fremd = karte('aaaaaaaa', 9, { foto1: FOTO + 'BB' });
    expect(fotosBehalten([fremd], [lokal])[0]?.foto1).toBe(FOTO + 'BB');
  });
});

import { bereinigeHinweis, leseHinweis, MAX_HINWEIS } from './backup';
describe('Passwort-Hinweis', () => {
  it('steht lesbar im Dateikopf, die Karten bleiben verschlüsselt', async () => {
    const text = await verschluessle([], 'geheimes-passwort', 1000, 1, [], [], 'Strasse der Kindheit plus Jahr');
    expect(leseHinweis(text)).toBe('Strasse der Kindheit plus Jahr');
    expect(text).not.toContain('geheimes-passwort');
    const innen = await entschluessle(text, 'geheimes-passwort');
    expect(innen.karten).toEqual([]);
  });
  it('ohne Hinweis kein Feld, alte Dateien lesen weiter', async () => {
    const text = await verschluessle([], 'geheimes-passwort', 1000);
    expect(JSON.parse(text).hinweis).toBeUndefined();
    expect(leseHinweis(text)).toBe('');
    expect(leseHinweis('kein json')).toBe('');
    expect(leseHinweis(JSON.stringify({ kb: 'anders', hinweis: 'x' }))).toBe('');
  });
  it('bereinigt: Steuerzeichen, Länge', () => {
    expect(bereinigeHinweis('  a\n\tb  ')).toBe('a b');
    expect(bereinigeHinweis('x'.repeat(500)).length).toBe(MAX_HINWEIS);
    expect(bereinigeHinweis(42)).toBe('');
  });
  it('verweigert einen Hinweis, der das Passwort enthält', async () => {
    await expect(verschluessle([], 'geheimes-passwort', 1000, 1, [], [], 'es ist Geheimes-Passwort')).rejects.toThrow('enthält das Passwort');
  });
  it('ein verfälschter Hinweis stört die Entschlüsselung nicht', async () => {
    const d = JSON.parse(await verschluessle([], 'geheimes-passwort', 1000, 1, [], [], 'alt'));
    d.hinweis = 'neu';
    expect((await entschluessle(JSON.stringify(d), 'geheimes-passwort')).karten).toEqual([]);
  });
});

import { erzeugeTresor, sperreEntwurf } from './tresor';
import { karteSpeichern } from './db';
describe('Tresor in der Sicherung (Format 5)', () => {
  it('gesperrte Karten und Tresordaten überstehen Sichern und Einlesen, ohne Klartext', async () => {
    const t = await erzeugeTresor('ein-langes-passwort-2026', 'Hinweis', 1000);
    const db = new KartenDb('bk-tresor-' + Math.random());
    const k = await karteSpeichern(await sperreEntwurf({ name: 'Gesperrt (erfunden)', nummer: '9999888877776666', typ: 'code128', farbe: '#D32F36', notiz: 'geheime-notiz', rubrikId: 'rubrik-kreditkarten', foto1: 'data:image/jpeg;base64,/9j/4AAQ' }, t.key, t.daten.id), undefined, db);
    const text = await verschluessle([k], 'sicherungs-passwort-1', 1000, 1, [], [], '', t.daten);
    expect(text).not.toContain('9999888877776666');
    const innen = await entschluessle(text, 'sicherungs-passwort-1');
    expect(innen.tresor).toEqual(t.daten);
    expect(innen.karten[0]!.gesperrt).toBe(k.gesperrt);
    expect(innen.karten[0]!.gesperrtFotos).toBe(k.gesperrtFotos);
    expect(innen.karten[0]!.nummer).toBe('');
  });
  it('eine gesperrte Karte mit Klartext-Nummer wird abgelehnt', () => {
    const ok = { id: 'karte-1234', name: 'x', nummer: '', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'r', position: 0, zuletzt: 0, erstellt: 1, geaendert: 1, geloescht: null, gesperrt: 'v1.AAAAAAAAAAAAAAAA.AAAA' };
    expect(pruefeKarte(ok).gesperrt).toBeTruthy();
    expect(() => pruefeKarte({ ...ok, nummer: '123' })).toThrow();
    expect(() => pruefeKarte({ ...ok, gesperrt: 'kein-block' })).toThrow();
  });
  it('Format 4 ohne Tresor wird weiter gelesen', async () => {
    const text = await verschluesseleInhalt({ format: 4, exportiertAm: 1, karten: [], rubriken: [], farben: [] }, 'sicherungs-passwort-1', 1000);
    const innen = await entschluessle(text, 'sicherungs-passwort-1');
    expect(innen.tresor).toBeNull();
  });
});

describe('Kartenarten in der Sicherung (Format 6)', () => {
  it('Art und Kategorien bleiben erhalten, Unbekanntes wird verworfen', () => {
    const basis = { id: 'karte-1234', name: 'x', nummer: '', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'r', position: 0, zuletzt: 0, erstellt: 1, geaendert: 1, geloescht: null };
    const k = pruefeKarte({ ...basis, art: 'fuehrer', kategorien: ['B', 'D1', 'ZZ', 'B'] });
    expect(k.art).toBe('fuehrer');
    expect(k.kategorien).toEqual(['B', 'D1']);
    expect(() => pruefeKarte({ ...basis, art: 'geheim' })).toThrow();
    expect(pruefeKarte({ ...basis, bank: { cvc: '123' } }).bank).toBeUndefined();
  });
});

describe('Vorschaubild gesperrter Karten (Format 7)', () => {
  const basis = { id: 'karte-1234', name: 'x', nummer: '', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'r', position: 0, zuletzt: 0, erstellt: 1, geaendert: 1, geloescht: null, gesperrt: 'v1.AAAAAAAAAAAAAAAA.AAAA' };
  const vor = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  it('bleibt bei gesperrten Karten erhalten', () => {
    expect(pruefeKarte({ ...basis, vorschau: vor }).vorschau).toBe(vor);
  });
  it('wird bei Karten ohne Sperre verworfen', () => {
    const { gesperrt: _g, ...offen } = basis;
    expect(pruefeKarte({ ...offen, vorschau: vor }).vorschau).toBeUndefined();
  });
  it('ein fremdes oder zu grosses Vorschaubild wird abgelehnt', () => {
    expect(() => pruefeKarte({ ...basis, vorschau: 'https://example.org/x.png' })).toThrow();
    expect(() => pruefeKarte({ ...basis, vorschau: vor + 'A'.repeat(5000) })).toThrow();
  });
  it('Format 8 nur mit versteckter Rubrik, die Rubrik kommt zurück', async () => {
    const r = { id: 'rubrik-xx1', name: 'Reisen', farbe: '#112233', position: 0, erstellt: 1, geaendert: 1, geloescht: null };
    expect(schemaFuer([], [r])).toBe(6);
    expect(schemaFuer([], [{ ...r, versteckt: true }])).toBe(8);
    const text = await verschluessle([], PW, ITER, 1, [{ ...r, versteckt: true }, { ...r, id: 'rubrik-xx2' }]);
    const z = await entschluessle(text, PW);
    expect(z.rubriken.find((x) => x.id === 'rubrik-xx1')?.versteckt).toBe(true);
    expect('versteckt' in z.rubriken.find((x) => x.id === 'rubrik-xx2')!).toBe(false);
  });
  it('Format 9 nur mit von Hand gewähltem Kachel-Symbol, ein ungültiges Symbol wird verworfen', async () => {
    const r = { id: 'rubrik-xx1', name: 'Reisen', farbe: '#112233', position: 0, erstellt: 1, geaendert: 1, geloescht: null };
    expect(schemaFuer([], [{ ...r, symbol: 'koffer' }])).toBe(9);
    expect(schemaFuer([], [{ ...r, symbol: 'koffer', versteckt: true }])).toBe(9);
    const text = await verschluessle([], PW, ITER, 1, [{ ...r, symbol: 'koffer' }, { ...r, id: 'rubrik-xx2', symbol: 'boese<script>' }, { ...r, id: 'rubrik-xx3' }]);
    const z = await entschluessle(text, PW);
    expect(z.rubriken.find((x) => x.id === 'rubrik-xx1')?.symbol).toBe('koffer');
    expect('symbol' in z.rubriken.find((x) => x.id === 'rubrik-xx2')!).toBe(false);
    expect('symbol' in z.rubriken.find((x) => x.id === 'rubrik-xx3')!).toBe(false);
  });
  it('Format 7 wird nur mit Vorschaubild geschrieben, sonst bleibt es Format 6', async () => {
    const mit = [pruefeKarte({ ...basis, vorschau: vor })];
    expect(schemaFuer(mit)).toBe(7);
    expect(schemaFuer([pruefeKarte(basis)])).toBe(6);
    // und Format 7 mit Tresor und Farben wird gelesen
    const text = await verschluesseleInhalt({ format: 7, exportiertAm: 1, karten: mit, rubriken: [], farben: [], tresor: null }, PW, ITER);
    await expect(entschluessle(text, PW)).resolves.toBeTruthy();
  });
});
