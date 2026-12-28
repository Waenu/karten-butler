<script lang="ts">
  import PasswortFeld from './PasswortFeld.svelte';
  import { MIN_TRESOR_PASSWORT } from '../lib/tresor';
  import { MAX_HINWEIS } from '../lib/backup';
  import { tresor } from '../lib/tresorSitzung.svelte';
  import { untrack } from 'svelte';
  import { wache } from '../lib/wache';

  let pw = $state('');
  let pw2 = $state('');
  let hinweis = $state('');
  let zeigen = $state(false);

  const d = $derived(tresor.dialog);
  $effect(() => {
    if (!d) {
      pw = '';
      pw2 = '';
      hinweis = '';
      zeigen = false;
    }
  });

  // Zurück-Taste schliesst nur den Dialog (0.37.0.0)
  const offen = $derived(!!d);
  $effect(() => {
    if (!offen) return;
    return untrack(() => wache.anmelden(() => tresor.abbrechen()));
  });

  function los(e: Event) {
    e.preventDefault();
    if (!d || d.laeuft) return;
    if (d.modus === 'komfortfrage') void tresor.komfortJa();
    else if (d.modus === 'einrichten') void tresor.einrichten(pw, pw2, hinweis);
    else void tresor.entsperren(pw);
  }
  function taste(e: KeyboardEvent) {
    if (d && e.key === 'Escape') tresor.abbrechen();
  }
</script>

<svelte:window onkeydown={taste} />

{#if d}
  <div class="hintergrund" role="dialog" aria-modal="true" aria-label={d.modus === 'einrichten' ? 'Tresor einrichten' : d.modus === 'komfortfrage' ? 'Handy-Sperre einschalten' : 'Tresor entsperren'} data-tresordialog>
    <form class="karte" onsubmit={los}>
      {#if d.modus === 'komfortfrage'}
        <h2>Mit der Handy-Sperre öffnen?</h2>
        <p class="klein">
          Das Passwort musst du nur noch dieses eine Mal eintippen. Danach öffnet dein Fingerabdruck, Gesicht, PIN oder Muster den Tresor, beim
          Anlegen wie beim Öffnen einer gesperrten Karte. Das Passwort brauchst du weiter für «Wiederherstellen», ein neues Handy, gelöschte
          Browserdaten und «Passwort ändern».
        </p>
      {:else if d.modus === 'einrichten'}
        <h2>Tresor einrichten</h2>
        <p class="klein">
          Gesperrte Karten werden mit einem gemeinsamen Passwort verschlüsselt (AES-256). Name und Rubrik bleiben lesbar, Nummer, Notiz und
          Fotos nicht. <strong>Vergisst du das Passwort, sind die gesperrten Karten für immer verloren</strong>, auch die Sicherung hilft
          dann nicht. Notiere es getrennt vom Handy.
        </p>
        <label>
          <span>Tresor-Passwort (mindestens {MIN_TRESOR_PASSWORT} Zeichen)</span>
          <PasswortFeld bind:wert={pw} bind:zeigen beschriftung="Tresor-Passwort" />
        </label>
        <label>
          <span>Passwort wiederholen</span>
          <PasswortFeld bind:wert={pw2} bind:zeigen beschriftung="Tresor-Passwort wiederholen" />
        </label>
        <label>
          <span>Hinweis (freiwillig, steht lesbar in der Sicherung)</span>
          <input type="text" bind:value={hinweis} maxlength={MAX_HINWEIS} autocomplete="off" data-tresorhinweis placeholder="nie das Passwort selbst" />
        </label>
      {:else}
        <h2>Tresor entsperren</h2>
        {#if tresor.daten?.hinweis}<p class="klein" data-tresorhinweis-anzeige>Hinweis: <strong>{tresor.daten.hinweis}</strong></p>{/if}
        {#if tresor.komfort}
          <button class="knopf haupt" type="button" disabled={d.laeuft} onclick={() => void tresor.komfortEntsperren()} data-komfort>Mit Handy-Sperre entsperren</button>
        {/if}
        <label>
          <span>Tresor-Passwort</span>
          <PasswortFeld bind:wert={pw} bind:zeigen beschriftung="Tresor-Passwort" />
        </label>
      {/if}
      {#if d.fehler}<p class="fehler" role="alert">{d.fehler}</p>{/if}
      <div class="aktionen">
        {#if d.modus === 'komfortfrage'}
          <button class="knopf haupt" type="submit" data-komfortfrage-ja disabled={d.laeuft}>{d.laeuft ? 'Wartet auf die Handy-Sperre …' : 'Einschalten'}</button>
          <button class="knopf" type="button" data-komfortfrage-spaeter disabled={d.laeuft} onclick={() => tresor.komfortSpaeter()}>Später</button>
          <button class="knopf" type="button" data-komfortfrage-nie disabled={d.laeuft} onclick={() => tresor.komfortNie()}>Nicht mehr fragen</button>
        {:else}
          <button class="knopf haupt" type="submit" data-tresor-ok disabled={d.laeuft}>{d.laeuft ? 'Prüft …' : d.modus === 'einrichten' ? 'Einrichten' : 'Entsperren'}</button>
          <button class="knopf" type="button" data-tresor-abbrechen onclick={() => tresor.abbrechen()}>Abbrechen</button>
        {/if}
      </div>
    </form>
  </div>
{/if}

<style>
  .hintergrund {
    position: fixed;
    inset: 0;
    z-index: 90;
    background: rgb(0 0 0 / 0.55);
    display: grid;
    align-items: start;
    padding: 24px 14px;
    overflow-y: auto;
  }
  .karte {
    max-width: 440px;
    width: 100%;
    margin: 0 auto;
    background: var(--bg);
    border: 1.5px solid var(--gold);
    border-radius: var(--radius);
    padding: 16px;
    display: grid;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 1.2rem;
  }
  .klein {
    margin: 0;
    font-size: 0.92rem;
    color: var(--text-leise);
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
  .aktionen {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
</style>
