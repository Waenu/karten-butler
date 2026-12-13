import { describe, expect, it } from 'vitest';
import { bereinige, gtinPruefzifferOk, pruefe, vorschlag, zeichne } from './codes';

// Alle Nummern in den Tests sind erfunden bzw. allgemein bekannte Beispiel-Nummern.
describe('Prüfziffer', () => {
  it('erkennt gültige und ungültige EAN-13', () => {
    expect(gtinPruefzifferOk('4006381333931')).toBe(true); // bekannte Beispiel-EAN
    expect(gtinPruefzifferOk('4006381333932')).toBe(false);
  });
  it('erkennt EAN-8 und UPC-A', () => {
    expect(gtinPruefzifferOk('96385074')).toBe(true);
    expect(gtinPruefzifferOk('96385075')).toBe(false);
    expect(gtinPruefzifferOk('036000291452')).toBe(true);
    expect(gtinPruefzifferOk('036000291453')).toBe(false);
  });
  it('lehnt falsche Längen und Buchstaben ab', () => {
    expect(gtinPruefzifferOk('12345')).toBe(false);
    expect(gtinPruefzifferOk('40063813339AB')).toBe(false);
  });
});

describe('Vorschlag und Bereinigung', () => {
  it('schlägt den Typ nach Länge vor', () => {
    expect(vorschlag('4006381333931')).toBe('ean13');
    expect(vorschlag('96385074')).toBe('ean8');
    expect(vorschlag('036000291452')).toBe('upca');
    expect(vorschlag('ABC-123')).toBe('code128');
    expect(vorschlag('12345')).toBe('code128');
  });
  it('entfernt bei Zifferncodes Leerzeichen und Bindestriche', () => {
    expect(bereinige('ean13', ' 4006 3813-33931 ')).toBe('4006381333931');
    expect(bereinige('code128', ' AB 12 ')).toBe('AB 12');
  });
});

describe('Prüfung', () => {
  it('akzeptiert passende Nummern', () => {
    expect(pruefe('ean13', '4006381333931')).toBeNull();
    expect(pruefe('code128', 'Test-12345')).toBeNull();
    expect(pruefe('code39', 'ABC-123')).toBeNull();
    expect(pruefe('itf', '123456')).toBeNull();
    expect(pruefe('qr', 'https://example.com')).toBeNull();
    expect(pruefe('datamatrix', 'ABC123')).toBeNull();
    expect(pruefe('pdf417', 'ABC123')).toBeNull();
    expect(pruefe('aztec', 'ABC123')).toBeNull();
  });
  it('meldet Fehler verständlich', () => {
    expect(pruefe('ean13', '')).toMatch(/fehlt/);
    expect(pruefe('ean13', '123')).toMatch(/13 Ziffern/);
    expect(pruefe('ean13', '4006381333932')).toMatch(/Prüfziffer/);
    expect(pruefe('itf', '12345')).toMatch(/gerade/);
    expect(pruefe('code39', 'abc')).toMatch(/Grossbuchstaben/);
    expect(pruefe('code128', 'Käse')).toMatch(/Umlaute/);
  });
});

describe('Zeichnen', () => {
  it('liefert ein skalierbares SVG ohne feste Breite und Höhe', () => {
    const svg = zeichne('code128', 'Test-12345');
    expect(svg).toMatch(/^<svg/);
    expect(svg).toMatch(/viewBox=/);
    const wurzel = svg.slice(0, svg.indexOf('>'));
    expect(wurzel).not.toMatch(/\swidth=/);
    expect(wurzel).not.toMatch(/\sheight=/);
  });
  it('zeichnet jeden Typ ohne Fehler', () => {
    const beispiele: Array<[Parameters<typeof zeichne>[0], string]> = [
      ['code128', 'ABC-123'],
      ['ean13', '4006381333931'],
      ['ean8', '96385074'],
      ['upca', '036000291452'],
      ['code39', 'ABC-123'],
      ['itf', '123456'],
      ['qr', 'Hallo'],
      ['datamatrix', 'Hallo'],
      ['pdf417', 'Hallo'],
      ['aztec', 'Hallo'],
    ];
    for (const [typ, nummer] of beispiele) {
      expect(() => zeichne(typ, nummer), typ).not.toThrow();
    }
  });
});
