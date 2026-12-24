/**
 * Fotos der Karten (0.10.0.0): Das Bild wird auf dem Handy verkleinert (längste Seite höchstens 1200 Punkte, JPEG) und als
 * Daten-Adresse in der Karte gespeichert. Es verlässt das Handy nur in der verschlüsselten Sicherungsdatei.
 */
export const FOTO_MAX = 1200;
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
}
export const GRUNDLAGE: Anpassung = { zoom: 1, drehung: 0, x: 0, y: 0 };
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
  zeichneAngepasst(z, bild, bild.naturalWidth, bild.naturalHeight, AUSGABE_B, AUSGABE_H, begrenze(a));
  const url = leinwand.toDataURL('image/jpeg', 0.85);
  if (!url.startsWith('data:image/jpeg;base64,')) throw new Error('Das Bild konnte nicht verarbeitet werden.');
  return url;
}
