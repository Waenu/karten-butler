/**
 * Kartenarten (0.19.0.0): «Bankkarte» mit Zusatzfeldern (immer gesperrt, also verschlüsselt) und «Führerausweis» mit den Kategorien.
 * Die Bankdaten stehen nie im Klartext in der Datenbank, nur im Tresor-Block (siehe tresor.ts).
 */
export type KartenArt = 'bank' | 'fuehrer';
export const KARTENARTEN: readonly KartenArt[] = ['bank', 'fuehrer'];
export const istKartenArt = (x: unknown): x is KartenArt => x === 'bank' || x === 'fuehrer';

export interface Bankdaten {
  /** Name auf der Karte */
  inhaber: string;
  bank: string;
  /** Debit oder Kredit, leer = nicht gewählt */
  zahlart: 'debit' | 'kredit' | '';
  /** Ablaufdatum MM/JJ */
  ablauf: string;
  iban: string;
  /** Telefonnummer des Kartenservice (Sperrnummer) */
  service: string;
  cvc: string;
}
export const LEERE_BANKDATEN: Bankdaten = { inhaber: '', bank: '', zahlart: '', ablauf: '', iban: '', service: '', cvc: '' };

const kurz = (t: unknown, max: number): string =>
  // eslint-disable-next-line no-control-regex
  typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Bereinigt Bankdaten aus dem Formular oder einem entschlüsselten Block. Unbekanntes wird zu leer. */
export function bereinigeBankdaten(x: unknown): Bankdaten {
  const b = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  return {
    inhaber: kurz(b.inhaber, 60),
    bank: kurz(b.bank, 60),
    zahlart: b.zahlart === 'debit' || b.zahlart === 'kredit' ? b.zahlart : '',
    ablauf: kurz(b.ablauf, 5),
    iban: kurz(b.iban, 40).replace(/\s+/g, '').toUpperCase(),
    service: kurz(b.service, 30),
    cvc: kurz(b.cvc, 4).replace(/\s+/g, ''),
  };
}

/** Kartennummer: nur Ziffern, 12 bis 19 Stellen. Leere Nummer ist erlaubt (Fehler: null). */
export function pruefeKartennummer(n: string): string | null {
  const z = n.replace(/[\s-]/g, '');
  if (z === '') return null;
  if (!/^\d+$/.test(z)) return 'Die Kartennummer darf nur Ziffern enthalten.';
  if (z.length < 12 || z.length > 19) return 'Die Kartennummer hat 12 bis 19 Ziffern.';
  return null;
}
export const bereinigeKartennummer = (n: string): string => n.replace(/[\s-]/g, '');
/** Anzeige in Vierergruppen */
export const gruppiere = (n: string): string => n.replace(/(.{4})/g, '$1 ').trim();

/** IBAN-Prüfsumme nach ISO 7064 (Modulo 97) */
export function ibanOk(iban: string): boolean {
  const s = iban.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  const um = s.slice(4) + s.slice(0, 4);
  let rest = 0;
  for (const ch of um) {
    const v = ch >= 'A' ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) rest = (rest * 10 + Number(d)) % 97;
  }
  return rest === 1;
}

/** Fehlermeldung für die Zusatzfelder, oder null */
export function pruefeBankdaten(b: Bankdaten, jetzt = new Date()): string | null {
  if (b.ablauf !== '') {
    const m = /^(\d{2})\/(\d{2})$/.exec(b.ablauf);
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return 'Das Ablaufdatum muss so aussehen: MM/JJ, zum Beispiel 08/29.';
  }
  if (b.cvc !== '' && !/^\d{3,4}$/.test(b.cvc)) return 'Der CVC hat 3 oder 4 Ziffern.';
  if (b.iban !== '' && !ibanOk(b.iban)) return 'Die IBAN stimmt nicht (Prüfsumme). Bitte nochmals abtippen.';
  void jetzt;
  return null;
}

/** Ist die Karte abgelaufen? Gültig bis Ende des angegebenen Monats. */
export function abgelaufen(ablauf: string, jetzt = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(ablauf);
  if (!m) return false;
  const ende = new Date(2000 + Number(m[2]), Number(m[1]), 1);
  return jetzt >= ende;
}

export const ZAHLART_TEXT: Record<'debit' | 'kredit', { name: string; erklaerung: string }> = {
  debit: {
    name: 'Debitkarte',
    erklaerung: 'Der Betrag wird sofort (oder sehr kurz danach) von deinem Konto abgebucht. Du kannst nur ausgeben, was auf dem Konto liegt oder was der Kontokredit erlaubt. Beispiele: Maestro, V PAY, Debit Mastercard, Visa Debit, PostFinance Card.',
  },
  kredit: {
    name: 'Kreditkarte',
    erklaerung: 'Die Bank streckt dir den Betrag vor und stellt dir die Käufe gesammelt in einer Monatsrechnung. Es gibt eine Kreditlimite. Du bezahlst die Rechnung später (volle Rechnung ohne Zins, sonst mit Zins). Beispiele: Visa, Mastercard, American Express.',
  },
};

export interface Fuehrerkategorie {
  id: string;
  /** Stichwort: was man fahren darf */
  stichwort: string;
}
/** Kategorien des Schweizer Führerausweises, als kurze Stichworte zum Nachschlagen. Ohne Gewähr, verbindlich ist der Ausweis. */
export const FUEHRER_KATEGORIEN: readonly Fuehrerkategorie[] = [
  { id: 'M', stichwort: 'Motorfahrräder (Mofa, bis 30 km/h)' },
  { id: 'A1', stichwort: 'Leichte Motorräder bis 125 cm³ und 11 kW' },
  { id: 'A', stichwort: 'Motorräder, auch grosse und dreirädrige' },
  { id: 'B', stichwort: 'Personenwagen bis 3,5 t, höchstens 8 Sitzplätze plus Fahrer' },
  { id: 'BE', stichwort: 'Kategorie B mit schwerem Anhänger (über 750 kg)' },
  { id: 'C1', stichwort: 'Lastwagen über 3,5 t bis 7,5 t' },
  { id: 'C1E', stichwort: 'C1 mit schwerem Anhänger' },
  { id: 'C', stichwort: 'Lastwagen über 3,5 t' },
  { id: 'CE', stichwort: 'Lastwagen mit schwerem Anhänger (Lastzug)' },
  { id: 'D1', stichwort: 'Minibus mit 9 bis 16 Sitzplätzen, berufsmässiger Personentransport' },
  { id: 'D1E', stichwort: 'D1 mit schwerem Anhänger' },
  { id: 'D', stichwort: 'Busse mit mehr als 16 Sitzplätzen' },
  { id: 'DE', stichwort: 'Busse mit schwerem Anhänger' },
  { id: 'F', stichwort: 'Landwirtschaftliche und andere Motorfahrzeuge bis 45 km/h' },
  { id: 'G', stichwort: 'Landwirtschaftliche Traktoren und Fahrzeuge, langsam' },
];
export const FUEHRER_IDS: readonly string[] = FUEHRER_KATEGORIEN.map((k) => k.id);

/** Bereinigt die Auswahl: nur bekannte Kategorien, ohne Doppelte, in der Reihenfolge der Liste. */
export function bereinigeKategorien(x: unknown): string[] {
  const g = new Set(Array.isArray(x) ? x.filter((e): e is string => typeof e === 'string') : []);
  return FUEHRER_IDS.filter((id) => g.has(id));
}

/**
 * Kartenart, die zu einer Rubrik gehört (0.33.0.0), nach dem Namen der Rubrik.
 * Bank, Kredit, Zahlkarten: Bankkarte. Führerausweis: nur wenn die Rubrik so heisst (seit 0.37.0.0; vorher galt auch
 * «ID und Pass» als Führerausweis und hatte kein Nummernfeld). Alles andere: gewöhnliche Karte (leer).
 */
export function artFuerRubrik(name: string): KartenArt | '' {
  const n = name.toLowerCase();
  if (/kredit|debit|bank|zahl|visa|master|twint|postfinance/.test(n)) return 'bank';
  if (/führer|fuehrer|fahrausweis/.test(n)) return 'fuehrer';
  return '';
}

/** Ausweis-Rubriken: gewöhnliche Karte, der Führerausweis lässt sich dort aber wählen (0.37.0.0). */
export function fuehrerWaehlbar(name: string): boolean {
  return artFuerRubrik(name) === '' && /ausweis|\bid\b|\bpass\b|reisepass/.test(name.toLowerCase());
}
