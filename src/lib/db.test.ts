import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import {
  KartenDb,
  farbeMerken,
  farbeVergessen,
  farbenZusammenfuehren,
  meineFarben,
  STANDARD_RUBRIKEN,
  STANDARD_RUBRIK_ID,
  alleKarten,
  alleRubrikenRoh,
  alleKartenRoh,
  TAG_MS,
  backupHinweis,
  schnappschussLesen,
  schnappschussSpeichern,
  schnappschussZurueck,
  karteGeoeffnet,
  kartenOrdnen,
  ungesichert,
  karteLaden,
  karteLoeschen,
  karteZurueckholen,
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

  it('holt eine gelöschte Karte samt Nummer zurück, neuer als die Löschung', async () => {
    const k = await karteSpeichern(e('Zurück', '123'), undefined, d);
    await karteLoeschen(k.id, d);
    const weg = await d.karten.get(k.id);
    await karteZurueckholen(k.id, d);
    const da = await karteLaden(k.id, d);
    expect(da?.nummer).toBe('123');
    expect(da!.geaendert).toBeGreaterThan(weg!.geaendert);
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
  it('Verstecken bleibt beim Umbenennen und Färben erhalten und lässt sich zurücknehmen', async () => {
    await standardRubrikenAnlegen(d);
    const r = await rubrikSpeichern({ name: 'Reisen', farbe: '#112233', versteckt: true }, undefined, d);
    expect(r.versteckt).toBe(true);
    const umbenannt = await rubrikSpeichern({ name: 'Ferien', farbe: '#445566' }, r.id, d);
    expect(umbenannt.versteckt).toBe(true);
    const sichtbar = await rubrikSpeichern({ name: 'Ferien', farbe: '#445566', versteckt: false }, r.id, d);
    expect('versteckt' in sichtbar).toBe(false);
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
    expect(roh[0]!.aufrufe).toBe(1);
    await karteGeoeffnet(roh[0]!.id, d);
    expect((await d.karten.toArray())[0]!.aufrufe).toBe(2);
    await karteSpeichern(entwurf('A2'), a.id, d);
    expect((await d.karten.toArray())[0]!.aufrufe).toBe(2);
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

describe('Backup-Erinnerung', () => {
  const T = 1_000_000_000_000;
  const basis = { karten: 5, offen: 3, letztesBackup: T - 8 * TAG_MS, jetzt: T, tage: 7 };
  it('erinnert nach 7 Tagen mit Änderungen', () => expect(backupHinweis(basis)).toBe('faellig'));
  it('erinnert nicht vor Ablauf der Tage', () => expect(backupHinweis({ ...basis, letztesBackup: T - 6 * TAG_MS })).toBeNull());
  it('erinnert nicht ohne Änderungen: das alte Backup ist noch aktuell', () => expect(backupHinweis({ ...basis, offen: 0 })).toBeNull());
  it('nie gesichert: Hinweis, sobald es Karten gibt', () => {
    expect(backupHinweis({ ...basis, letztesBackup: undefined })).toBe('nie');
    expect(backupHinweis({ ...basis, letztesBackup: undefined, karten: 0 })).toBeNull();
  });
  it('«Später» blendet aus, danach kommt der Hinweis wieder', () => {
    expect(backupHinweis({ ...basis, spaeterBis: T + 1000 })).toBeNull();
    expect(backupHinweis({ ...basis, spaeterBis: T - 1000 })).toBe('faellig');
  });
  it('Tage = 0 schaltet die Erinnerung ab, nie gesichert bleibt', () => {
    expect(backupHinweis({ ...basis, tage: 0 })).toBeNull();
    expect(backupHinweis({ ...basis, tage: 0, letztesBackup: undefined })).toBe('nie');
  });
});

describe('Stand vor dem Abgleich', () => {
  const e = (name: string) => ({ name, nummer: '1', typ: 'code128' as const, farbe: '#D32F36', notiz: '', rubrikId: 'rubrik-einkaufen' });

  it('legt nichts ab, wenn das Gerät leer ist', async () => {
    const d = new KartenDb('sn-leer-' + Math.random());
    expect(await schnappschussSpeichern('test', d)).toBe(false);
    expect(await schnappschussLesen(d)).toBeUndefined();
  });

  it('ein leeres Gerät überschreibt einen früheren Stand nicht', async () => {
    const d = new KartenDb('sn-keep-' + Math.random());
    const k = await karteSpeichern(e('A'), undefined, d);
    await schnappschussSpeichern('eins', d);
    await karteLoeschen(k.id, d);
    expect(await schnappschussSpeichern('zwei', d)).toBe(false);
    expect((await schnappschussLesen(d))?.grund).toBe('eins');
  });

  it('holt den Stand zurück und lässt das Zurückholen selbst rückgängig machen', async () => {
    const d = new KartenDb('sn-zurueck-' + Math.random());
    await karteSpeichern(e('A'), undefined, d);
    await schnappschussSpeichern('vorher', d);
    await karteSpeichern(e('B'), undefined, d);
    await karteSpeichern(e('C'), undefined, d);
    expect((await alleKarten(d)).length).toBe(3);
    expect(await schnappschussZurueck(d)).toBe(true);
    expect((await alleKarten(d)).map((k) => k.name)).toEqual(['A']);
    // Der Stand mit 3 Karten ist jetzt abgelegt: noch einmal tauschen bringt ihn zurück.
    expect((await schnappschussLesen(d))?.karten.filter((k) => k.geloescht === null).length).toBe(3);
    expect(await schnappschussZurueck(d)).toBe(true);
    expect((await alleKarten(d)).length).toBe(3);
  });

  it('ohne abgelegten Stand passiert nichts', async () => {
    const d = new KartenDb('sn-nichts-' + Math.random());
    await karteSpeichern(e('A'), undefined, d);
    expect(await schnappschussZurueck(d)).toBe(false);
    expect((await alleKarten(d)).length).toBe(1);
  });
});

describe('Meine Farben', () => {
  it('merkt, ordnet nach neu, kürzt auf 12 und vergisst', async () => {
    const d = new KartenDb('farben-test-' + Math.random());
    for (let i = 0; i < 14; i++) {
      await farbeMerken('#0000' + i.toString(16).padStart(2, '0'), d);
      await new Promise((r) => setTimeout(r, 2));
    }
    const liste = await meineFarben(d);
    expect(liste).toHaveLength(12);
    expect(liste[0]).toBe('#00000D');
    expect(liste).not.toContain('#000000');
    await farbeVergessen('#00000d', d);
    expect(await meineFarben(d)).not.toContain('#00000D');
    await farbeMerken('kein-hex', d);
    expect(await meineFarben(d)).toHaveLength(11);
  });
  it('führt fremde Farben zusammen, ohne etwas zu löschen', async () => {
    const d = new KartenDb('farben-test-' + Math.random());
    await farbeMerken('#112233', d);
    await farbenZusammenfuehren(['#112233', '#AABBCC', '#ddeeff', 'x'], d);
    expect(await meineFarben(d)).toEqual(['#112233', '#AABBCC', '#DDEEFF']);
  });
});
