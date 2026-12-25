import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  aenderePasswort,
  bereinigeTresorHinweis,
  entscheideTresor,
  entsperreKarte,
  entschluesselText,
  erzeugeTresor,
  istBlock,
  istGesperrt,
  oeffneTresor,
  pruefeTresorDaten,
  sperreEntwurf,
  verschluesselText,
} from './tresor';
import { KartenDb, karteSpeichern, tresorLesen, tresorSchreiben } from './db';

const ITER = 1000; // nur für Tests schnell
const PW = 'ein-langes-passwort-2026';
const FOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBD';

describe('Tresor', () => {
  it('öffnet mit dem richtigen Passwort, nicht mit einem falschen', async () => {
    const { daten } = await erzeugeTresor(PW, 'Katze', ITER);
    expect(await oeffneTresor(daten, PW)).not.toBeNull();
    expect(await oeffneTresor(daten, PW + 'x')).toBeNull();
    expect(daten.hinweis).toBe('Katze');
    expect(JSON.stringify(daten)).not.toContain(PW);
  });
  it('zu kurzes Passwort wird verweigert, ein Hinweis mit dem Passwort ebenso', async () => {
    await expect(erzeugeTresor('kurz', '', ITER)).rejects.toThrow('mindestens');
    await expect(erzeugeTresor(PW, 'es ist ' + PW, ITER)).rejects.toThrow('enthält das Passwort');
    expect(bereinigeTresorHinweis('  a\n b ')).toBe('a b');
  });
  it('Blöcke sind an die Tresor-Kennung gebunden', async () => {
    const a = await erzeugeTresor(PW, '', ITER);
    const b = await erzeugeTresor(PW, '', ITER);
    const block = await verschluesselText(a.key, a.daten.id, 'geheim');
    expect(istBlock(block)).toBe(true);
    expect(await entschluesselText(a.key, a.daten.id, block)).toBe('geheim');
    await expect(entschluesselText(a.key, b.daten.id, block)).rejects.toThrow();
    await expect(entschluesselText(b.key, a.daten.id, block)).rejects.toThrow();
  });
  it('sperrt und entsperrt eine Karte, Name bleibt offen, Klartext verschwindet', async () => {
    const { daten, key } = await erzeugeTresor(PW, '', ITER);
    const e = await sperreEntwurf({ name: 'Mastercard (erfunden)', nummer: '5555444433331111', typ: 'code128', farbe: '#D32F36', notiz: 'PIN-Hinweis erfunden', rubrikId: 'rubrik-kreditkarten', foto1: FOTO }, key, daten.id);
    expect(e.name).toBe('Mastercard (erfunden)');
    expect(e.nummer).toBe('');
    expect(e.notiz).toBe('');
    expect(e.foto1).toBeUndefined();
    expect(JSON.stringify(e)).not.toContain('5555444433331111');
    expect(JSON.stringify(e)).not.toContain('PIN-Hinweis');
    expect(JSON.stringify(e)).not.toContain('9j/4AAQ');
    expect(e.gesperrtFotos).toBeTruthy();
    const db = new KartenDb('tresor-test-' + Math.random());
    const k = await karteSpeichern(e, undefined, db);
    expect(istGesperrt(k)).toBe(true);
    const gespeichert = await db.karten.get(k.id);
    expect(JSON.stringify(gespeichert)).not.toContain('5555444433331111');
    const klar = await entsperreKarte(k, key, daten.id);
    expect(klar.nummer).toBe('5555444433331111');
    expect(klar.notiz).toBe('PIN-Hinweis erfunden');
    expect(klar.foto1).toBe(FOTO);
    expect(klar.foto2).toBeUndefined();
  });
  it('ohne Fotos entsteht kein Fotoblock', async () => {
    const { daten, key } = await erzeugeTresor(PW, '', ITER);
    const e = await sperreEntwurf({ name: 'x', nummer: '1', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'r' }, key, daten.id);
    expect(e.gesperrtFotos).toBeUndefined();
  });
  it('Entsperren mit falschem Schlüssel schlägt fehl', async () => {
    const a = await erzeugeTresor(PW, '', ITER);
    const b = await erzeugeTresor(PW, '', ITER);
    const e = await sperreEntwurf({ name: 'x', nummer: '1', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'r' }, a.key, a.daten.id);
    const db = new KartenDb('tresor-test-' + Math.random());
    const k = await karteSpeichern(e, undefined, db);
    await expect(entsperreKarte(k, b.key, b.daten.id)).rejects.toThrow();
  });
  it('Passwort ändern: alle gesperrten Karten neu verschlüsseln, alte Schlüssel öffnen nichts mehr', async () => {
    const alt = await erzeugeTresor(PW, '', ITER);
    const db = new KartenDb('tresor-test-' + Math.random());
    const k1 = await karteSpeichern(await sperreEntwurf({ name: 'A', nummer: '111', typ: 'code128', farbe: '#D32F36', notiz: 'n1', rubrikId: 'r', foto2: FOTO }, alt.key, alt.daten.id), undefined, db);
    const k2 = await karteSpeichern({ name: 'offen', nummer: '222', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'r' }, undefined, db);
    const r = await aenderePasswort([k1, k2], { key: alt.key, id: alt.daten.id }, 'ganz-anderes-passwort', 'Hinweis', 5, ITER);
    expect(r.karten.length).toBe(1);
    expect(r.karten[0]!.id).toBe(k1.id);
    const klar = await entsperreKarte(r.karten[0]!, r.key, r.daten.id);
    expect(klar.nummer).toBe('111');
    expect(klar.foto2).toBe(FOTO);
    await expect(entsperreKarte(r.karten[0]!, alt.key, alt.daten.id)).rejects.toThrow();
    expect(await oeffneTresor(r.daten, 'ganz-anderes-passwort')).not.toBeNull();
    expect(await oeffneTresor(r.daten, PW)).toBeNull();
  });
  it('Tresordaten liegen in der Datenbank', async () => {
    const { daten } = await erzeugeTresor(PW, '', ITER);
    const db = new KartenDb('tresor-test-' + Math.random());
    expect(await tresorLesen(db)).toBeNull();
    await tresorSchreiben(daten, db);
    expect(await tresorLesen(db)).toEqual(daten);
  });
  it('prüft Tresordaten aus Dateien streng', async () => {
    const { daten } = await erzeugeTresor(PW, '', ITER);
    expect(pruefeTresorDaten(daten)).toEqual(daten);
    expect(pruefeTresorDaten(null)).toBeNull();
    expect(() => pruefeTresorDaten({ ...daten, iter: 3 })).toThrow();
    expect(() => pruefeTresorDaten({ ...daten, pruef: 'x' })).toThrow();
    expect(() => pruefeTresorDaten({ ...daten, id: 'kurz' })).toThrow();
  });
  it('entscheidet beim Einlesen, welcher Tresor gilt', async () => {
    const a = (await erzeugeTresor(PW, '', ITER)).daten;
    const b = (await erzeugeTresor(PW, '', ITER)).daten;
    expect(entscheideTresor(null, null, 0, 0).art).toBe('behalten');
    expect(entscheideTresor(null, a, 0, 3).art).toBe('uebernehmen');
    expect(entscheideTresor(a, a, 2, 3).art).toBe('behalten');
    expect(entscheideTresor(a, b, 0, 0).art).toBe('behalten');
    expect(entscheideTresor(a, b, 0, 2).art).toBe('uebernehmen');
    expect(entscheideTresor(a, b, 2, 0).art).toBe('behalten');
    expect(entscheideTresor(a, b, 2, 2).art).toBe('fehler');
    expect(entscheideTresor(a, null, 0, 1).art).toBe('fehler');
  });
});

describe('Bankkarte im Tresor', () => {
  it('Bankdaten samt CVC stehen nur verschlüsselt und kommen beim Entsperren zurück', async () => {
    const { daten, key } = await erzeugeTresor(PW, '', ITER);
    const bank = { inhaber: 'Max Muster', bank: 'Testbank', zahlart: 'kredit' as const, ablauf: '08/29', iban: 'CH9300762011623852957', service: '0800 000 000', cvc: '123' };
    const e = await sperreEntwurf({ name: 'Visa erfunden', nummer: '4111111111111111', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'r', art: 'bank', bank }, key, daten.id);
    expect(e.art).toBe('bank');
    expect(e.bank).toBeUndefined();
    expect(JSON.stringify(e)).not.toMatch(/4111111111111111|CH93|Testbank|Max Muster|"123"/);
    const db = new KartenDb('tresor-test-' + Math.random());
    const k = await karteSpeichern({ ...e, bank }, undefined, db);
    const roh = JSON.stringify(await db.karten.get(k.id));
    expect(roh).not.toMatch(/4111111111111111|CH93|Testbank|Max Muster|"123"|08\/29/);
    const klar = await entsperreKarte(k, key, daten.id);
    expect(klar.bank).toEqual(bank);
    expect(klar.nummer).toBe('4111111111111111');
  });
  it('Führerausweis: Kategorien bleiben lesbar', async () => {
    const db = new KartenDb('tresor-test-' + Math.random());
    const k = await karteSpeichern({ name: 'Ausweis', nummer: '', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'r', art: 'fuehrer', kategorien: ['A', 'B', 'D1'] }, undefined, db);
    expect(k.art).toBe('fuehrer');
    expect((await db.karten.get(k.id))?.kategorien).toEqual(['A', 'B', 'D1']);
  });
});
