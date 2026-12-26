import { describe, expect, it } from 'vitest';
import {
  begrenzeGroesse,
  bereinigeSchriftTypen,
  cssVariablen,
  ladeSchriftTypen,
  naechsteArt,
  naechsteStufe,
  setzeArt,
  setzeGroesse,
  speichereSchriftTypen,
  standardSchriftTypen,
} from './schriftTypen';

describe('Schrift pro Texttyp', () => {
  it('Standard: mittlere Stufe, 85/100/115 %', () => {
    const s = standardSchriftTypen();
    expect(s.stufe).toBe(1);
    expect(s.groessen.map((z) => z[0])).toEqual([85, 100, 115]);
  });
  it('Grösse in 1-%-Schritten, begrenzt auf 50 bis 200', () => {
    expect(begrenzeGroesse(99.6)).toBe(100);
    expect(begrenzeGroesse(10)).toBe(50);
    expect(begrenzeGroesse(999)).toBe(200);
    expect(begrenzeGroesse('x', 77)).toBe(77);
  });
  it('setzt eine Grösse nur für Stufe und Typ', () => {
    const s = setzeGroesse(standardSchriftTypen(), 0, 1, 93);
    expect(s.groessen[0]).toEqual([85, 93, 85]);
    expect(s.groessen[1]).toEqual([100, 100, 100]);
  });
  it('Stufen laufen im Kreis', () => {
    let s = standardSchriftTypen();
    s = naechsteStufe(s);
    expect(s.stufe).toBe(2);
    s = naechsteStufe(s);
    expect(s.stufe).toBe(0);
  });
  it('Schriftart: nur bekannte Kennungen', () => {
    expect(setzeArt(standardSchriftTypen(), 0, 'caveat').arten[0]).toBe('caveat');
    expect(setzeArt(standardSchriftTypen(), 0, 'gibtsnicht').arten[0]).toBe('');
    expect(naechsteArt('')).toBe('fraunces');
    expect(naechsteArt('bebas')).toBe('');
  });
  it('bereinigt kaputte Daten', () => {
    const s = bereinigeSchriftTypen({ stufe: 7, groessen: [[1, 'a', null], 5], arten: ['x', 'caveat'] });
    expect(s.stufe).toBe(1);
    expect(s.groessen[0]).toEqual([50, 85, 85]);
    expect(s.groessen[2]).toEqual([115, 115, 115]);
    expect(s.arten).toEqual(['', 'caveat', '']);
  });
  it('CSS-Variablen der aktiven Stufe', () => {
    const v = cssVariablen(setzeGroesse(setzeArt(standardSchriftTypen(), 2, 'spacemono'), 1, 2, 90));
    expect(v['--st-text']).toBe('0.9');
    expect(v['--st-name']).toBe('1');
    expect(v['--st-fam-text']).toContain('Space Mono');
    expect(v['--st-fam-name']).toBe('inherit');
  });
  it('speichern und laden', () => {
    const m = new Map<string, string>();
    const sp = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const s = setzeGroesse(standardSchriftTypen(), 2, 0, 120);
    speichereSchriftTypen(s, sp);
    expect(ladeSchriftTypen(sp)).toEqual(s);
    expect(ladeSchriftTypen({ getItem: () => '{kaputt', setItem: () => {} })).toEqual(standardSchriftTypen());
  });
});
