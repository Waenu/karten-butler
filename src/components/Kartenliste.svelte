<script lang="ts">
  import type { Karte } from '../lib/db';
  import { filtere } from '../lib/suche';
  import Butler from './Butler.svelte';
  import Kartenzeilen from './Kartenzeilen.svelte';

  let {
    karten,
    offen,
    nieGesichert,
    onOeffne,
    onNeu,
    onInfo,
    onSicherung,
    titel,
    onZurueck,
    onRubrikBearbeiten,
  }: {
    karten: Karte[];
    /** Anzahl Karten, die seit dem letzten Backup neu oder geändert sind (0 = Hinweis ausblenden) */
    offen: number;
    nieGesichert: boolean;
    onOeffne: (id: string) => void;
    onNeu: () => void;
    onInfo: () => void;
    onSicherung: () => void;
    /** Innerhalb einer Rubrik: Name der Rubrik als Titel, mit «Zurück» und «Rubrik bearbeiten» statt Info und Backup-Hinweis. */
    titel?: string;
    onZurueck?: () => void;
    onRubrikBearbeiten?: () => void;
  } = $props();

  let begriff = $state('');
  const treffer = $derived(filtere(karten, begriff));
</script>

{#if onZurueck}
  <header class="kopf">
    <button class="knopf info" onclick={onZurueck} aria-label="Zurück zu den Rubriken">‹ Zurück</button>
    {#if onRubrikBearbeiten}<button class="knopf info" onclick={onRubrikBearbeiten}>Rubrik bearbeiten</button>{/if}
  </header>
  <h1 class="rubriktitel">{titel}</h1>
{:else}
  <header class="kopf">
    <h1>Karten Butler</h1>
    <button class="knopf info" onclick={onInfo} aria-label="Info und Einstellungen">Info</button>
  </header>
{/if}

{#if offen > 0 && !onZurueck}
  <div class="warnung" role="status">
    <span>{nieGesichert ? 'Noch nie gesichert.' : offen === 1 ? '1 Änderung seit dem letzten Backup.' : `${offen} Änderungen seit dem letzten Backup.`}</span>
    <button class="knopf" onclick={onSicherung}>Backup</button>
  </div>
{/if}

{#if karten.length > 0}
  <input
    class="suche"
    type="search"
    placeholder="Karte suchen"
    aria-label="Karte suchen"
    autocomplete="off"
    autocapitalize="off"
    bind:value={begriff}
  />
{/if}

{#if karten.length === 0}
  <section class="leer">
    <div class="butler-box"><Butler /></div>
    <p><strong>Noch keine Karten.</strong></p>
    <p>{onZurueck ? 'Tippe auf «Neue Karte», um hier eine Karte einzutragen.' : 'Tippe auf «Neue Karte», um deine erste Kundenkarte einzutragen.'}</p>
  </section>
{:else if treffer.length === 0}
  <p class="nichts">Keine Karte gefunden für «{begriff}».</p>
{:else}
  <Kartenzeilen karten={treffer} {onOeffne} />
{/if}

<button class="neu knopf haupt" onclick={onNeu}>＋ Neue Karte</button>

<style>
  .kopf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 18px 0 10px;
  }
  h1 {
    margin: 0;
    font-size: 1.5rem;
  }
  .rubriktitel {
    margin: 4px 0 8px;
  }
  .info {
    min-height: 40px;
    padding: 6px 14px;
  }
  .warnung {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 4px 0 10px;
    padding: 8px 8px 8px 14px;
    border-radius: 12px;
    background: var(--warn-bg);
    color: var(--warn);
    font-weight: 600;
  }
  .warnung .knopf {
    min-height: 40px;
    padding: 6px 14px;
  }
  .suche {
    width: 100%;
    min-height: 48px;
    padding: 10px 14px;
    margin: 6px 0 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--flaeche);
  }
  .leer {
    text-align: center;
    padding: 24px 8px;
    color: var(--text-leise);
  }
  .butler-box {
    max-width: 320px;
    margin: 0 auto 8px;
  }
  .butler-box :global(.butler) {
    width: 100%;
    height: auto;
  }
  .nichts {
    color: var(--text-leise);
    text-align: center;
    padding: 24px 0;
  }
  .neu {
    position: fixed;
    right: max(16px, calc(50% - 304px));
    bottom: calc(16px + env(safe-area-inset-bottom));
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.25);
  }
</style>
