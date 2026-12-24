import { describe, expect, it } from 'vitest';
import type { Karte } from './db';
import { KNOEPFE, STANDARD_KNOEPFE, knopfAn, knopfSchalten, naechste, SORTIERUNGEN, sortiereKarten, waehle } from './einstellungen';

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
    expect(naechste(SORTIERUNGEN, 2).id).toBe(0);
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
