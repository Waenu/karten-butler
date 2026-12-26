import { describe, expect, it } from 'vitest';
import type { Karte } from './db';
import { ALLE_SORTIERUNGEN as ALLE, KNOEPFE, STANDARD_KNOEPFE, knopfAn, knopfSchalten, naechste, SORTIERUNGEN, sortiereKarten, waehle } from './einstellungen';

const k = (name: string, position: number, zuletzt: number): Karte => ({
  id: name + '-id-xx',
  name,
  nummer: '1',
  typ: 'code128',
  farbe: '#D32F36',
  notiz: '',
  rubrikId: 'rubrik-einkaufen',
  position,
  zuletzt,
  erstellt: 1,
  geaendert: 1,
  geloescht: null,
});

describe('Sortierung', () => {
  const karten = [k('Migros', 2, 50), k('Coop', 0, 10), k('Äpfel-Club', 1, 99), k('Denner', 3, 0)];
  it('Alphabet: nach Name, Umlaute einsortiert', () => {
    expect(sortiereKarten(karten, 0).map((x) => x.name)).toEqual(['Äpfel-Club', 'Coop', 'Denner', 'Migros']);
  });
  it('Zuletzt benutzt: neueste zuerst, nie geöffnete am Ende nach Name', () => {
    expect(sortiereKarten(karten, 1).map((x) => x.name)).toEqual(['Äpfel-Club', 'Migros', 'Coop', 'Denner']);
  });
  it('Frei: nach Platz, bei Gleichstand nach Name', () => {
    expect(sortiereKarten(karten, 2).map((x) => x.name)).toEqual(['Coop', 'Äpfel-Club', 'Migros', 'Denner']);
    expect(sortiereKarten([k('B', 0, 0), k('A', 0, 0)], 2).map((x) => x.name)).toEqual(['A', 'B']);
  });
  it('verändert die Eingabe nicht', () => {
    const vorher = karten.map((x) => x.name).join();
    sortiereKarten(karten, 0);
    expect(karten.map((x) => x.name).join()).toBe(vorher);
  });
  it('der Sortierknopf läuft im Kreis', () => {
    expect(naechste(SORTIERUNGEN, 0).id).toBe(1);
    expect(naechste(SORTIERUNGEN, 1).id).toBe(2);
    expect(naechste(SORTIERUNGEN, 2).id).toBe(4); // «Häufig» ist weggelassen (0.36.0.0)
    expect(naechste(SORTIERUNGEN, 4).id).toBe(0);
    expect(naechste(ALLE, 2).id).toBe(3);
    expect(naechste(ALLE, 3).id).toBe(4);
    expect(naechste(ALLE, 4).id).toBe(0);
  });
  it('«Häufig» sortiert nach Aufrufen, dann zuletzt, dann Name', () => {
    const a = { ...k('Alpha', 0, 5), aufrufe: 2 };
    const b = { ...k('Beta', 1, 9), aufrufe: 7 };
    const c = { ...k('Citro', 2, 1) };
    const d = { ...k('Delta', 3, 1) };
    expect(sortiereKarten([a, c, d, b], 3).map((x) => x.name)).toEqual(['Beta', 'Alpha', 'Citro', 'Delta']);
  });
});

describe('Knöpfe und Werte', () => {
  it('Standard: alle ausser Suche und Einstellungen', () => {
    expect(knopfAn(STANDARD_KNOEPFE, 'suche')).toBe(false);
    expect(knopfAn(STANDARD_KNOEPFE, 'einstellungen')).toBe(false);
    for (const x of KNOEPFE) if (x.id !== 'suche' && x.id !== 'einstellungen') expect(knopfAn(STANDARD_KNOEPFE, x.id)).toBe(true);
  });
  it('schalten ist umkehrbar und ändert nur einen Knopf', () => {
    const an = knopfSchalten(STANDARD_KNOEPFE, 'suche');
    expect(knopfAn(an, 'suche')).toBe(true);
    expect(knopfAn(an, 'haus')).toBe(true);
    expect(knopfSchalten(an, 'suche')).toBe(STANDARD_KNOEPFE);
  });
  it('die Bits sind verschieden', () => {
    expect(new Set(KNOEPFE.map((x) => x.bit)).size).toBe(KNOEPFE.length);
  });
  it('ungültige gespeicherte Werte fallen auf den Standard zurück', () => {
    expect(waehle([0, 1, 2] as const, 7, 0)).toBe(0);
    expect(waehle([0, 1, 2] as const, undefined, 1)).toBe(1);
    expect(waehle([0, 1, 2] as const, 2, 0)).toBe(2);
  });
});

import { SCHRIFT_STANDARD, begrenzeSchrift, naechsteSchriftStufe, schriftAusMeta } from './einstellungen';
describe('Schriftgrösse in Prozent', () => {
  it('rundet auf 5 und begrenzt auf 70 bis 200', () => {
    expect(begrenzeSchrift(103)).toBe(105);
    expect(begrenzeSchrift(10)).toBe(70);
    expect(begrenzeSchrift(999)).toBe(200);
    expect(begrenzeSchrift(Number.NaN)).toBe(SCHRIFT_STANDARD);
  });
  it('liest alte Stufen 0 bis 3 und neue Prozentwerte', () => {
    expect(schriftAusMeta(undefined)).toBe(100);
    expect(schriftAusMeta(0)).toBe(92);
    expect(schriftAusMeta(1)).toBe(100);
    expect(schriftAusMeta(2)).toBe(115);
    expect(schriftAusMeta(3)).toBe(130);
    expect(schriftAusMeta(125)).toBe(125);
    expect(schriftAusMeta(5000)).toBe(200);
  });
  it('der Knopf der Startseite springt durch die Stufen', () => {
    expect(naechsteSchriftStufe(100)).toBe(115);
    expect(naechsteSchriftStufe(130)).toBe(150);
    expect(naechsteSchriftStufe(150)).toBe(92);
    expect(naechsteSchriftStufe(125)).toBe(130);
  });
});

import { RUECK_BEIDES, RUECK_STANDARD, bereinigeRueckmeldung, ladeRueckmeldung, naechsteRueckmeldung, speichereRueckmeldung, toenBei, vibriertBei } from './rueckmeldung';
describe('Tasten-Rückmeldung', () => {
  it('die Möglichkeiten laufen im Kreis: Aus, Vibration, Ton, beides', () => {
    expect(naechsteRueckmeldung(0)).toBe(1);
    expect(naechsteRueckmeldung(1)).toBe(2);
    expect(naechsteRueckmeldung(2)).toBe(3);
    expect(naechsteRueckmeldung(3)).toBe(0);
  });
  it('Vibration und Ton sind getrennte Bits', () => {
    expect([vibriertBei(0), toenBei(0)]).toEqual([false, false]);
    expect([vibriertBei(1), toenBei(1)]).toEqual([true, false]);
    expect([vibriertBei(2), toenBei(2)]).toEqual([false, true]);
    expect([vibriertBei(RUECK_BEIDES), toenBei(RUECK_BEIDES)]).toEqual([true, true]);
  });
  it('fremde Werte fallen auf die Vorgabe zurück', () => {
    expect(bereinigeRueckmeldung('7')).toBe(RUECK_STANDARD);
    expect(bereinigeRueckmeldung('abc')).toBe(RUECK_STANDARD);
    expect(bereinigeRueckmeldung(null)).toBe(RUECK_STANDARD);
    expect(bereinigeRueckmeldung('2')).toBe(2);
  });
  it('speichern und laden', () => {
    const d = new Map<string, string>();
    const s = { getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, v: string) => void d.set(k, v) };
    expect(ladeRueckmeldung(s)).toBe(RUECK_STANDARD);
    speichereRueckmeldung(0, s);
    expect(ladeRueckmeldung(s)).toBe(0);
    speichereRueckmeldung(3, s);
    expect(ladeRueckmeldung(s)).toBe(3);
  });
});

import { bereinigeRahmen, ladeRahmen, speichereRahmen } from './geraet';
describe('Rahmenfarbe des Reiters', () => {
  it('nur gültige Farben, sonst Standard', () => {
    expect(bereinigeRahmen('#D32F36')).toBe('#d32f36');
    expect(bereinigeRahmen('rot')).toBe('');
    expect(bereinigeRahmen('#12345')).toBe('');
    expect(bereinigeRahmen(null)).toBe('');
  });
  it('speichern und laden', () => {
    const d = new Map<string, string>();
    const s = { getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, v: string) => void d.set(k, v) };
    expect(ladeRahmen(s)).toBe('');
    speichereRahmen('#3568C9', s);
    expect(ladeRahmen(s)).toBe('#3568c9');
    speichereRahmen('', s);
    expect(ladeRahmen(s)).toBe('');
  });
});
