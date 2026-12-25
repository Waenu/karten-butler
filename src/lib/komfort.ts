import { db, type KartenDb, type KomfortDatensatz } from './db';
import { entschluesselText, exportiereSchluessel, importiereSchluessel, schluesselPasst, verschluesselText, type TresorDaten } from './tresor';

/**
 * Komfort-Entsperren (0.20.0.0): Die Handy-Sperre (Fingerabdruck, Gesicht, PIN oder Muster, wie dein Handy sie anbietet) schaltet den
 * Tresor frei, ohne das Passwort einzutippen. Der Tresor-Schlüssel liegt dafür mit einem geräteeigenen, nicht auslesbaren Schlüssel
 * verpackt auf diesem Gerät. Das ist nur eine Türsperre der App (der Browser liefert keinen Schlüssel aus der Handy-Sperre, PRF fehlt).
 * Wer den App-Speicher gezielt ausliest, kommt daran vorbei. Die Sicherungsdatei kennt nur das Passwort. Nie in der Sicherung.
 */
const AAD_ID = 'komfort';
const zufall = (n: number): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(n));

export function webauthnDa(): boolean {
  return typeof window !== 'undefined' && window.isSecureContext && 'credentials' in navigator && typeof PublicKeyCredential !== 'undefined';
}

export async function komfortLesen(d: KartenDb = db): Promise<KomfortDatensatz | null> {
  return (await d.komfort.get('komfort')) ?? null;
}
export async function komfortAus(d: KartenDb = db): Promise<void> {
  await d.komfort.delete('komfort');
}

/** Gilt das Komfort-Entsperren für genau diesen Tresor? Gehört es zu einem anderen, wird es entfernt. */
export async function komfortGilt(daten: TresorDaten | null, d: KartenDb = db): Promise<boolean> {
  const k = await komfortLesen(d);
  if (!k) return false;
  if (!daten || k.tresorId !== daten.id) {
    await komfortAus(d);
    return false;
  }
  return true;
}

async function verpacke(geraeteKey: CryptoKey, tresorId: string, key: CryptoKey): Promise<string> {
  const roh = await exportiereSchluessel(key);
  let s = '';
  for (const b of roh) s += String.fromCharCode(b);
  return verschluesselText(geraeteKey, AAD_ID + '|' + tresorId, btoa(s));
}

/** Schaltet das Komfort-Entsperren ein. Fragt einmal nach der Handy-Sperre (neuer Schlüssel für diese App). */
export async function komfortEinrichten(daten: TresorDaten, key: CryptoKey, d: KartenDb = db): Promise<void> {
  if (!webauthnDa()) throw new Error('Dieser Browser bietet die Handy-Sperre für Web-Apps nicht an.');
  const neu = (await navigator.credentials.create({
    publicKey: {
      challenge: zufall(32),
      rp: { name: 'Karten Butler' },
      user: { id: zufall(16), name: 'tresor', displayName: 'Tresor' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;
  if (!neu) throw new Error('Die Handy-Sperre wurde nicht bestätigt.');
  const geraeteKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const verpackt = await verpacke(geraeteKey, daten.id, key);
  await d.komfort.put({ schluessel: 'komfort', tresorId: daten.id, credId: neu.rawId, geraeteKey, verpackt });
}

/** Nach «Passwort ändern»: den neuen Schlüssel neu verpacken, falls das Komfort-Entsperren an ist. */
export async function komfortNeuVerpacken(daten: TresorDaten, key: CryptoKey, d: KartenDb = db): Promise<void> {
  const k = await komfortLesen(d);
  if (!k) return;
  const verpackt = await verpacke(k.geraeteKey, daten.id, key);
  await d.komfort.put({ ...k, tresorId: daten.id, verpackt });
}

/** Entsperrt mit der Handy-Sperre. `null`: abgebrochen, nicht bestätigt oder der Schlüssel passt nicht mehr. */
export async function komfortOeffnen(daten: TresorDaten, d: KartenDb = db): Promise<CryptoKey | null> {
  const k = await komfortLesen(d);
  if (!k || k.tresorId !== daten.id || !webauthnDa()) return null;
  try {
    const a = await navigator.credentials.get({
      publicKey: { challenge: zufall(32), allowCredentials: [{ type: 'public-key', id: k.credId }], userVerification: 'required', timeout: 60000 },
    });
    if (!a) return null;
    const b64 = await entschluesselText(k.geraeteKey, AAD_ID + '|' + daten.id, k.verpackt);
    const roh = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const key = await importiereSchluessel(roh);
    return (await schluesselPasst(daten, key)) ? key : null;
  } catch {
    return null;
  }
}
