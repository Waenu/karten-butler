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
