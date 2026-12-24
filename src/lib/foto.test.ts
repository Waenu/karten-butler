import { describe, expect, it } from 'vitest';
import { zielGroesse } from './foto';

describe('zielGroesse', () => {
  it('verkleinert Querformat auf 1200 Breite', () => {
    expect(zielGroesse(4000, 3000)).toEqual({ breite: 1200, hoehe: 900 });
  });
  it('verkleinert Hochformat auf 1200 Höhe', () => {
    expect(zielGroesse(3000, 4000)).toEqual({ breite: 900, hoehe: 1200 });
  });
  it('vergrössert nie', () => {
    expect(zielGroesse(800, 600)).toEqual({ breite: 800, hoehe: 600 });
  });
  it('kommt mit Unsinn zurecht', () => {
    expect(zielGroesse(0, 0)).toEqual({ breite: 1, hoehe: 1 });
  });
});

import { AUSGABE_B, AUSGABE_H, KARTE_VERHAELTNIS, begrenze, fuellMass } from './foto';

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
    const a = begrenze({ zoom: 1.2349, drehung: 33.04, x: 0, y: 0 });
    expect(a.zoom).toBe(1.23);
    expect(a.drehung).toBe(33);
  });
  it('begrenze hält die Grenzen ein', () => {
    expect(begrenze({ zoom: 99, drehung: 0, x: 5, y: -5 })).toEqual({ zoom: 6, drehung: 0, x: 1, y: -1 });
    expect(begrenze({ zoom: 0.01, drehung: 0, x: 0, y: 0 }).zoom).toBe(0.2);
  });
  it('Drehung läuft um: 190 Grad sind -170, -180 sind 180', () => {
    expect(begrenze({ zoom: 1, drehung: 190, x: 0, y: 0 }).drehung).toBe(-170);
    expect(begrenze({ zoom: 1, drehung: -190, x: 0, y: 0 }).drehung).toBe(170);
    expect(begrenze({ zoom: 1, drehung: -180, x: 0, y: 0 }).drehung).toBe(180);
    expect(begrenze({ zoom: 1, drehung: 360, x: 0, y: 0 }).drehung).toBe(0);
  });
});
