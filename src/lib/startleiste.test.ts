import { describe, expect, it } from 'vitest';
import { STANDARD_KNOEPFE, knopfSchalten } from './einstellungen';
import { LUECKE, SL, dekodiere, gewollt, kodiere, plaetze, reihen, reihenProSeite, verschiebe } from './startleiste';

describe('Startleiste', () => {
  it('belegt ohne eigene Wahl die Plätze der Reihe nach, Einstellungen am Ende der ersten Reihe', () => {
    expect(plaetze(STANDARD_KNOEPFE, undefined)).toEqual([SL.neu, SL.thema, SL.schrift, SL.spalten, 0, 0, 0, 0]);
    expect(reihen(plaetze(STANDARD_KNOEPFE, undefined))).toBe(1);
    const mitEinst = knopfSchalten(STANDARD_KNOEPFE, 'einstellungen');
    expect(plaetze(mitEinst, undefined)).toEqual([SL.neu, SL.thema, SL.schrift, SL.einstellungen, SL.spalten, 0, 0, 0]);
    // Ohne Rubrik bleibt der Knopf, sonst käme man nicht in die Einstellungen
    expect(plaetze(STANDARD_KNOEPFE, undefined, true)).toContain(SL.einstellungen);
  });
  it('kodiert und dekodiert', () => {
    const s = [1, 3, 0, 6, 0, 0, 5, 0];
    expect(dekodiere(kodiere(s))).toEqual(s);
    expect(dekodiere(undefined)).toEqual(new Array(8).fill(0));
    expect(dekodiere(-3)).toEqual(new Array(8).fill(0));
  });
  it('behält die eigene Wahl, macht Abgeschaltetes zur Lücke und füllt Neues in die erste Lücke', () => {
    const mitE = knopfSchalten(STANDARD_KNOEPFE, 'einstellungen');
    const eigen = kodiere([SL.neu, LUECKE, SL.thema, SL.einstellungen, LUECKE, LUECKE, SL.spalten, LUECKE]);
    const ohneThema = knopfSchalten(mitE, 'thema');
    expect(plaetze(ohneThema, eigen)).toEqual([SL.neu, SL.schrift, 0, SL.einstellungen, 0, 0, SL.spalten, 0]);
    const mitSuche = knopfSchalten(mitE, 'suche');
    expect(plaetze(mitSuche, eigen)).toEqual([SL.neu, SL.suche, SL.thema, SL.einstellungen, SL.schrift, 0, SL.spalten, 0]);
  });
  it('ignoriert doppelte und unbekannte Einträge', () => {
    const kaputt = kodiere([SL.neu, SL.neu, 9, SL.einstellungen, 0, 0, 0, 0]);
    const p = plaetze(STANDARD_KNOEPFE, kaputt);
    expect(p.filter((x) => x === SL.neu)).toHaveLength(1);
    expect(p).not.toContain(9);
    expect([...p].filter((x) => x).sort()).toEqual([...gewollt(STANDARD_KNOEPFE)].sort());
    // Eine gespeicherte Einstellungen-Position verschwindet, wenn der Knopf nicht gewünscht ist
    expect(plaetze(STANDARD_KNOEPFE, kodiere([SL.einstellungen, 0, 0, 0, 0, 0, 0, 0]))).not.toContain(SL.einstellungen);
  });
  it('verschiebt auf Lücke und tauscht', () => {
    const s = [1, 3, 4, 6, 0, 0, 0, 0];
    expect(verschiebe(s, 1, 6)).toEqual([1, 0, 4, 6, 0, 0, 3, 0]);
    expect(verschiebe(s, 0, 3)).toEqual([6, 3, 4, 1, 0, 0, 0, 0]);
    expect(verschiebe(s, 2, 2)).toEqual(s);
    expect(verschiebe(s, 2, 9)).toEqual(s);
  });
  it('eine Reihe, solange die zweite leer ist', () => {
    expect(reihen([1, 3, 4, 6, 0, 0, 0, 0])).toBe(1);
  });
  it('Reihen pro Seite nach Höhe', () => {
    expect(reihenProSeite(500, 182)).toBe(2);
    expect(reihenProSeite(600, 117.3)).toBe(4);
    expect(reihenProSeite(50, 182)).toBe(1);
    expect(reihenProSeite(0, 100)).toBe(3);
  });
});
