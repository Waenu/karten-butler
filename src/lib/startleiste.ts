import { knopfAn } from './einstellungen';

/**
 * Die Knopfzeilen der Startseite (Vorlage: QuickButtons in Zeit Butler): acht Plätze in zwei Reihen zu vier. Jeder Platz hält einen
 * Knopf oder ist eine Lücke. Knöpfe lassen sich auf Plätze und Lücken ziehen. Das Layout steckt in einer Zahl (4 Bit je Platz,
 * 0 = Lücke), damit es wie die übrigen Einstellungen in der Meta-Tabelle liegt.
 */
export const PLAETZE = 8;
export const PRO_REIHE = 4;

/** Knöpfe der Startseite. Die Nummern sind gespeichert und dürfen sich nie ändern; neue bekommen die nächste Nummer. */
export const SL = { neu: 1, suche: 2, thema: 3, schrift: 4, spalten: 5, einstellungen: 6 } as const;
export type StartKnopf = (typeof SL)[keyof typeof SL];
export const LUECKE = 0;

/** Welche Knöpfe da sein sollen, in der Reihenfolge, in der sie ohne eigene Wahl auf die Plätze kommen. */
export function gewollt(maske: number, einstellungenImmer = false): StartKnopf[] {
  const liste: StartKnopf[] = [SL.neu];
  if (knopfAn(maske, 'suche')) liste.push(SL.suche);
  if (knopfAn(maske, 'thema')) liste.push(SL.thema);
  if (knopfAn(maske, 'schrift')) liste.push(SL.schrift);
  if (knopfAn(maske, 'spalten')) liste.push(SL.spalten);
  // Einstellungen nur auf Wunsch (oder wenn es keine Rubrik gibt, sonst käme man nicht mehr hin), dann am Ende der ersten Reihe.
  if (einstellungenImmer || knopfAn(maske, 'einstellungen')) liste.splice(Math.min(PRO_REIHE - 1, liste.length), 0, SL.einstellungen);
  return liste;
}

export function dekodiere(zahl: number | undefined): number[] {
  const slots = new Array<number>(PLAETZE).fill(LUECKE);
  if (typeof zahl !== 'number' || !Number.isFinite(zahl) || zahl < 0) return slots;
  let z = Math.floor(zahl);
  for (let i = 0; i < PLAETZE; i++) {
    slots[i] = z % 16;
    z = Math.floor(z / 16);
  }
  return slots;
}

export function kodiere(slots: readonly number[]): number {
  let z = 0;
  for (let i = PLAETZE - 1; i >= 0; i--) z = z * 16 + (slots[i] ?? LUECKE);
  return z;
}

/**
 * Die Plätze: Gespeichertes bleibt, was nicht mehr gewollt ist, wird zur Lücke, neue Knöpfe füllen die ersten Lücken.
 * Ohne gespeichertes Layout kommen alle der Reihe nach auf die Plätze.
 */
export function plaetze(maske: number, gespeichert: number | undefined, einstellungenImmer = false): number[] {
  return plaetzeAus(gewollt(maske, einstellungenImmer), gespeichert);
}

/** Wie `plaetze`, aber mit beliebiger Liste gewollter Knöpfe (Knopfleiste in den Rubriken, 0.35.0.0). */
export function plaetzeAus(gewolltListe: readonly number[], gespeichert: number | undefined): number[] {
  const offen: number[] = [...gewolltListe].slice(0, PLAETZE);
  const slots = gespeichert === undefined ? new Array<number>(PLAETZE).fill(LUECKE) : dekodiere(gespeichert);
  for (let i = 0; i < PLAETZE; i++) {
    const was = slots[i] as number;
    if (was === LUECKE) continue;
    const k = offen.indexOf(was);
    if (k < 0 || slots.indexOf(was) !== i) slots[i] = LUECKE;
    else offen.splice(k, 1);
  }
  for (let i = 0; i < PLAETZE && offen.length > 0; i++) if (slots[i] === LUECKE) slots[i] = offen.shift() as number;
  return slots;
}

/** Legt den Knopf von Platz `von` auf Platz `nach`. Ein anderer Knopf dort wandert auf den freien Platz (Tausch). */
export function verschiebe(slots: readonly number[], von: number, nach: number): number[] {
  const neu = [...slots];
  if (von < 0 || nach < 0 || von >= PLAETZE || nach >= PLAETZE || von === nach) return neu;
  const hier = neu[von] as number;
  neu[von] = neu[nach] as number;
  neu[nach] = hier;
  return neu;
}

/** Eine Reihe genügt, solange nichts auf den Plätzen 5 bis 8 liegt (Höhe 56), sonst zwei Reihen (Höhe 44). */
export function reihen(slots: readonly number[]): 1 | 2 {
  return slots.slice(PRO_REIHE).some((s) => s !== LUECKE) ? 2 : 1;
}

/** Wie viele Reihen Kacheln auf eine Seite passen, bei gegebener Höhe und Kachelseite (Abstand 12, Seitenrand 6 oben und unten). */
export function reihenProSeite(hoehe: number, seite: number): number {
  if (!(hoehe > 0) || !(seite > 0)) return 3;
  return Math.max(1, Math.floor(hoehe / (seite + 12)));
}
