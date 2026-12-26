/** Kachel-Symbole (0.32.0.0). Seit 0.35.0.0 lässt sich das Symbol einer Kachel von Hand wählen (`Rubrik.symbol`, Sicherung Format 9). */
export const KACHEL_SYMBOLE = ['karten', 'warenkorb', 'kreditkarte', 'ausweis', 'pass', 'krankenkasse', 'tanken', 'koffer', 'ticket', 'geschenk', 'schild', 'raster'] as const;
export type KachelSymbolName = (typeof KACHEL_SYMBOLE)[number];

export function istKachelSymbol(s: unknown): s is KachelSymbolName {
  return typeof s === 'string' && (KACHEL_SYMBOLE as readonly string[]).includes(s);
}
