import { toSVG } from 'bwip-js/browser';

export type CodeTyp = 'code128' | 'ean13' | 'ean8' | 'upca' | 'code39' | 'itf' | 'qr' | 'datamatrix' | 'pdf417' | 'aztec';

export interface CodeInfo {
  id: CodeTyp;
  name: string;
  /** Name des Codetyps in bwip-js */
  bcid: string;
  /** Nur Ziffern erlaubt (Leerzeichen und Bindestriche werden beim Speichern entfernt) */
  zahlen: boolean;
  /** Zweidimensionaler Code (Quadrat statt Strichreihe) */
  flaechig: boolean;
}

export const CODE_TYPEN: readonly CodeInfo[] = [
  { id: 'code128', name: 'Code 128', bcid: 'code128', zahlen: false, flaechig: false },
  { id: 'ean13', name: 'EAN-13', bcid: 'ean13', zahlen: true, flaechig: false },
  { id: 'ean8', name: 'EAN-8', bcid: 'ean8', zahlen: true, flaechig: false },
  { id: 'upca', name: 'UPC-A', bcid: 'upca', zahlen: true, flaechig: false },
  { id: 'code39', name: 'Code 39', bcid: 'code39', zahlen: false, flaechig: false },
  { id: 'itf', name: 'ITF (2 aus 5)', bcid: 'interleaved2of5', zahlen: true, flaechig: false },
  { id: 'qr', name: 'QR-Code', bcid: 'qrcode', zahlen: false, flaechig: true },
  { id: 'datamatrix', name: 'Data Matrix', bcid: 'datamatrix', zahlen: false, flaechig: true },
  { id: 'pdf417', name: 'PDF417', bcid: 'pdf417', zahlen: false, flaechig: true },
  { id: 'aztec', name: 'Aztec', bcid: 'azteccode', zahlen: false, flaechig: true },
];

export function typInfo(id: CodeTyp): CodeInfo {
  return CODE_TYPEN.find((t) => t.id === id) ?? CODE_TYPEN[0]!;
}

/** Schlägt einen Codetyp anhand der Nummer vor. Nur ein Vorschlag, der Benutzer kann ihn ändern. */
export function vorschlag(nummer: string): CodeTyp {
  const n = nummer.replace(/[\s-]/g, '');
  if (/^\d+$/.test(n)) {
    if (n.length === 13) return 'ean13';
    if (n.length === 8) return 'ean8';
    if (n.length === 12) return 'upca';
  }
  return 'code128';
}

/** Entfernt Randleerzeichen, bei reinen Zifferncodes auch Leerzeichen und Bindestriche in der Nummer. */
export function bereinige(typ: CodeTyp, nummer: string): string {
  const n = nummer.trim();
  return typInfo(typ).zahlen ? n.replace(/[\s-]/g, '') : n;
}

/** Prüfziffer für EAN-13, EAN-8 und UPC-A (GTIN): Gewichte 3 und 1 von rechts, ohne die Prüfziffer. */
export function gtinPruefzifferOk(n: string): boolean {
  if (!/^\d{8}$|^\d{12,14}$/.test(n)) return false;
  const stellen = n.split('').map(Number);
  const pruef = stellen.pop() as number;
  let summe = 0;
  for (let i = 0; i < stellen.length; i++) {
    const vonRechts = stellen.length - i; // 1 = Stelle direkt links der Prüfziffer
    summe += (stellen[i] as number) * (vonRechts % 2 === 1 ? 3 : 1);
  }
  return (10 - (summe % 10)) % 10 === pruef;
}

/** Gibt einen Fehlertext zurück, wenn Nummer und Codetyp nicht zusammenpassen, sonst null. */
export function pruefe(typ: CodeTyp, nummerRoh: string): string | null {
  const n = bereinige(typ, nummerRoh);
  const info = typInfo(typ);
  if (!n) return 'Nummer fehlt.';
  switch (typ) {
    case 'ean13':
      if (!/^\d{13}$/.test(n)) return 'EAN-13 braucht genau 13 Ziffern.';
      if (!gtinPruefzifferOk(n)) return 'Die Prüfziffer (letzte Ziffer) stimmt nicht. Nummer nochmals prüfen oder anderen Codetyp wählen.';
      return null;
    case 'ean8':
      if (!/^\d{8}$/.test(n)) return 'EAN-8 braucht genau 8 Ziffern.';
      if (!gtinPruefzifferOk(n)) return 'Die Prüfziffer (letzte Ziffer) stimmt nicht. Nummer nochmals prüfen oder anderen Codetyp wählen.';
      return null;
    case 'upca':
      if (!/^\d{12}$/.test(n)) return 'UPC-A braucht genau 12 Ziffern.';
      if (!gtinPruefzifferOk(n)) return 'Die Prüfziffer (letzte Ziffer) stimmt nicht. Nummer nochmals prüfen oder anderen Codetyp wählen.';
      return null;
    case 'itf':
      if (!/^\d+$/.test(n) || n.length % 2 !== 0) return 'ITF braucht eine gerade Anzahl Ziffern.';
      return null;
    case 'code39':
      if (!/^[A-Z0-9 .$/+%-]+$/.test(n)) return 'Code 39 erlaubt nur Grossbuchstaben, Ziffern und - . $ / + % und Leerzeichen.';
      return null;
    case 'code128':
      if (!/^[\x20-\x7e]+$/.test(n)) return 'Code 128 erlaubt hier nur Buchstaben, Ziffern und gängige Zeichen ohne Umlaute.';
      return null;
    default:
      try {
        zeichne(typ, n);
        return null;
      } catch {
        return `Diese Nummer lässt sich nicht als ${info.name} zeichnen.`;
      }
  }
}

/** Zeichnet den Code als SVG (weisser Hintergrund mit Ruhezone, skalierbar). Wirft einen Fehler bei ungültiger Nummer. */
export function zeichne(typ: CodeTyp, nummerRoh: string): string {
  const info = typInfo(typ);
  const text = bereinige(typ, nummerRoh);
  const svg = toSVG({
    bcid: info.bcid,
    text,
    scale: info.flaechig ? 6 : 3,
    ...(info.flaechig ? {} : { height: 22 }),
    ...(typ === 'qr' ? { eclevel: 'M' } : {}),
    includetext: false,
    paddingwidth: info.flaechig ? 12 : 14,
    paddingheight: info.flaechig ? 12 : 10,
    backgroundcolor: 'FFFFFF',
  });
  // Feste Breite/Höhe entfernen, damit sich der Code per CSS skalieren lässt (viewBox bleibt).
  return svg.replace(/(<svg[^>]*?)\swidth="[^"]*"/, '$1').replace(/(<svg[^>]*?)\sheight="[^"]*"/, '$1');
}
