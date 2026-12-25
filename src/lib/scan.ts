import type { CodeTyp } from './codes';

/**
 * Strichcode aus einem Kamerabild lesen. Bevorzugt der eingebaute `BarcodeDetector` des Browsers (schnell, wenn vorhanden),
 * sonst die Bibliothek ZXing (reines JavaScript, wird erst beim ersten Scannen nachgeladen und liegt für den Offlinebetrieb im Cache).
 */
export interface Treffer {
  nummer: string;
  typ: CodeTyp;
}
export type Leser = (bild: ImageData) => Promise<Treffer | null>;

const NATIV: Record<string, CodeTyp> = {
  code_128: 'code128',
  ean_13: 'ean13',
  ean_8: 'ean8',
  upc_a: 'upca',
  code_39: 'code39',
  itf: 'itf',
  qr_code: 'qr',
  data_matrix: 'datamatrix',
  pdf417: 'pdf417',
  aztec: 'aztec',
};

/** ZXing-Formatnamen (BarcodeFormat) auf unsere Codetypen */
export const ZXING: Record<string, CodeTyp> = {
  CODE_128: 'code128',
  EAN_13: 'ean13',
  EAN_8: 'ean8',
  UPC_A: 'upca',
  CODE_39: 'code39',
  ITF: 'itf',
  QR_CODE: 'qr',
  DATA_MATRIX: 'datamatrix',
  PDF_417: 'pdf417',
  AZTEC: 'aztec',
};

/** Wandelt eine Lesung in Nummer und Typ. Leere oder unbekannte Treffer ergeben `null`. */
export function zuTreffer(wert: string | undefined | null, format: string, tabelle: Record<string, CodeTyp>): Treffer | null {
  const typ = tabelle[format];
  const nummer = (wert ?? '').trim();
  return typ && nummer !== '' ? { nummer, typ } : null;
}

interface NativerDetektor {
  detect(bild: ImageBitmapSource): Promise<{ rawValue: string; format: string }[]>;
}
declare global {
  // eslint-disable-next-line no-var
  var BarcodeDetector: (new (opt?: { formats?: string[] }) => NativerDetektor) & { getSupportedFormats?: () => Promise<string[]> } | undefined;
}

export async function nativVorhanden(): Promise<boolean> {
  try {
    return typeof globalThis.BarcodeDetector === 'function' && ((await globalThis.BarcodeDetector.getSupportedFormats?.()) ?? []).length > 0;
  } catch {
    return false;
  }
}

export async function erzeugeLeser(erzwingeZxing = false): Promise<{ lies: Leser; art: 'nativ' | 'zxing' }> {
  if (!erzwingeZxing && (await nativVorhanden())) {
    const D = globalThis.BarcodeDetector!;
    const formate = ((await D.getSupportedFormats?.()) ?? []).filter((f) => f in NATIV);
    const det = new D({ formats: formate });
    return {
      art: 'nativ',
      lies: async (bild) => {
        const r = await det.detect(bild as unknown as ImageBitmapSource);
        for (const x of r) {
          const t = zuTreffer(x.rawValue, x.format, NATIV);
          if (t) return t;
        }
        return null;
      },
    };
  }
  const z = await import('@zxing/library');
  const hints = new Map<unknown, unknown>();
  hints.set(z.DecodeHintType.TRY_HARDER, true);
  hints.set(z.DecodeHintType.POSSIBLE_FORMATS, [
    z.BarcodeFormat.CODE_128,
    z.BarcodeFormat.EAN_13,
    z.BarcodeFormat.EAN_8,
    z.BarcodeFormat.UPC_A,
    z.BarcodeFormat.CODE_39,
    z.BarcodeFormat.ITF,
    z.BarcodeFormat.QR_CODE,
    z.BarcodeFormat.DATA_MATRIX,
    z.BarcodeFormat.PDF_417,
    z.BarcodeFormat.AZTEC,
  ]);
  const leser = new z.MultiFormatReader();
  leser.setHints(hints as Map<import('@zxing/library').DecodeHintType, unknown>);
  return {
    art: 'zxing',
    lies: async (bild) => {
      const lum = new z.RGBLuminanceSource(toGrau(bild), bild.width, bild.height);
      for (const quelle of [lum, lum.invert()]) {
        try {
          const r = leser.decode(new z.BinaryBitmap(new z.HybridBinarizer(quelle)));
          const t = zuTreffer(r.getText(), z.BarcodeFormat[r.getBarcodeFormat()] ?? '', ZXING);
          if (t) return t;
        } catch {
          // nichts gefunden: weiter
        }
      }
      return null;
    },
  };
}

/** RGBA in Graustufen (ZXing erwartet eine Luminanz je Pixel) */
export function toGrau(bild: ImageData): Uint8ClampedArray {
  const n = bild.width * bild.height;
  const g = new Uint8ClampedArray(n);
  const d = bild.data;
  for (let i = 0; i < n; i++) g[i] = (d[i * 4]! * 299 + d[i * 4 + 1]! * 587 + d[i * 4 + 2]! * 114) / 1000;
  return g;
}
