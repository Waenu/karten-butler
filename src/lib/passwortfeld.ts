/** Hilfen für das Passwortfeld mit kurzer Anzeige des letzten Zeichens (PasswortFeld.svelte). */

export const PUNKT = '•';

/** Punkte für jedes Zeichen, ausser im Bereich `offen` (von inklusive, bis exklusive): dort steht das echte Zeichen. */
export function maskiere(wert: string, offen: { von: number; bis: number } | null): string {
  const z = [...wert];
  return z.map((c, i) => (offen && i >= offen.von && i < offen.bis ? c : PUNKT)).join('');
}

/**
 * Rechnet eine Änderung am angezeigten Text auf das echte Passwort um. `alt` ist die zuvor angezeigte Fassung, `neu` der Text im Feld
 * nach dem Tippen. Gemeinsamer Anfang und Ende bleiben, der geänderte Mittelteil ersetzt den entsprechenden Teil des Passworts.
 * Das Ergebnis enthält auch den Bereich der neu getippten Zeichen (zum kurzen Anzeigen).
 */
export function tippe(wert: string, alt: string, neu: string): { wert: string; neu: { von: number; bis: number } | null } {
  const a = [...alt];
  const n = [...neu];
  const w = [...wert];
  let pre = 0;
  while (pre < a.length && pre < n.length && a[pre] === n[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < n.length - pre && a[a.length - 1 - suf] === n[n.length - 1 - suf]) suf++;
  const eingefuegt = n.slice(pre, n.length - suf);
  const ergebnis = [...w.slice(0, pre), ...eingefuegt, ...w.slice(w.length - suf)];
  return { wert: ergebnis.join(''), neu: eingefuegt.length > 0 ? { von: pre, bis: pre + eingefuegt.length } : null };
}
