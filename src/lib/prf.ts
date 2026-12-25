/**
 * Fingerabdruck-Test (0.16.0.0): Prüft nur, ob dieses Handy per WebAuthn (PRF-Erweiterung) einen geheimen Wert liefert.
 * Es wird nichts gespeichert und kein Tresor angefasst. Das Ergebnis (nur «ja/nein» und Hinweise) zeigt, ob ein späterer
 * Fingerabdruck-Entsperrer als Komfort möglich ist. Das Passwort bleibt der eigentliche Schlüssel.
 */
export interface PrfErgebnis {
  stufe: 'ok' | 'teilweise' | 'nein' | 'fehler';
  text: string;
}

export async function pruefePrf(): Promise<PrfErgebnis> {
  if (!window.isSecureContext || !('credentials' in navigator) || typeof PublicKeyCredential === 'undefined') {
    return { stufe: 'nein', text: 'Dieser Browser bietet kein WebAuthn (oder die Seite ist nicht über https geöffnet).' };
  }
  try {
    const verfuegbar = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.();
    if (!verfuegbar) return { stufe: 'nein', text: 'Auf diesem Gerät ist kein Fingerabdruck oder keine Bildschirmsperre für WebAuthn verfügbar.' };
  } catch {
    // weiter mit dem eigentlichen Test
  }
  const zufall = (n: number) => crypto.getRandomValues(new Uint8Array(n));
  const salz = new TextEncoder().encode('karten-butler-prf-test');
  try {
    const neu = (await navigator.credentials.create({
      publicKey: {
        challenge: zufall(32),
        rp: { name: 'Karten Butler (Test)' },
        user: { id: zufall(16), name: 'prf-test', displayName: 'PRF-Test' },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        extensions: { prf: { eval: { first: salz } } } as AuthenticationExtensionsClientInputs,
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;
    if (!neu) return { stufe: 'fehler', text: 'Es wurde kein Schlüssel angelegt.' };
    const ext = neu.getClientExtensionResults() as { prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } } };
    if (!ext.prf) return { stufe: 'nein', text: 'Dieser Browser kennt die PRF-Erweiterung nicht. Ein Fingerabdruck kann hier nur die Anzeige schützen, nicht den Schlüssel liefern.' };
    if (ext.prf.enabled === false) return { stufe: 'nein', text: 'Das Gerät unterstützt PRF nicht (enabled = false).' };
    // Zweiter Schritt: Wert tatsächlich abfragen, zweimal, und vergleichen (muss gleich sein).
    const abfrage = async (): Promise<Uint8Array | null> => {
      const a = (await navigator.credentials.get({
        publicKey: {
          challenge: zufall(32),
          allowCredentials: [{ type: 'public-key', id: neu.rawId }],
          userVerification: 'required',
          extensions: { prf: { eval: { first: salz } } } as AuthenticationExtensionsClientInputs,
          timeout: 60000,
        },
      })) as PublicKeyCredential | null;
      const r = (a?.getClientExtensionResults() as { prf?: { results?: { first?: ArrayBuffer } } } | undefined)?.prf?.results?.first;
      return r ? new Uint8Array(r) : null;
    };
    const w1 = await abfrage();
    if (!w1) return { stufe: 'teilweise', text: 'PRF wird angekündigt, liefert aber keinen Wert. Der Fingerabdruck kann nur die Anzeige schützen.' };
    const w2 = await abfrage();
    const gleich = !!w2 && w1.length === w2.length && w1.every((b, i) => b === w2[i]);
    return gleich
      ? { stufe: 'ok', text: 'Ja: Dieses Handy liefert per Fingerabdruck einen stabilen geheimen Wert (PRF). Ein Fingerabdruck-Entsperren ist möglich.' }
      : { stufe: 'teilweise', text: 'PRF liefert Werte, aber nicht stabil. Für einen Schlüssel ungeeignet.' };
  } catch (e) {
    const n = e instanceof DOMException ? e.name : '';
    if (n === 'NotAllowedError') return { stufe: 'fehler', text: 'Abgebrochen oder nicht bestätigt. Bitte noch einmal versuchen und den Fingerabdruck auflegen.' };
    return { stufe: 'fehler', text: 'Der Test ist fehlgeschlagen' + (e instanceof Error ? ': ' + e.message : '.') };
  }
}
