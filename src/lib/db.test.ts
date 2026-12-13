import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import {
  KartenDb,
  STANDARD_RUBRIKEN,
  STANDARD_RUBRIK_ID,
  alleKarten,
  alleRubrikenRoh,
  alleKartenRoh,
  karteGeoeffnet,
  kartenOrdnen,
  ungesichert,
  karteLaden,
  karteLoeschen,
  karteSpeichern,
  kartenInRubrik,
  rubrikLoeschen,
  rubrikSpeichern,
  rubrikenOrdnen,
  sortiereRubriken,
  standardRubrikenAnlegen,
  type Entwurf,
} from './db';
import { filtere, normalisiere } from './suche';

// Erfundene Testdaten
const e = (name: string, nummer = '123456', notiz = ''): Entwurf => ({ name, nummer, typ: 'code128', farbe: '#D32F36', notiz, rubrikId: 'rubrik-einkaufen' });

let d: KartenDb;
let zaehler = 0;
beforeEach(() => {
  d = new KartenDb(`test-${zaehler++}`);
});

describe('Datenbank', () => {
  it('speichert und lädt eine Karte', async () => {
    const k = await karteSpeichern(e('  Testladen  '), undefined, d);
    expect(k.name).toBe('Testladen');
    expect(k.geloescht).toBeNull();
    expect((await karteLaden(k.id, d))?.nummer).toBe('123456');
    expect(await alleKarten(d)).toHaveLength(1);
  });

  it('speichert eine Karte ohne Nummer', async () => {
    const k = await karteSpeichern(e('Mitgliederkarte', ''), undefined, d);
    expect((await karteLaden(k.id, d))?.nummer).toBe('');
    expect(filtere(await alleKarten(d), 'mitglieder')).toHaveLength(1);
  });

  it('ändert eine Karte und behält Id und Erstelldatum', async () => {
    const k1 = await karteSpeichern(e('Alt'), undefined, d);
    await new Promise((r) => setTimeout(r, 5));
    const k2 = await karteSpeichern(e('Neu', '999'), k1.id, d);
    expect(k2.id).toBe(k1.id);
    expect(k2.erstellt).toBe(k1.erstellt);
    expect(k2.geaendert).toBeGreaterThan(k1.geaendert);
    expect(await alleKarten(d)).toHaveLength(1);
    expect((await karteLaden(k1.id, d))?.name).toBe('Neu');
  });

  it('löscht zum Schein und versteckt die Karte', async () => {
    const k = await karteSpeichern(e('Weg'), undefined, d);
    await karteLoeschen(k.id, d);
    expect(await alleKarten(d)).toHaveLength(0);
    expect(await karteLaden(k.id, d)).toBeUndefined();
    const roh = await d.karten.get(k.id);
    expect(roh?.geloescht).not.toBeNull();
  });
});

describe('Suche', () => {
  const mk = async (...namen: string[]) => {
    for (const n of namen) await karteSpeichern(e(n), undefined, d);
    return alleKarten(d);
  };

  it('sortiert nach Name ohne Rücksicht auf Gross-/Kleinschreibung', async () => {
    const liste = filtere(await mk('migros', 'Coop', 'Älplerbeiz', 'Denner'), '');
    expect(liste.map((k) => k.name)).toEqual(['Älplerbeiz', 'Coop', 'Denner', 'migros']);
  });

  it('findet ohne Umlaute und Akzente', async () => {
    const alle = await mk('Käse-Laden', 'Café Test', 'Coop');
    expect(filtere(alle, 'kase').map((k) => k.name)).toEqual(['Käse-Laden']);
    expect(filtere(alle, 'CAFE').map((k) => k.name)).toEqual(['Café Test']);
  });

  it('sucht auch in der Notiz', async () => {
    await karteSpeichern(e('Karte A', '1', 'Familienkarte'), undefined, d);
    await karteSpeichern(e('Karte B'), undefined, d);
    const alle = await alleKarten(d);
    expect(filtere(alle, 'familie').map((k) => k.name)).toEqual(['Karte A']);
  });

  it('normalisiert', () => {
    expect(normalisiere('Älpler Café')).toBe('alpler cafe');
  });
});

describe('Rubriken', () => {
  it('legt die drei Standardrubriken nur in eine leere Tabelle', async () => {
    await standardRubrikenAnlegen(d);
    expect(sortiereRubriken(await alleRubrikenRoh(d)).map((r) => r.name)).toEqual(STANDARD_RUBRIKEN.map((r) => r.name));
    await standardRubrikenAnlegen(d);
    expect(await alleRubrikenRoh(d)).toHaveLength(3);
  });
  it('legt sie nicht neu an, wenn alle zum Schein gelöscht sind', async () => {
    await standardRubrikenAnlegen(d);
    for (const r of await alleRubrikenRoh(d)) await rubrikLoeschen(r.id, d);
    await standardRubrikenAnlegen(d);
    expect((await alleRubrikenRoh(d)).filter((r) => r.geloescht === null)).toHaveLength(0);
  });
  it('Standardrubriken haben Zeitpunkt 0, damit echte Änderungen im Abgleich gewinnen', async () => {
    await standardRubrikenAnlegen(d);
    expect((await alleRubrikenRoh(d)).every((r) => r.geaendert === 0)).toBe(true);
  });
  it('neue Rubrik kommt ans Ende, Umbenennen behält Platz und Id', async () => {
    await standardRubrikenAnlegen(d);
    const neu = await rubrikSpeichern({ name: '  Reisen ', farbe: '#112233' }, undefined, d);
    expect(neu.name).toBe('Reisen');
    expect(neu.position).toBe(3);
    const umbenannt = await rubrikSpeichern({ name: 'Ferien', farbe: '#112233' }, neu.id, d);
    expect(umbenannt.id).toBe(neu.id);
    expect(umbenannt.position).toBe(3);
    expect(umbenannt.erstellt).toBe(neu.erstellt);
  });
  it('Ordnen setzt die Plätze und fasst Unveränderte nicht an', async () => {
    await standardRubrikenAnlegen(d);
    const [a, b, c] = sortiereRubriken(await alleRubrikenRoh(d));
    await rubrikenOrdnen([c!.id, a!.id, b!.id], d);
    const nach = sortiereRubriken(await alleRubrikenRoh(d));
    expect(nach.map((r) => r.id)).toEqual([c!.id, a!.id, b!.id]);
    await rubrikenOrdnen(nach.map((r) => r.id), d);
    expect((await alleRubrikenRoh(d)).filter((r) => r.geaendert > 0)).toHaveLength(3);
  });
  it('eine Rubrik mit Karten lässt sich nicht löschen, eine leere schon', async () => {
    await standardRubrikenAnlegen(d);
    await karteSpeichern({ ...e('Visa'), rubrikId: 'rubrik-kreditkarten' }, undefined, d);
    expect(await kartenInRubrik('rubrik-kreditkarten', d)).toBe(1);
    await expect(rubrikLoeschen('rubrik-kreditkarten', d)).rejects.toThrow(/noch Karten/);
    await rubrikLoeschen('rubrik-id-pass', d);
    expect((await alleRubrikenRoh(d)).find((r) => r.id === 'rubrik-id-pass')?.geloescht).not.toBeNull();
  });
  it('Karte ohne Rubrik beim Speichern landet in der Standardrubrik', async () => {
    const k = await karteSpeichern({ ...e('X'), rubrikId: '' }, undefined, d);
    expect(k.rubrikId).toBe(STANDARD_RUBRIK_ID);
  });
});

describe('Umstellung von Version 2 auf 3', () => {
  it('bestehende Karten kommen in die Standardrubrik, der Zeitpunkt bleibt', async () => {
    const name = `alt-${zaehler++}`;
    const alt = new Dexie(name);
    alt.version(2).stores({ karten: 'id, geaendert', meta: 'key' });
    await alt.table('karten').put({ id: 'aaaaaaaa', name: 'Alt', nummer: '1', typ: 'code128', farbe: '#D32F36', notiz: '', erstellt: 1, geaendert: 2, geloescht: null });
    alt.close();
    const neu = new KartenDb(name);
    const k = await neu.karten.get('aaaaaaaa');
    expect(k?.rubrikId).toBe(STANDARD_RUBRIK_ID);
    expect(k?.geaendert).toBe(2);
  });
});

describe('Reihenfolge und zuletzt benutzt (0.4.0.0)', () => {
  const entwurf = (name: string, rubrikId = 'rubrik-einkaufen') => ({ name, nummer: '1', typ: 'code128' as const, farbe: '#D32F36', notiz: '', rubrikId });

  it('neue Karten kommen ans Ende der Rubrik, in jeder Rubrik getrennt', async () => {
    const d = new KartenDb('pos-' + Math.random());
    const a = await karteSpeichern(entwurf('A'), undefined, d);
    const b = await karteSpeichern(entwurf('B'), undefined, d);
    const x = await karteSpeichern(entwurf('X', 'rubrik-kreditkarten'), undefined, d);
    expect([a.position, b.position, x.position]).toEqual([0, 1, 0]);
  });

  it('Rubrikwechsel stellt die Karte ans Ende der neuen Rubrik', async () => {
    const d = new KartenDb('wechsel-' + Math.random());
    const a = await karteSpeichern(entwurf('A'), undefined, d);
    await karteSpeichern(entwurf('X', 'rubrik-kreditkarten'), undefined, d);
    const neu = await karteSpeichern(entwurf('A', 'rubrik-kreditkarten'), a.id, d);
    expect(neu.position).toBe(1);
  });

  it('kartenOrdnen ändert nur Karten mit neuem Platz', async () => {
    const d = new KartenDb('ordnen-' + Math.random());
    const a = await karteSpeichern(entwurf('A'), undefined, d);
    const b = await karteSpeichern(entwurf('B'), undefined, d);
    const c = await karteSpeichern(entwurf('C'), undefined, d);
    const vorher = new Map((await alleKartenRoh(d)).map((k) => [k.id, k.geaendert] as const));
    await new Promise((r) => setTimeout(r, 5));
    await kartenOrdnen([a.id, c.id, b.id], d);
    const nachher = new Map((await alleKartenRoh(d)).map((k) => [k.id, k] as const));
    expect(nachher.get(a.id)?.position).toBe(0);
    expect(nachher.get(a.id)?.geaendert).toBe(vorher.get(a.id));
    expect(nachher.get(c.id)?.position).toBe(1);
    expect(nachher.get(b.id)?.position).toBe(2);
    expect(nachher.get(b.id)!.geaendert).toBeGreaterThan(vorher.get(b.id)!);
  });

  it('Öffnen merkt den Zeitpunkt, ohne «geändert» anzufassen (kein Backup-Hinweis)', async () => {
    const d = new KartenDb('offen-' + Math.random());
    const a = await karteSpeichern(entwurf('A'), undefined, d);
    const t = await karteGeoeffnet(a.id, d);
    const roh = await alleKartenRoh(d);
    expect(roh[0]!.zuletzt).toBe(t);
    expect(roh[0]!.geaendert).toBe(a.geaendert);
    expect(ungesichert(roh, a.geaendert, [])).toBe(0);
  });

  it('Karten aus älteren Versionen bekommen Platz 0 und «nie geöffnet»', async () => {
    const d = new KartenDb('alt2-' + Math.random());
    await d.karten.put({ id: 'aaaaaaaa', name: 'Alt', nummer: '1', typ: 'code128', farbe: '#D32F36', notiz: '', rubrikId: 'rubrik-einkaufen', erstellt: 1, geaendert: 2, geloescht: null } as never);
    const roh = await alleKartenRoh(d);
    expect(roh[0]!.position).toBe(0);
    expect(roh[0]!.zuletzt).toBe(0);
  });
});
