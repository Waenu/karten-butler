<script lang="ts">
  import PasswortFeld from './PasswortFeld.svelte';
  import { alleKartenRoh, kartenSchreiben, tresorSchreiben } from '../lib/db';
  import { MIN_TRESOR_PASSWORT, aenderePasswort, istGesperrt } from '../lib/tresor';
  import { tresor } from '../lib/tresorSitzung.svelte';
  import { pruefePrf, type PrfErgebnis } from '../lib/prf';
  import { MAX_HINWEIS } from '../lib/backup';
  import { komfortNeuVerpacken, webauthnDa } from '../lib/komfort';
  import { KOMFORT_SICHTBAR } from '../lib/variante';

  let { onAktualisiert }: { onAktualisiert: () => void | Promise<void> } = $props();

  let anzahl = $state(0);
  let aendern = $state(false);
  let alt = $state('');
  let neu = $state('');
  let neu2 = $state('');
  let hinweis = $state('');
  let zeigen = $state(false);
  let meldung = $state('');
  let fehler = $state('');
  let laeuft = $state(false);
  let prf = $state<PrfErgebnis | null>(null);
  let prfLaeuft = $state(false);

  async function zaehle() {
    anzahl = (await alleKartenRoh()).filter((k) => k.geloescht === null && istGesperrt(k)).length;
  }
  $effect(() => {
    void tresor.daten;
    void zaehle();
  });

  async function speichern(e: Event) {
    e.preventDefault();
    fehler = '';
    meldung = '';
    if (neu !== neu2) {
      fehler = 'Die neuen Passwörter sind nicht gleich.';
      return;
    }
    laeuft = true;
    try {
      const s = await tresor.pruefeAltes(alt);
      if (!s) {
        fehler = 'Das alte Passwort ist falsch.';
        return;
      }
      const alle = await alleKartenRoh();
      const r = await aenderePasswort(alle, s, neu, hinweis);
      // Erst Karten, dann Tresor schreiben. Fällt dazwischen etwas aus, bleibt beim nächsten Versuch das alte Passwort massgebend.
      await kartenSchreiben(r.karten);
      await tresorSchreiben(r.daten);
      tresor.setze(r.daten, r.key);
      if (tresor.komfort) await komfortNeuVerpacken(r.daten, r.key);
      meldung = `Passwort geändert, ${r.karten.length} gesperrte ${r.karten.length === 1 ? 'Karte' : 'Karten'} neu verschlüsselt.`;
      aendern = false;
      alt = neu = neu2 = hinweis = '';
      await onAktualisiert();
    } catch (e2) {
      fehler = e2 instanceof Error ? e2.message : 'Das Ändern ist fehlgeschlagen.';
    } finally {
      laeuft = false;
    }
  }

  let komfortMeldung = $state('');
  async function komfortSchalten(an: boolean) {
    komfortMeldung = (await tresor.schalteKomfort(an)) ?? (an ? 'Eingeschaltet. Beim Entsperren erscheint «Mit Handy-Sperre entsperren».' : 'Ausgeschaltet. Ab jetzt nur noch mit dem Passwort.');
  }

  async function testen() {
    prfLaeuft = true;
    prf = null;
    try {
      prf = await pruefePrf();
    } finally {
      prfLaeuft = false;
    }
  }
</script>

<section class="tresor" data-tresorbereich>
  <h2>Tresor</h2>
  {#if !tresor.daten}
    <p class="hilfe">Noch kein Tresor. Er wird eingerichtet, sobald du zum ersten Mal eine Karte sperrst (Karte bearbeiten, «Karte sperren»).</p>
  {:else}
    <p class="hilfe" data-tresorstatus>
      {anzahl} gesperrte {anzahl === 1 ? 'Karte' : 'Karten'}. Tresor: <strong>{tresor.offen ? 'offen' : 'zu'}</strong>.
      Er schliesst sich nach 2 Minuten im Hintergrund.
    </p>
    <div class="reihe">
      <button class="knopf" disabled={!tresor.offen} onclick={() => tresor.sperren()} data-tresor-zu>Jetzt sperren</button>
      <button class="knopf" onclick={() => (aendern = !aendern)} data-tresor-aendern>Passwort ändern</button>
    </div>
    {#if aendern}
      <form onsubmit={speichern} class="form">
        <label><span>Altes Passwort</span><PasswortFeld bind:wert={alt} bind:zeigen beschriftung="Altes Tresor-Passwort" /></label>
        <label><span>Neues Passwort (mindestens {MIN_TRESOR_PASSWORT} Zeichen)</span><PasswortFeld bind:wert={neu} bind:zeigen beschriftung="Neues Tresor-Passwort" /></label>
        <label><span>Neues Passwort wiederholen</span><PasswortFeld bind:wert={neu2} bind:zeigen beschriftung="Neues Tresor-Passwort wiederholen" /></label>
        <label><span>Neuer Hinweis (freiwillig)</span><input type="text" bind:value={hinweis} maxlength={MAX_HINWEIS} autocomplete="off" /></label>
        <button class="knopf haupt" type="submit" disabled={laeuft} data-tresor-speichern>{laeuft ? 'Verschlüsselt neu …' : 'Passwort ändern'}</button>
      </form>
    {/if}
    {#if KOMFORT_SICHTBAR}
      <div class="komfort" data-komfortbereich>
        <h3>Mit Handy-Sperre entsperren</h3>
        <p class="hilfe">
          Fingerabdruck, Gesicht, PIN oder Muster deines Handys entsperren den Tresor, ohne das Passwort einzutippen. Das ist nur eine Türsperre der
          App: Der Browser liefert aus der Handy-Sperre keinen Schlüssel (der Test zeigt: PRF fehlt). Wer den App-Speicher gezielt ausliest
          (Schadsoftware, Root), kommt daran vorbei. Die Sicherungsdatei kennt nur das Passwort. Gilt nur auf diesem Handy.
        </p>
        {#if !webauthnDa()}
          <p class="fehler">Dieser Browser bietet die Handy-Sperre für Web-Apps nicht an.</p>
        {:else if tresor.komfort}
          <p class="ok" data-komfortstatus>Eingeschaltet.</p>
          <button class="knopf" onclick={() => void komfortSchalten(false)} data-komfort-aus>Ausschalten</button>
        {:else}
          <button class="knopf" disabled={!tresor.offen} onclick={() => void komfortSchalten(true)} data-komfort-an>Einschalten</button>
          {#if !tresor.offen}<p class="hilfe">Zum Einschalten muss der Tresor offen sein: Öffne zuerst eine gesperrte Karte.</p>{/if}
        {/if}
        {#if komfortMeldung}<p class="hilfe" role="status" data-komfortmeldung>{komfortMeldung}</p>{/if}
      </div>
    {/if}
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if meldung}<p class="ok" role="status">{meldung}</p>{/if}
    <p class="hilfe">Vergessenes Passwort: Die gesperrten Karten sind dann unwiederbringlich verloren, auch aus Sicherungen. Notiere es getrennt vom Handy.</p>
  {/if}

  <h3>Fingerabdruck-Test</h3>
  <p class="hilfe">
    Prüft nur, ob dieses Handy per Fingerabdruck einen geheimen Wert liefert (WebAuthn PRF). Es wird nichts gespeichert und der Tresor
    nicht verändert. Du wirst zweimal nach dem Fingerabdruck gefragt.
  </p>
  <button class="knopf" onclick={testen} disabled={prfLaeuft} data-prftest>{prfLaeuft ? 'Test läuft …' : 'Fingerabdruck testen'}</button>
  {#if prf}<p class={prf.stufe === 'ok' ? 'ok' : 'fehler'} role="status" data-prfergebnis={prf.stufe}>{prf.text}</p>{/if}
</section>

<style>
  .tresor {
    display: grid;
    gap: 10px;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--linie);
  }
  h2,
  h3 {
    margin: 0;
    font-size: 1.05rem;
  }
  .hilfe {
    margin: 0;
    font-size: 0.9rem;
    color: var(--text-leise);
  }
  .reihe {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  .form {
    display: grid;
    gap: 10px;
  }
  label {
    display: grid;
    gap: 4px;
  }
  label > span {
    font-size: 0.9rem;
    color: var(--text-leise);
  }
  input[type='text'] {
    width: 100%;
    min-height: 48px;
    padding: 10px 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--bg);
  }
  .fehler {
    margin: 0;
    color: var(--fehler, #b3261e);
  }
  .komfort {
    display: grid;
    gap: 8px;
  }
  .ok {
    margin: 0;
    color: var(--ok, #2e7d32);
  }
</style>
