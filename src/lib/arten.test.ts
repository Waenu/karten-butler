import { describe, expect, it } from 'vitest';
import { abgelaufen, bereinigeBankdaten, bereinigeKartennummer, bereinigeKategorien, gruppiere, ibanOk, pruefeBankdaten, pruefeKartennummer } from './arten';

describe('Kartenarten', () => {
  it('IBAN-Prüfsumme (erfundene Testwerte aus der Norm)', () => {
    expect(ibanOk('GB82 WEST 1234 5698 7654 32')).toBe(true);
    expect(ibanOk('CH93 0076 2011 6238 5295 7')).toBe(true);
    expect(ibanOk('CH93 0076 2011 6238 5295 8')).toBe(false);
    expect(ibanOk('abc')).toBe(false);
  });
  it('Kartennummer', () => {
    expect(pruefeKartennummer('')).toBeNull();
    expect(pruefeKartennummer('5555 4444 3333 1111')).toBeNull();
    expect(pruefeKartennummer('1234')).toMatch(/12 bis 19/);
    expect(pruefeKartennummer('5555 4444 3333 11ab')).toMatch(/Ziffern/);
    expect(bereinigeKartennummer('5555 4444-3333 1111')).toBe('5555444433331111');
    expect(gruppiere('5555444433331111')).toBe('5555 4444 3333 1111');
  });
  it('Bankdaten bereinigen und prüfen', () => {
    const b = bereinigeBankdaten({ inhaber: ' Max  Muster ', iban: 'ch93 0076 2011 6238 5295 7', cvc: ' 123 ', zahlart: 'kredit', ablauf: '08/29', unbekannt: 1 });
    expect(b).toEqual({ inhaber: 'Max Muster', bank: '', zahlart: 'kredit', ablauf: '08/29', iban: 'CH9300762011623852957', service: '', cvc: '123' });
    expect(pruefeBankdaten(b)).toBeNull();
    expect(pruefeBankdaten({ ...b, ablauf: '13/29' })).toMatch(/MM\/JJ/);
    expect(pruefeBankdaten({ ...b, cvc: '12' })).toMatch(/CVC/);
    expect(pruefeBankdaten({ ...b, iban: 'CH9300762011623852958' })).toMatch(/IBAN/);
    expect(bereinigeBankdaten(null).zahlart).toBe('');
  });
  it('Ablauf: gültig bis Ende des Monats', () => {
    expect(abgelaufen('08/26', new Date(2026, 7, 31))).toBe(false);
    expect(abgelaufen('08/26', new Date(2026, 8, 1))).toBe(true);
    expect(abgelaufen('', new Date())).toBe(false);
  });
  it('Kategorien: nur bekannte, geordnet, ohne Doppelte', () => {
    expect(bereinigeKategorien(['D1E', 'B', 'X', 'B', 'A', 3, 'BE', 'D1'])).toEqual(['A', 'B', 'BE', 'D1', 'D1E']);
    expect(bereinigeKategorien(null)).toEqual([]);
  });
});

import { artFuerRubrik, fuehrerWaehlbar } from './arten';
describe('Kartenart nach Rubrik', () => {
  it('ordnet Namen der Art zu', () => {
    expect(artFuerRubrik('Kreditkarten')).toBe('bank');
    expect(artFuerRubrik('Bankkarten')).toBe('bank');
    expect(artFuerRubrik('Ausweise')).toBe('');
    expect(artFuerRubrik('ID und Pass')).toBe('');
    expect(artFuerRubrik('Fahrausweis')).toBe('fuehrer');
    expect(artFuerRubrik('Führerausweis')).toBe('fuehrer');
    expect(artFuerRubrik('Einkaufen')).toBe('');
    expect(artFuerRubrik('Krankenkasse')).toBe('');
  });
  it('bietet den Führerausweis in Ausweis-Rubriken zur Wahl an', () => {
    expect(['ID und Pass', 'Ausweise', 'Reisepass'].every(fuehrerWaehlbar)).toBe(true);
    expect(['Einkaufen', 'Kreditkarten', 'Führerausweis'].some(fuehrerWaehlbar)).toBe(false);
  });
});
