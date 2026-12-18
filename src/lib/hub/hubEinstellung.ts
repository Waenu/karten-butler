import { TESTVERSION } from '../variante';

/**
 * Adresse und Schlüssel des Backup-Hubs. Sie liegen nur im Speicher dieses Geräts (localStorage),
 * nie in der Datenbank, nie im Backup, nie im Repo. Die Testversion hat eigene Schlüssel und sendet
 * unter einem eigenen Ordnernamen, denn alle Apps unter waenu.github.io teilen sich denselben localStorage.
 */
export const HUB_APP_NAME = TESTVERSION ? 'Karten Butler Test' : 'Karten Butler';
export const KEY_HUB = TESTVERSION ? 'kb-hub-test' : 'kb-hub';

export interface HubEinstellung {
  url: string;
  token: string;
}

const URL_MUSTER = /^https:\/\/script\.google\.com\/(?:a\/[A-Za-z0-9.-]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec$/;

/** Prüft die Adresse der Web-App. Gibt sie bereinigt zurück oder null. */
export function normalisiereHubUrl(roh: string): string | null {
  const s = roh.trim();
  return URL_MUSTER.test(s) ? s : null;
}

export function ladeHubEinstellung(): HubEinstellung | null {
  try {
    const j = JSON.parse(localStorage.getItem(KEY_HUB) ?? 'null');
    if (j && typeof j.url === 'string' && typeof j.token === 'string' && j.url && j.token) return { url: j.url, token: j.token };
  } catch {
    /* leer oder kaputt */
  }
  return null;
}

/** Wirft, wenn der Gerätespeicher nicht schreibbar ist (privates Fenster): Der Aufrufer meldet das. */
export function speichereHubEinstellung(e: HubEinstellung): void {
  localStorage.setItem(KEY_HUB, JSON.stringify({ url: e.url, token: e.token }));
}

export function loescheHubEinstellung(): void {
  try {
    localStorage.removeItem(KEY_HUB);
  } catch {
    /* nur Komfort */
  }
}
