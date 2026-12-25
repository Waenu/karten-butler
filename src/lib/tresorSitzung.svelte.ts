import { tresorLesen, tresorSchreiben } from './db';
import { komfortAus, komfortEinrichten, komfortGilt, komfortOeffnen, webauthnDa } from './komfort';
import { KOMFORT_AUTO_SICHTBAR, KOMFORT_SICHTBAR, SICHERHEIT_OPTIONEN_SICHTBAR } from './variante';
import { ladeKomfortSofort } from './sicherheitEinst';
import { ladeKomfortNichtMehr, speichereKomfortNichtMehr } from './geraet';
import { erzeugeTresor, oeffneTresor, type TresorDaten } from './tresor';

/**
 * Der Tresor während die App läuft: Der Schlüssel liegt nur im Arbeitsspeicher. Er verschwindet, wenn die App 2 Minuten im
 * Hintergrund war oder geschlossen wird. Das Passwort selbst wird nie gespeichert.
 */
export const HINTERGRUND_MS = 120_000;

type Dialog = { modus: 'einrichten' | 'entsperren' | 'komfortfrage'; fehler: string; laeuft: boolean };

class Sitzung {
  daten = $state<TresorDaten | null>(null);
  key = $state<CryptoKey | null>(null);
  dialog = $state<Dialog | null>(null);
  /** Komfort-Entsperren mit der Handy-Sperre ist für diesen Tresor eingeschaltet */
  komfort = $state(false);
  private wartende: ((r: { key: CryptoKey; id: string } | null) => void)[] = [];
  /** Ergebnis, das nach der Frage «Handy-Sperre einschalten?» weitergegeben wird */
  private offen2: { key: CryptoKey; id: string } | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private weg: number | null = null;

  /** Die Frage «Handy-Sperre einschalten?» ist offen (bewusst kein $state: die Bereinigung in App.svelte liest es beim Umschalten) */
  get fragt(): boolean {
    return this.offen2 !== null;
  }

  get offen(): boolean {
    return this.key !== null;
  }

  async laden(): Promise<void> {
    this.daten = await tresorLesen();
    this.komfort = KOMFORT_SICHTBAR && (await komfortGilt(this.daten));
  }

  /** Schaltet das Komfort-Entsperren ein (Tresor muss offen sein) oder aus. Gibt eine Fehlermeldung oder null. */
  async schalteKomfort(an: boolean): Promise<string | null> {
    try {
      if (!an) {
        await komfortAus();
        this.komfort = false;
        // Wer es selbst ausschaltet, will nicht gleich wieder gefragt werden
        if (KOMFORT_AUTO_SICHTBAR) speichereKomfortNichtMehr(true);
        return null;
      }
      if (KOMFORT_AUTO_SICHTBAR) speichereKomfortNichtMehr(false);
      if (!this.daten || !this.key) return 'Der Tresor muss offen sein. Öffne zuerst eine gesperrte Karte.';
      await komfortEinrichten(this.daten, this.key);
      this.komfort = true;
      return null;
    } catch (e) {
      return e instanceof DOMException && e.name === 'NotAllowedError' ? 'Die Handy-Sperre wurde nicht bestätigt. Nichts eingeschaltet.' : e instanceof Error ? e.message : 'Das Einschalten ist fehlgeschlagen.';
    }
  }

  /** Entsperren mit der Handy-Sperre aus dem Dialog */
  async komfortEntsperren(): Promise<void> {
    if (!this.dialog || !this.daten) return;
    this.dialog.laeuft = true;
    this.dialog.fehler = '';
    const key = await komfortOeffnen(this.daten);
    if (!this.dialog) return;
    if (!key) {
      this.dialog.fehler = 'Handy-Sperre nicht bestätigt. Du kannst das Passwort eintippen.';
      this.dialog.laeuft = false;
      return;
    }
    this.key = key;
    this.fertig({ key, id: this.daten.id });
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
      if (!this.dialog) {
        this.dialog = { modus: this.daten ? 'entsperren' : 'einrichten', fehler: '', laeuft: false };
        // Mit Handy-Sperre gleich fragen, das Passwort bleibt darunter als Ausweg
        if (KOMFORT_AUTO_SICHTBAR && this.daten && this.komfort && (!SICHERHEIT_OPTIONEN_SICHTBAR || ladeKomfortSofort())) void this.komfortEntsperren();
      }
    });
  }

  private fertig(r: { key: CryptoKey; id: string } | null): void {
    this.dialog = null;
    const w = this.wartende;
    this.wartende = [];
    for (const f of w) f(r);
  }

  abbrechen(): void {
    // In der Frage «Handy-Sperre einschalten?» ist der Tresor schon offen: Abbrechen heisst «später»
    if (this.fragt) {
      this.komfortSpaeter();
      return;
    }
    this.fertig(null);
  }

  /** Nach dem Öffnen mit Passwort: Handy-Sperre anbieten, falls möglich und nicht abgelehnt */
  private bieteKomfortAn(r: { key: CryptoKey; id: string }): void {
    if (KOMFORT_AUTO_SICHTBAR && KOMFORT_SICHTBAR && !this.komfort && webauthnDa() && !ladeKomfortNichtMehr()) {
      this.offen2 = r;
      this.dialog = { modus: 'komfortfrage', fehler: '', laeuft: false };
      return;
    }
    this.fertig(r);
  }
  async komfortJa(): Promise<void> {
    if (!this.dialog || !this.offen2) return;
    this.dialog.laeuft = true;
    this.dialog.fehler = '';
    const f = await this.schalteKomfort(true);
    if (!this.dialog) return;
    if (f) {
      this.dialog.fehler = f;
      this.dialog.laeuft = false;
      return;
    }
    const r = this.offen2;
    this.offen2 = null;
    this.fertig(r);
  }
  komfortSpaeter(): void {
    const r = this.offen2;
    this.offen2 = null;
    this.fertig(r);
  }
  komfortNie(): void {
    speichereKomfortNichtMehr(true);
    this.komfortSpaeter();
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
      this.bieteKomfortAn({ key, id: daten.id });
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
    this.bieteKomfortAn({ key, id: this.daten.id });
  }
}

export const tresor = new Sitzung();
