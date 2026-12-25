import { describe, expect, it } from 'vitest';
import { STANDARD_NAME, START_ALLE, START_KACHELN, bereinigeName, ladeName, ladeStart, naechsterStart, speichereName, speichereStart } from './geraet';

const speicher = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('Name im Kopf', () => {
  it('ohne Eintrag gilt der Standard', () => expect(ladeName(speicher())).toBe(STANDARD_NAME));
  it('speichert und liest zurück', () => {
    const s = speicher();
    speichereName('  Silvans  ', s);
    expect(ladeName(s)).toBe('Silvans');
  });
  it('ein leerer Name bleibt leer (Zeile ausgeblendet)', () => {
    const s = speicher();
    speichereName('   ', s);
    expect(ladeName(s)).toBe('');
  });
  it('kürzt zu lange Namen und entfernt Steuerzeichen', () => {
    expect(bereinigeName('a'.repeat(80))).toHaveLength(30);
    expect(bereinigeName('A\nB\tC')).toBe('A B C');
  });
  it('ohne Speicher gilt der Standard', () => expect(ladeName(null)).toBe(STANDARD_NAME));
});

describe('Startoption', () => {
  it('Standard sind die Kacheln', () => expect(ladeStart(speicher())).toBe(START_KACHELN));
  it('speichert alle Karten und Rubrik-Kennungen', () => {
    const s = speicher();
    speichereStart(START_ALLE, s);
    expect(ladeStart(s)).toBe(START_ALLE);
    speichereStart('rubrik-kreditkarten', s);
    expect(ladeStart(s)).toBe('rubrik-kreditkarten');
  });
  it('wechselt der Reihe nach und beginnt von vorn', () => {
    const ids = ['rubrik-a', 'rubrik-b'];
    expect(naechsterStart(START_KACHELN, ids)).toBe(START_ALLE);
    expect(naechsterStart(START_ALLE, ids)).toBe('rubrik-a');
    expect(naechsterStart('rubrik-a', ids)).toBe('rubrik-b');
    expect(naechsterStart('rubrik-b', ids)).toBe(START_KACHELN);
  });
  it('eine unbekannte (gelöschte) Rubrik springt auf alle Karten', () => {
    expect(naechsterStart('rubrik-weg', ['rubrik-a'])).toBe(START_KACHELN);
  });
});

import { PXMM_STANDARD, bereinigePxMm, ladePxMm, speicherePxMm } from './geraet';
describe('Echte Grösse', () => {
  it('speichert, begrenzt und fällt bei Unsinn auf den Standard zurück', () => {
    const m = new Map<string, string>();
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    expect(ladePxMm(s)).toBe(PXMM_STANDARD);
    speicherePxMm(6.25, s);
    expect(ladePxMm(s)).toBe(6.25);
    expect(bereinigePxMm('abc')).toBe(PXMM_STANDARD);
    expect(bereinigePxMm(100)).toBe(PXMM_STANDARD);
    expect(bereinigePxMm(0)).toBe(PXMM_STANDARD);
  });
});
