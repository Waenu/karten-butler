import { VORSCHAU_STUFEN } from './sicherheitEinst';
/**
 * Fotos der Karten (0.10.0.0): Das Bild wird auf dem Handy verkleinert (längste Seite höchstens 2400 Punkte, JPEG; das spätere Kartenfoto im Editor ist 1011 × 638 Punkte gross) und als
 * Daten-Adresse in der Karte gespeichert. Es verlässt das Handy nur in der verschlüsselten Sicherungsdatei.
 */
export const FOTO_MAX = 2400;
export const FOTO_QUALITAET = 0.78;

/** Zielgrösse: Seitenverhältnis bleibt, nie grösser als das Original. */
export function zielGroesse(breite: number, hoehe: number, max = FOTO_MAX): { breite: number; hoehe: number } {
  if (!(breite > 0) || !(hoehe > 0)) return { breite: 1, hoehe: 1 };
  const faktor = Math.min(1, max / Math.max(breite, hoehe));
  return { breite: Math.max(1, Math.round(breite * faktor)), hoehe: Math.max(1, Math.round(hoehe * faktor)) };
}

/** Verkleinert eine Bilddatei zu einem JPEG als Daten-Adresse. Wirft einen Fehler mit lesbarem Text. */
export async function verkleinere(datei: Blob): Promise<string> {
  let bild: ImageBitmap;
  try {
    bild = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Das Bild konnte nicht gelesen werden.');
  }
  try {
    const { breite, hoehe } = zielGroesse(bild.width, bild.height);
    const leinwand = document.createElement('canvas');
    leinwand.width = breite;
    leinwand.height = hoehe;
    const z = leinwand.getContext('2d');
    if (!z) throw new Error('Das Bild konnte nicht verkleinert werden.');
    z.fillStyle = '#fff';
    z.fillRect(0, 0, breite, hoehe);
    z.drawImage(bild, 0, 0, breite, hoehe);
    const url = leinwand.toDataURL('image/jpeg', FOTO_QUALITAET);
    if (!url.startsWith('data:image/jpeg;base64,')) throw new Error('Das Bild konnte nicht verkleinert werden.');
    return url;
  } finally {
    bild.close();
  }
}

// ---- Bankkartenformat und Anpassung (0.12.0.0) ----

/** ISO/IEC 7810 ID-1: Bankkarte, Mastercard, Ausweis-Karten (85,60 x 53,98 mm) */
export const KARTE_BREITE_MM = 85.6;
export const KARTE_HOEHE_MM = 53.98;
export const KARTE_VERHAELTNIS = KARTE_BREITE_MM / KARTE_HOEHE_MM;
/** Gespeicherte Grösse eines Kartenfotos: etwa 300 Punkte pro Zoll */
export const AUSGABE_B = 1011;
export const AUSGABE_H = Math.round(AUSGABE_B / KARTE_VERHAELTNIS);

/**
 * Wie ein Bild im Kartenrahmen liegt. `zoom` 1 = das Bild füllt den Rahmen gerade (wie «cover»), `drehung` in Grad
 * (positiv = im Uhrzeigersinn), `x` und `y` verschieben die Mitte als Bruchteil der Rahmenbreite und -höhe.
 */
export interface Anpassung {
  zoom: number;
  drehung: number;
  x: number;
  y: number;
  /**
   * Trapezkorrektur senkrecht in ganzen Prozent (-40 bis 40): Bei plus ist die obere Kante der Karte im Bild kürzer als die untere
   * (Aufnahme von unten) und wird auf volle Breite gestreckt, bei minus umgekehrt.
   */
  trapezV: number;
  /** Trapezkorrektur waagrecht in ganzen Prozent: Bei plus ist die linke Kante kürzer als die rechte */
  trapezH: number;
}
export const GRUNDLAGE: Anpassung = { zoom: 1, drehung: 0, x: 0, y: 0, trapezV: 0, trapezH: 0 };
export const TRAPEZ_MAX = 40;
export const ZOOM_MIN = 0.2;
export const ZOOM_MAX = 6;

const rund = (n: number, stellen: number) => Math.round(n * 10 ** stellen) / 10 ** stellen;

/** Hält die Werte in den erlaubten Grenzen (Zoom in ganzen Prozent, Drehung in ganzen Grad, kein Wegschieben aus dem Bild). */
export function begrenze(a: Anpassung): Anpassung {
  let d = ((a.drehung + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return {
    zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, rund(a.zoom, 2))),
    drehung: rund(d, 1),
    x: Math.min(1, Math.max(-1, rund(a.x, 4))),
    y: Math.min(1, Math.max(-1, rund(a.y, 4))),
    trapezV: Math.min(TRAPEZ_MAX, Math.max(-TRAPEZ_MAX, Math.round(a.trapezV))),
    trapezH: Math.min(TRAPEZ_MAX, Math.max(-TRAPEZ_MAX, Math.round(a.trapezH))),
  };
}

/** Massstab, bei dem ein Bild den Rahmen gerade füllt */
export const fuellMass = (bildB: number, bildH: number, rahmenB: number, rahmenH: number): number => Math.max(rahmenB / bildB, rahmenH / bildH);

/** Zeichnet das Bild so, wie die Anpassung es im Rahmen zeigt (gleiche Rechnung für Vorschau und Speichern). */
export function zeichneAngepasst(
  z: CanvasRenderingContext2D,
  bild: CanvasImageSource,
  bildB: number,
  bildH: number,
  rahmenB: number,
  rahmenH: number,
  a: Anpassung,
): void {
  const s = fuellMass(bildB, bildH, rahmenB, rahmenH) * a.zoom;
  z.save();
  z.translate(rahmenB / 2 + a.x * rahmenB, rahmenH / 2 + a.y * rahmenH);
  z.rotate((a.drehung * Math.PI) / 180);
  z.scale(s, s);
  z.drawImage(bild, -bildB / 2, -bildH / 2, bildB, bildH);
  z.restore();
}

/** Erzeugt das Kartenfoto (Bankkartenformat, JPEG) aus einem Bild und seiner Anpassung. */
export function erzeugeKartenfoto(bild: HTMLImageElement, a: Anpassung): string {
  const leinwand = document.createElement('canvas');
  leinwand.width = AUSGABE_B;
  leinwand.height = AUSGABE_H;
  const z = leinwand.getContext('2d');
  if (!z) throw new Error('Das Bild konnte nicht verarbeitet werden.');
  z.fillStyle = '#fff';
  z.fillRect(0, 0, AUSGABE_B, AUSGABE_H);
  const b = begrenze(a);
  zeichneAngepasst(z, bild, bild.naturalWidth, bild.naturalHeight, AUSGABE_B, AUSGABE_H, b);
  if (b.trapezV !== 0 || b.trapezH !== 0) {
    const quelle = z.getImageData(0, 0, AUSGABE_B, AUSGABE_H);
    const ziel = z.createImageData(AUSGABE_B, AUSGABE_H);
    entzerre(quelle.data, AUSGABE_B, AUSGABE_H, ziel.data, AUSGABE_B, AUSGABE_H, trapezEcken(b.trapezV, b.trapezH));
    z.putImageData(ziel, 0, 0);
  }
  const url = leinwand.toDataURL('image/jpeg', 0.85);
  if (!url.startsWith('data:image/jpeg;base64,')) throw new Error('Das Bild konnte nicht verarbeitet werden.');
  return url;
}

/**
 * Berechnet die Anpassung, bei der eine erkannte Karte den Rahmen füllt: lange Seite waagrecht, Mitte im Rahmen.
 * `erkannt` ist in Bildpunkten des Originals (nicht der verkleinerten Suchfassung).
 */
export function passeEin(
  erkannt: { cx: number; cy: number; laenge: number; breite: number; winkel: number },
  bildB: number,
  bildH: number,
  rahmenB: number,
  rahmenH: number,
): Anpassung {
  const grund = fuellMass(bildB, bildH, rahmenB, rahmenH);
  // Lange Seite auf die Rahmenbreite, kurze auf die Rahmenhöhe: die grössere Vergrösserung, damit der Rahmen voll ist
  const s = Math.max(rahmenB / erkannt.laenge, rahmenH / erkannt.breite);
  const drehung = -erkannt.winkel;
  const r = (drehung * Math.PI) / 180;
  const vx = (erkannt.cx - bildB / 2) * s;
  const vy = (erkannt.cy - bildH / 2) * s;
  // Verschiebung, damit die Kartenmitte nach der Drehung in der Rahmenmitte liegt
  const tx = -(vx * Math.cos(r) - vy * Math.sin(r));
  const ty = -(vx * Math.sin(r) + vy * Math.cos(r));
  return begrenze({ ...GRUNDLAGE, zoom: s / grund, drehung, x: tx / rahmenB, y: ty / rahmenH });
}

// ---- Trapezkorrektur (Perspektive) ----

export type Ecke = readonly [number, number];
/** Die vier Ecken (links oben, rechts oben, rechts unten, links unten) des Bildausschnitts, der auf den ganzen Rahmen gestreckt wird. Einheitsquadrat. */
export function trapezEcken(trapezV: number, trapezH: number): [Ecke, Ecke, Ecke, Ecke] {
  const t = trapezV / 100;
  const k = trapezH / 100;
  const oben = Math.max(t, 0) / 2;
  const unten = Math.max(-t, 0) / 2;
  const links = Math.max(k, 0) / 2;
  const rechts = Math.max(-k, 0) / 2;
  return [
    [oben, links],
    [1 - oben, rechts],
    [1 - unten, 1 - rechts],
    [unten, 1 - links],
  ];
}

/** Abbildung vom Einheitsquadrat auf ein Viereck (projektiv). Liefert die Quellstelle zu (u, v) im Quadrat. */
export function quadAbbildung(e: readonly [Ecke, Ecke, Ecke, Ecke]): (u: number, v: number) => [number, number] {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = e;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;
  let g = 0;
  let h = 0;
  if (Math.abs(dx3) > 1e-12 || Math.abs(dy3) > 1e-12) {
    const nenner = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / nenner;
    h = (dx1 * dy3 - dx3 * dy1) / nenner;
  }
  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + h * x3;
  const d = y1 - y0 + g * y1;
  const ee = y3 - y0 + h * y3;
  return (u, v) => {
    const w = g * u + h * v + 1;
    return [(a * u + b * v + x0) / w, (d * u + ee * v + y0) / w];
  };
}

/** Streckt das Viereck `ecken` der Quelle (RGBA, qb x qh) auf das ganze Ziel (RGBA, zb x zh), mit weicher Zwischenstufe. */
export function entzerre(
  quelle: ArrayLike<number>,
  qb: number,
  qh: number,
  ziel: Uint8ClampedArray,
  zb: number,
  zh: number,
  ecken: readonly [Ecke, Ecke, Ecke, Ecke],
): void {
  const abb = quadAbbildung(ecken);
  for (let y = 0; y < zh; y++) {
    for (let x = 0; x < zb; x++) {
      const [sx, sy] = abb((x + 0.5) / zb, (y + 0.5) / zh);
      const fx = Math.min(qb - 1, Math.max(0, sx * qb - 0.5));
      const fy = Math.min(qh - 1, Math.max(0, sy * qh - 0.5));
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const x1 = Math.min(qb - 1, x0 + 1);
      const y1 = Math.min(qh - 1, y0 + 1);
      const ax = fx - x0;
      const ay = fy - y0;
      const o = (y * zb + x) * 4;
      for (let c = 0; c < 4; c++) {
        const v00 = quelle[(y0 * qb + x0) * 4 + c]!;
        const v10 = quelle[(y0 * qb + x1) * 4 + c]!;
        const v01 = quelle[(y1 * qb + x0) * 4 + c]!;
        const v11 = quelle[(y1 * qb + x1) * 4 + c]!;
        ziel[o + c] = (v00 * (1 - ax) + v10 * ax) * (1 - ay) + (v01 * (1 - ax) + v11 * ax) * ay;
      }
    }
  }
}

/** Grösse des Vorschaubilds gesperrter Karten: siehe `VORSCHAU_STUFEN` (Stufe 0 = 24 x 15, wie seit 0.24.0.0). */
const MAX_VORSCHAU_ZEICHEN = 3900;

/**
 * Rechnet ein Kartenfoto zu einem kleinen JPEG herunter (0.24.0.0, Stufen ab 0.31.0.0). Passt es nicht unter die Grenze der Sicherung
 * (4000 Zeichen), wird die Qualität gesenkt, dann die nächstkleinere Stufe genommen. Ohne Browser (Tests) oder bei einem Fehler: undefined.
 */
export async function erzeugeVorschau(url: string, stufe = 0): Promise<string | undefined> {
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') return undefined;
  try {
    const blob = await (await fetch(url)).blob();
    const bild = await createImageBitmap(blob);
    try {
      for (let st = Math.min(stufe, VORSCHAU_STUFEN.length - 1); st >= 0; st--) {
        const { b, h } = VORSCHAU_STUFEN[st]!;
        const c = document.createElement('canvas');
        c.width = b;
        c.height = h;
        const z = c.getContext('2d');
        if (!z) return undefined;
        z.imageSmoothingQuality = 'high';
        // Ausschnitt im Kartenformat, damit nichts verzerrt wird
        const ziel = b / h;
        let sw = bild.width;
        let sh = bild.height;
        if (sw / sh > ziel) sw = sh * ziel;
        else sh = sw / ziel;
        z.drawImage(bild, (bild.width - sw) / 2, (bild.height - sh) / 2, sw, sh, 0, 0, b, h);
        for (const q of [0.6, 0.45, 0.3]) {
          const u = c.toDataURL('image/jpeg', q);
          if (u.startsWith('data:image/jpeg;base64,') && u.length <= MAX_VORSCHAU_ZEICHEN) return u;
        }
      }
      return undefined;
    } finally {
      bild.close();
    }
  } catch {
    return undefined;
  }
}
