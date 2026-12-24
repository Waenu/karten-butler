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
