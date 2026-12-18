import { hubPing, hubPush, HubFehler, type HubVerbindung } from './hubClient';
import { HUB_APP_NAME, type HubEinstellung } from './hubEinstellung';
import { BACKUP_SCHEMA } from '../backup';
import type { Karte } from '../db';

export const verbindung = (e: HubEinstellung): HubVerbindung => ({ url: e.url, token: e.token, app: HUB_APP_NAME });

/** Zahl der Karten ohne gelöschte: damit erkennt das Hub einen Einbruch der Daten. */
export const zaehleKarten = (karten: readonly Karte[]): number => karten.filter((k) => k.geloescht === null).length;

export type HubErgebnis =
  | { art: 'gesichert'; unveraendert: boolean }
  | { art: 'verdaechtig'; grund: string }
  | { art: 'fehler'; code: string; text: string };

/** Verständlicher Grund, warum nicht gesichert wurde. */
export function fehlerText(e: unknown): { code: string; text: string } {
  if (e instanceof HubFehler) {
    switch (e.code) {
      case 'network':
        return { code: e.code, text: e.message === 'Zeitüberschreitung' ? 'Das Hub hat nicht rechtzeitig geantwortet.' : 'Keine Verbindung zum Hub (Internet?).' };
      case 'auth':
        return { code: e.code, text: 'Der Hub-Schlüssel stimmt nicht.' };
      case 'app':
        return { code: e.code, text: `Das Hub kennt den App-Namen «${HUB_APP_NAME}» nicht (Ordner im Drive fehlt?).` };
      case 'too_large':
        return { code: e.code, text: 'Das Backup ist grösser als 10 MB, das Hub nimmt es nicht an.' };
      case 'checksum':
        return { code: e.code, text: 'Die Prüfsumme stimmte nicht, bitte nochmals versuchen.' };
      case 'antwort':
        return { code: e.code, text: 'Die Antwort des Hubs war nicht lesbar. Meist steht der Zugriff der Bereitstellung nicht auf «Jeder».' };
      default:
        return { code: e.code, text: `Das Hub meldet einen Fehler (${e.code}).` };
    }
  }
  return { code: 'unbekannt', text: e instanceof Error ? e.message : String(e) };
}

/**
 * Schickt den fertig verschlüsselten Backup-Text (derselbe wie in der Datei) ans Hub. Nur auf Knopfdruck.
 * Wirft nie: Der Ausgang kommt als Ergebnis zurück.
 */
export async function sendeAnHub(
  text: string,
  anzahlKarten: number,
  e: HubEinstellung,
  version: string,
  opt: { force?: boolean } = {},
): Promise<HubErgebnis> {
  try {
    const a = await hubPush(verbindung(e), { payload: text, itemCount: anzahlKarten, appVersion: version, schema: BACKUP_SCHEMA, force: opt.force });
    if (a.status === 'quarantined') {
      return { art: 'verdaechtig', grund: a.reason ?? 'Der Stand sieht verdächtig aus (viel weniger Karten als vorher).' };
    }
    return { art: 'gesichert', unveraendert: a.status === 'unchanged' };
  } catch (err) {
    return { art: 'fehler', ...fehlerText(err) };
  }
}

/** Prüft Adresse und Schlüssel (ein ping), ohne Daten zu senden. */
export async function pruefeVerbindung(e: HubEinstellung): Promise<{ ok: true; version: string } | { ok: false; text: string }> {
  try {
    const p = await hubPing(verbindung(e));
    return { ok: true, version: p.version };
  } catch (err) {
    return { ok: false, text: fehlerText(err).text };
  }
}
