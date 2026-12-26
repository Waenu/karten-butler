import { describe, expect, it } from 'vitest';
import { ladeReiterOrdnung, ordneReiter, speichereReiterOrdnung, verschiebeReiter } from './reiterOrdnung';

const R = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
describe('Reihenfolge der Reiter', () => {
  it('ohne Ordnung bleibt die Standardfolge', () => {
    expect(ordneReiter(R, []).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
  it('folgt der Ordnung, ignoriert Unbekanntes, hängt Neues an', () => {
    expect(ordneReiter(R, ['c', 'zzz', 'a']).map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });
  it('verschiebt um einen Platz, nie über den Rand', () => {
    expect(verschiebeReiter(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(verschiebeReiter(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
    expect(verschiebeReiter(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
  });
  it('speichern und laden, kaputte Daten geben leere Liste', () => {
    const m = new Map<string, string>();
    const sp = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    speichereReiterOrdnung(['b', 'a'], sp);
    expect(ladeReiterOrdnung(sp)).toEqual(['b', 'a']);
    expect(ladeReiterOrdnung({ getItem: () => '{x', setItem: () => {} })).toEqual([]);
  });
});
