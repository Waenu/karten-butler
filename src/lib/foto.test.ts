import { describe, expect, it } from 'vitest';
import { zielGroesse } from './foto';

describe('zielGroesse', () => {
  it('verkleinert Querformat auf 2400 Breite', () => {
    expect(zielGroesse(4000, 3000)).toEqual({ breite: 2400, hoehe: 1800 });
  });
  it('verkleinert Hochformat auf 2400 Höhe', () => {
    expect(zielGroesse(3000, 4000)).toEqual({ breite: 1800, hoehe: 2400 });
  });
  it('vergrössert nie', () => {
    expect(zielGroesse(800, 600)).toEqual({ breite: 800, hoehe: 600 });
  });
  it('kommt mit Unsinn zurecht', () => {
    expect(zielGroesse(0, 0)).toEqual({ breite: 1, hoehe: 1 });
  });
});

import { AUSGABE_B, AUSGABE_H, KARTE_VERHAELTNIS, begrenze, entzerre, fuellMass, quadAbbildung, trapezEcken } from './foto';

describe('Kartenformat und Anpassung', () => {
  it('Ausgabe hat das Seitenverhältnis einer Bankkarte', () => {
    expect(AUSGABE_B).toBe(1011);
    expect(AUSGABE_H).toBe(638);
    expect(Math.abs(AUSGABE_B / AUSGABE_H - KARTE_VERHAELTNIS)).toBeLessThan(0.002);
  });
  it('Füllmass: Querbild füllt die Höhe, Hochbild die Breite', () => {
    expect(fuellMass(2000, 1000, 100, 60)).toBeCloseTo(0.06);
    expect(fuellMass(1000, 2000, 100, 60)).toBeCloseTo(0.1);
  });
  it('begrenze rundet Zoom auf ganze Prozent und Drehung auf 0,1 Grad', () => {
    const a = begrenze({ zoom: 1.2349, drehung: 33.04, x: 0, y: 0, trapezV: 0, trapezH: 0 });
    expect(a.zoom).toBe(1.23);
    expect(a.drehung).toBe(33);
  });
  it('begrenze hält die Grenzen ein', () => {
    expect(begrenze({ zoom: 99, drehung: 0, x: 5, y: -5, trapezV: 0, trapezH: 0 })).toEqual({ zoom: 6, drehung: 0, x: 1, y: -1, trapezV: 0, trapezH: 0 });
    expect(begrenze({ zoom: 0.01, drehung: 0, x: 0, y: 0, trapezV: 0, trapezH: 0 }).zoom).toBe(0.2);
  });
  it('Drehung läuft um: 190 Grad sind -170, -180 sind 180', () => {
    expect(begrenze({ zoom: 1, drehung: 190, x: 0, y: 0, trapezV: 0, trapezH: 0 }).drehung).toBe(-170);
    expect(begrenze({ zoom: 1, drehung: -190, x: 0, y: 0, trapezV: 0, trapezH: 0 }).drehung).toBe(170);
    expect(begrenze({ zoom: 1, drehung: -180, x: 0, y: 0, trapezV: 0, trapezH: 0 }).drehung).toBe(180);
    expect(begrenze({ zoom: 1, drehung: 360, x: 0, y: 0, trapezV: 0, trapezH: 0 }).drehung).toBe(0);
  });
});

describe('Trapezkorrektur', () => {
  it('Trapez 0 ergibt das ganze Quadrat und eine Abbildung ohne Änderung', () => {
    const e = trapezEcken(0, 0);
    expect(e).toEqual([[0, 0], [1, 0], [1, 1], [0, 1]]);
    const f = quadAbbildung(e);
    expect(f(0.3, 0.7)[0]).toBeCloseTo(0.3);
    expect(f(0.3, 0.7)[1]).toBeCloseTo(0.7);
  });
  it('Plus senkrecht: oben wird um je 0,5 % pro Schritt eingezogen, unten nicht', () => {
    const e = trapezEcken(10, 0);
    expect(e[0]).toEqual([0.05, 0]);
    expect(e[1]).toEqual([0.95, 0]);
    expect(e[2]).toEqual([1, 1]);
    expect(e[3]).toEqual([0, 1]);
  });
  it('Minus senkrecht zieht unten ein, Plus waagrecht links', () => {
    expect(trapezEcken(-20, 0)[2]).toEqual([0.9, 1]);
    const e = trapezEcken(0, 20);
    expect(e[0]).toEqual([0, 0.1]);
    expect(e[3]).toEqual([0, 0.9]);
  });
  it('Die Ecken des Rahmens landen auf den Ecken des Vierecks', () => {
    const e = trapezEcken(30, 10);
    const f = quadAbbildung(e);
    for (const [[u, v], i] of [[[0, 0], 0], [[1, 0], 1], [[1, 1], 2], [[0, 1], 3]] as const) {
      expect(f(u, v)[0]).toBeCloseTo(e[i][0], 6);
      expect(f(u, v)[1]).toBeCloseTo(e[i][1], 6);
    }
  });
  it('Die Mitte der oberen Kante bleibt in der Mitte der oberen Kante des Vierecks', () => {
    const f = quadAbbildung(trapezEcken(40, 0));
    expect(f(0.5, 0)[0]).toBeCloseTo(0.5);
    expect(f(0.5, 0)[1]).toBeCloseTo(0);
  });
  it('entzerre streckt ein Trapez auf das volle Rechteck', () => {
    // Quelle 100 x 50: Karte (blau) ist ein Trapez mit oben 60 breit (je 20 eingezogen), unten 100 breit
    const w = 100;
    const h = 50;
    const q = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      const inset = 20 * (1 - y / (h - 1));
      for (let x = 0; x < w; x++) {
        const innen = x >= inset && x <= w - 1 - inset;
        const i = (y * w + x) * 4;
        q[i] = innen ? 0 : 255;
        q[i + 1] = innen ? 0 : 255;
        q[i + 2] = innen ? 200 : 255;
        q[i + 3] = 255;
      }
    }
    const z = new Uint8ClampedArray(w * h * 4);
    entzerre(q, w, h, z, w, h, trapezEcken(40, 0));
    const blau = (x: number, y: number) => z[(y * w + x) * 4] === 0 || (z[(y * w + x) * 4]! < 40 && z[(y * w + x) * 4 + 2]! > 160);
    // nach der Korrektur ist (fast) alles blau, auch die oberen Ecken
    let blauAnzahl = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (blau(x, y)) blauAnzahl++;
    expect(blauAnzahl / (w * h)).toBeGreaterThan(0.97);
    expect(blau(2, 1)).toBe(true);
    expect(blau(w - 3, 1)).toBe(true);
    // ohne Korrektur wären die oberen Ecken weiss
    const z0 = new Uint8ClampedArray(w * h * 4);
    entzerre(q, w, h, z0, w, h, trapezEcken(0, 0));
    expect(z0[(1 * w + 2) * 4]).toBe(255);
  });
});
