import { describe, expect, it } from 'vitest';
import { ZXING, toGrau, zuTreffer } from './scan';

describe('scan', () => {
  it('wandelt Lesungen in Nummer und Typ', () => {
    expect(zuTreffer(' 4006381333931 ', 'EAN_13', ZXING)).toEqual({ nummer: '4006381333931', typ: 'ean13' });
    expect(zuTreffer('ABC-1', 'CODE_128', ZXING)).toEqual({ nummer: 'ABC-1', typ: 'code128' });
    expect(zuTreffer('', 'EAN_13', ZXING)).toBeNull();
    expect(zuTreffer('123', 'UNBEKANNT', ZXING)).toBeNull();
    expect(zuTreffer(undefined, 'QR_CODE', ZXING)).toBeNull();
  });
  it('Graustufen aus RGBA', () => {
    const d = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
    const g = toGrau({ data: d, width: 2, height: 1 } as ImageData);
    expect(g[0]).toBe(255);
    expect(g[1]).toBe(0);
  });
});
