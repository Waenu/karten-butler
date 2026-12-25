import { tresorLesen, tresorSchreiben } from './db';
import { erzeugeTresor, oeffneTresor, type TresorDaten } from './tresor';

/**
 * Der Tresor während die App läuft: Der Schlüssel liegt nur im Arbeitsspeicher. Er verschwindet, wenn die App 2 Minuten im
 * Hintergrund war oder geschlossen wird. Das Passwort selbst wird nie gespeichert.
 */
export const HINTERGRUND_MS = 120_000;

type Dialog = { modus: 'einrichten' | 'entsperren'; fehler: string; laeuft: boolean };

class Sitzung {
  daten = $state<TresorDaten | null>(null);
  key = $state<CryptoKey | null>(null);
  dialog = $state<Dialog | null>(null);
  private wartende: ((r: { key: CryptoKey; id: string } | null) => void)[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private weg: number | null = null;

  get offen(): boolean {
    return this.key !== null;
  }

  async laden(): Promise<void> {
    this.daten = await tresorLesen();
  }

  /** Nach dem Einlesen einer Sicherung mit anderem Tresor: Schlüssel verwerfen, Daten neu lesen */
  async zuruecksetzen(): Promise<void> {
    this.key = null;
    await this.laden();
  }

  sperren(): void {
    this.key = null;
  }

  /** Setzt den Schlüssel nach «Passwort ändern» */
  setze(daten: TresorDaten, key: CryptoKey): void {
    this.daten = daten;
    this.key = key;
  }

  /** Beim Wechsel in den Hintergrund und zurück: nach 2 Minuten ist der Tresor wieder zu. */
  sichtbarkeit(sichtbar: boolean, jetzt = Date.now()): void {
    if (!sichtbar) {
      this.weg = jetzt;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.sperren(), HINTERGRUND_MS);
    } else {
      clearTimeout(this.timer);
      if (this.weg !== null && jetzt - this.weg >= HINTERGRUND_MS) this.sperren();
      this.weg = null;
    }
  }

  /**
   * Liefert den Schlüssel. Ist der Tresor zu, erscheint der Dialog (Einrichten beim allerersten Mal, sonst Passwort eingeben).
   * Abbrechen im Dialog gibt `null`.
   */
  holeSchluessel(): Promise<{ key: CryptoKey; id: string } | null> {
    if (this.key && this.daten) return Promise.resolve({ key: this.key, id: this.daten.id });
    return new Promise((auf) => {
      this.wartende.push(auf);
      if (!this.dialog) this.dialog = { modus: this.daten ? 'entsperren' : 'einrichten', fehler: '', laeuft: false };
    });
  }

  private fertig(r: { key: CryptoKey; id: string } | null): void {
    this.dialog = null;
    const w = this.wartende;
    this.wartende = [];
    for (const f of w) f(r);
  }

  abbrechen(): void {
    this.fertig(null);
  }

  async einrichten(pw: string, pw2: string, hinweis: string): Promise<void> {
    if (!this.dialog) return;
    if (pw !== pw2) {
      this.dialog.fehler = 'Die beiden Passwörter sind nicht gleich.';
      return;
    }
    this.dialog.laeuft = true;
    this.dialog.fehler = '';
    try {
      const { daten, key } = await erzeugeTresor(pw, hinweis);
      await tresorSchreiben(daten);
      this.daten = daten;
      this.key = key;
      this.fertig({ key, id: daten.id });
    } catch (e) {
      if (this.dialog) {
        this.dialog.fehler = e instanceof Error ? e.message : 'Der Tresor konnte nicht angelegt werden.';
        this.dialog.laeuft = false;
      }
    }
  }

  /** Prüft das alte Passwort (für «Passwort ändern») unabhängig vom Dialog */
  async pruefeAltes(pw: string): Promise<{ key: CryptoKey; id: string } | null> {
    if (!this.daten) return null;
    const key = await oeffneTresor(this.daten, pw);
    return key ? { key, id: this.daten.id } : null;
  }

  async entsperren(pw: string): Promise<void> {
    if (!this.dialog || !this.daten) return;
    this.dialog.laeuft = true;
    this.dialog.fehler = '';
    const key = await oeffneTresor(this.daten, pw);
    if (!this.dialog) return;
    if (!key) {
      this.dialog.fehler = 'Passwort falsch.';
      this.dialog.laeuft = false;
      return;
    }
    this.key = key;
    this.fertig({ key, id: this.daten.id });
  }
}

export const tresor = new Sitzung();
