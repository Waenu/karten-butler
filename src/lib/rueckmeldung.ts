import { RUECKMELDUNG_SICHTBAR, TESTVERSION } from './variante';

/**
 * Rückmeldung beim Antippen (0.28.0.0): Aus, Vibration, Ton oder beides. Ein Tipp auf den Knopf in den Einstellungen wechselt zur
 * nächsten Möglichkeit. Nur auf diesem Gerät (localStorage, eigener Schlüssel in der Testversion), nicht in der Sicherung.
 */
export const KEY_RUECKMELDUNG = TESTVERSION ? 'kb-rueckmeldung-test' : 'kb-rueckmeldung';
export const RUECK_AUS = 0;
export const RUECK_VIBRATION = 1;
export const RUECK_TON = 2;
export const RUECK_BEIDES = 3;
export type Rueckmeldung = 0 | 1 | 2 | 3;
export const RUECKMELDUNGEN: readonly { id: Rueckmeldung; name: string }[] = [
  { id: RUECK_AUS, name: 'Aus' },
  { id: RUECK_VIBRATION, name: 'Vibration' },
  { id: RUECK_TON, name: 'Ton' },
  { id: RUECK_BEIDES, name: 'Vibration + Ton' },
];
/** Vorgabe: Vibration (wie bisher beim Verschieben und Scannen) */
export const RUECK_STANDARD: Rueckmeldung = RUECK_VIBRATION;

type Speicher = Pick<Storage, 'getItem' | 'setItem'>;
const standardSpeicher = (): Speicher | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export function bereinigeRueckmeldung(x: unknown): Rueckmeldung {
  const n = typeof x === 'string' ? Number(x) : typeof x === 'number' ? x : NaN;
  return n === 0 || n === 1 || n === 2 || n === 3 ? n : RUECK_STANDARD;
}
export const vibriertBei = (m: Rueckmeldung): boolean => (m & RUECK_VIBRATION) !== 0;
export const toenBei = (m: Rueckmeldung): boolean => (m & RUECK_TON) !== 0;
/** Die nächste Möglichkeit in der Reihe: Aus, Vibration, Ton, Vibration + Ton, wieder Aus */
export const naechsteRueckmeldung = (m: Rueckmeldung): Rueckmeldung => ((m + 1) % 4) as Rueckmeldung;

export function ladeRueckmeldung(s: Speicher | null = standardSpeicher()): Rueckmeldung {
  try {
    const t = s?.getItem(KEY_RUECKMELDUNG);
    return t === null || t === undefined ? RUECK_STANDARD : bereinigeRueckmeldung(t);
  } catch {
    return RUECK_STANDARD;
  }
}
export function speichereRueckmeldung(m: Rueckmeldung, s: Speicher | null = standardSpeicher()): void {
  try {
    s?.setItem(KEY_RUECKMELDUNG, String(bereinigeRueckmeldung(m)));
  } catch {
    // bleibt nur bis zum Schliessen der App
  }
}

let modus: Rueckmeldung = ladeRueckmeldung();
export function setzeRueckmeldung(m: Rueckmeldung): void {
  modus = m;
}

/** Vibriert, wenn die Rückmeldung es erlaubt. Ohne den Schalter (normale App) wie bisher immer. */
export function vibriere(ms: number): void {
  if (RUECKMELDUNG_SICHTBAR && !vibriertBei(modus)) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    // ohne Vibration
  }
}

let audio: AudioContext | null = null;
/** Ein kurzer, leiser Klick. Der Audio-Kontext entsteht erst beim ersten Tippen (Browser verlangen eine Geste). */
export function klickTon(): void {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    if (audio.state === 'suspended') void audio.resume();
    const o = audio.createOscillator();
    const g = audio.createGain();
    const t = audio.currentTime;
    o.type = 'sine';
    o.frequency.value = 1200;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.06);
  } catch {
    // ohne Ton
  }
}

const ZIELE = 'button, [role="tab"], [role="button"], a[href], summary, label.schalter, input[type="checkbox"], input[type="radio"]';
/** Hört auf jedes Antippen eines Knopfs (Erfassungsphase) und gibt die gewählte Rückmeldung. Liefert die Abmeldefunktion. */
export function installiereRueckmeldung(ziel: Document = document): () => void {
  if (!RUECKMELDUNG_SICHTBAR) return () => {};
  const beiKlick = (e: Event) => {
    const t = e.target instanceof Element ? e.target.closest(ZIELE) : null;
    if (!t || (t as HTMLButtonElement).disabled || t.getAttribute('aria-disabled') === 'true') return;
    if (vibriertBei(modus)) vibriere(12);
    if (toenBei(modus)) klickTon();
  };
  ziel.addEventListener('click', beiKlick, true);
  return () => ziel.removeEventListener('click', beiKlick, true);
}
