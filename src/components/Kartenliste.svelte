<script lang="ts">
  import type { Karte } from '../lib/db';
  import { typInfo } from '../lib/codes';
  import { filtere } from '../lib/suche';
  import Butler from './Butler.svelte';

  let {
    karten,
    offen,
    nieGesichert,
    onOeffne,
    onNeu,
    onInfo,
    onSicherung,
  }: {
    karten: Karte[];
    /** Anzahl Karten, die seit dem letzten Backup neu oder geändert sind (0 = Hinweis ausblenden) */
    offen: number;
    nieGesichert: boolean;
    onOeffne: (id: string) => void;
    onNeu: () => void;
    onInfo: () => void;
    onSicherung: () => void;
  } = $props();

  let begriff = $state('');
  const treffer = $derived(filtere(karten, begriff));
</script>

<header class="kopf">
  <h1>Karten Butler</h1>
  <button class="knopf info" onclick={onInfo} aria-label="Info und Einstellungen">Info</button>
</header>

{#if offen > 0}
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
    <p>Tippe auf «Neue Karte», um deine erste Kundenkarte einzutragen.</p>
  </section>
{:else if treffer.length === 0}
  <p class="nichts">Keine Karte gefunden für «{begriff}».</p>
{:else}
  <ul class="liste">
    {#each treffer as k (k.id)}
      <li>
        <button class="karte-zeile" style:--farbe={k.farbe} onclick={() => onOeffne(k.id)}>
          <span class="streifen" aria-hidden="true"></span>
          <span class="inhalt">
            <span class="name">{k.name}</span>
            <span class="typ">{typInfo(k.typ).name}{k.notiz ? ' · ' + k.notiz : ''}</span>
          </span>
        </button>
      </li>
    {/each}
  </ul>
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
  .liste {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .karte-zeile {
    display: flex;
    align-items: stretch;
    width: 100%;
    min-height: 64px;
    padding: 0;
    text-align: left;
    border: 1px solid var(--linie);
    border-radius: 14px;
    background: var(--flaeche);
    overflow: hidden;
  }
  .streifen {
    flex: 0 0 10px;
    background: var(--farbe);
  }
  .inhalt {
    display: grid;
    padding: 10px 14px;
    min-width: 0;
  }
  .name {
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .typ {
    color: var(--text-leise);
    font-size: 0.9rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
