import type { Karte } from './db';

/** Kleinschreibung ohne Akzente und Umlautpunkte, damit «kase» auch «Käse» findet. */
export function normalisiere(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

export function sortiere(karten: readonly Karte[]): Karte[] {
  return [...karten].sort((a, b) => a.name.localeCompare(b.name, 'de-CH', { sensitivity: 'base' }));
}

/** Filtert nach Name oder Notiz und sortiert nach Name. Ein leerer Suchbegriff liefert alle Karten. */
export function filtere(karten: readonly Karte[], begriff: string): Karte[] {
  const b = normalisiere(begriff.trim());
  const treffer = b ? karten.filter((k) => normalisiere(k.name).includes(b) || normalisiere(k.notiz).includes(b)) : karten;
  return sortiere(treffer);
}
