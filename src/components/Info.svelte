<script lang="ts">
  import { onMount } from 'svelte';
  import { VERSION } from '../lib/version';
  import { TESTVERSION } from '../lib/variante';
  import { BACKUP_SICHTBAR } from '../lib/variante';
  import Butler from './Butler.svelte';

  let {
    anzahl,
    letztesBackup,
    onSicherung,
    onZurueck,
  }: { anzahl: number; letztesBackup: number | undefined; onSicherung: () => void; onZurueck: () => void } = $props();

  let dauerhaft = $state<boolean | null>(null);
  let meldung = $state('');

  async function pruefen() {
    try {
      dauerhaft = (await navigator.storage?.persisted?.()) ?? null;
    } catch {
      dauerhaft = null;
    }
  }
  onMount(() => void pruefen());

  async function anfordern() {
    try {
      const ok = (await navigator.storage?.persist?.()) ?? false;
      meldung = ok ? 'Der Browser schützt den Speicher jetzt vor automatischem Löschen.' : 'Der Browser hat abgelehnt. Das kann sich ändern, sobald die App installiert ist und regelmässig benutzt wird.';
    } catch {
      meldung = 'Dieser Browser unterstützt die Anfrage nicht.';
    }
    await pruefen();
  }
</script>

<header class="kopf">
  <button class="knopf" onclick={onZurueck} aria-label="Zurück zur Liste">‹ Zurück</button>
</header>

<h1>Info</h1>

<div class="butler-box"><Butler /></div>

<dl>
  <dt>Version</dt>
  <dd>{VERSION}{TESTVERSION ? ' (Testversion)' : ''}</dd>
  <dt>Karten gespeichert</dt>
  <dd>{anzahl}</dd>
  <dt>Speicher dauerhaft geschützt</dt>
  <dd>{dauerhaft === null ? 'unbekannt' : dauerhaft ? 'ja' : 'nein'}</dd>
  {#if BACKUP_SICHTBAR}
    <dt>Letztes Backup</dt>
    <dd>{letztesBackup ? new Date(letztesBackup).toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' }) : 'noch nie'}</dd>
  {/if}
</dl>

{#if dauerhaft === false}
  <button class="knopf" onclick={anfordern}>Dauerhaften Speicher anfragen</button>
{/if}
{#if meldung}<p class="meldung" role="status">{meldung}</p>{/if}

{#if BACKUP_SICHTBAR}
  <section class="warnung" role="note">
    <h2>Backup</h2>
    <p>
      Die Karten liegen nur in diesem Browser auf diesem Gerät, nicht in der Cloud und nicht auf GitHub. Wird der Browser-Speicher
      gelöscht, sind sie weg. Mach regelmässig ein verschlüsseltes Backup. Damit kannst du auch Handy und Laptop abgleichen.
    </p>
    <button class="knopf" onclick={onSicherung}>Backup und Abgleich</button>
  </section>
{:else}
  <section class="warnung" role="note">
    <h2>Noch kein Backup</h2>
    <p>
      Die Karten liegen nur in diesem Browser auf diesem Gerät, nicht in der Cloud und nicht auf GitHub. Wird der Browser-Speicher
      gelöscht, sind sie weg. Das verschlüsselte Backup und der Abgleich mit dem Laptop folgen in Version 0.2.0.0 (zuerst in der
      Testversion). Bis dahin Catima weiter benutzen und nur Karten eintragen, die du zum Ausprobieren brauchst.
    </p>
  </section>
{/if}

<section>
  <h2>Hinweis zum Anzeigen</h2>
  <p>
    Beim Anzeigen einer Karte bleibt der Bildschirm an. Die Helligkeit kann eine Web-App nicht verändern: Stell sie an der Kasse am
    Handy selbst hoch, wenn ein Code schlecht gelesen wird.
  </p>
</section>

<style>
  .kopf {
    padding: 14px 0 6px;
  }
  h1 {
    margin: 8px 0 8px;
    font-size: 1.5rem;
  }
  h2 {
    margin: 0 0 4px;
    font-size: 1.05rem;
  }
  .butler-box {
    max-width: 260px;
    margin: 0 auto 8px;
  }
  .butler-box :global(.butler) {
    width: 100%;
    height: auto;
  }
  dl {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 8px 12px;
    margin: 12px 0;
    padding: 12px 14px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--flaeche);
  }
  dt {
    color: var(--text-leise);
  }
  dd {
    margin: 0;
    font-weight: 600;
    text-align: right;
  }
  .meldung {
    color: var(--text-leise);
    font-size: 0.95rem;
  }
  .warnung {
    margin: 18px 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--fehler-bg);
    color: var(--fehler);
  }
  .warnung p {
    margin: 0 0 10px;
    color: inherit;
  }
  .warnung .knopf {
    background: var(--bg);
    color: var(--text);
  }
  section p {
    margin: 0;
  }
</style>
