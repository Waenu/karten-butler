import { describe, expect, it } from 'vitest';
import { maskiere, tippe } from './passwortfeld';

describe('Passwortfeld', () => {
  it('maskiert alles ausser dem offenen Bereich', () => {
    expect(maskiere('abc', null)).toBe('•••');
    expect(maskiere('abc', { von: 2, bis: 3 })).toBe('••c');
    expect(maskiere('', null)).toBe('');
  });
  it('Tippen am Ende hängt an und zeigt das neue Zeichen', () => {
    const r = tippe('ab', '••', '••c');
    expect(r.wert).toBe('abc');
    expect(r.neu).toEqual({ von: 2, bis: 3 });
  });
  it('Löschen am Ende kürzt', () => {
    const r = tippe('abc', '•••', '••');
    expect(r.wert).toBe('ab');
    expect(r.neu).toBeNull();
  });
  it('Einfügen in der Mitte', () => {
    const r = tippe('abcd', '••••', '••X••');
    expect(r.wert).toBe('abXcd');
    expect(r.neu).toEqual({ von: 2, bis: 3 });
  });
  it('Ersetzen einer Auswahl und Einfügen mehrerer Zeichen', () => {
    expect(tippe('abcd', '••••', '•XYZ•').wert).toBe('aXYZd');
    expect(tippe('', '', 'geheim').wert).toBe('geheim');
  });
  it('Umlaute und Sonderzeichen bleiben erhalten', () => {
    expect(tippe('äö', '••', '••ß€').wert).toBe('äöß€');
  });
  it('mit offenem Zeichen bleibt die Zuordnung richtig', () => {
    // angezeigt ist «••c», getippt wird «d»
    const r = tippe('abc', '••c', '••cd');
    expect(r.wert).toBe('abcd');
  });
});
