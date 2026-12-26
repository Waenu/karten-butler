<script lang="ts">
  import type { Karte } from '../lib/db';
  import { typInfo } from '../lib/codes';

  let {
    karten,
    onOeffne,
    zusatz,
  }: { karten: Karte[]; onOeffne: (id: string) => void; zusatz?: (k: Karte) => string } = $props();
</script>

<ul class="liste">
  {#each karten as k (k.id)}
    <li>
      <button class="karte-zeile" style:--farbe={k.farbe} onclick={() => onOeffne(k.id)}>
        <span class="streifen" aria-hidden="true"></span>
        <span class="inhalt">
          <span class="name st-name">{k.name}</span>
          <span class="typ st-text">{[zusatz?.(k), k.gesperrt ? '🔒 gesperrt' : k.art === 'fuehrer' ? (k.kategorien ?? []).join(' ') : k.nummer ? typInfo(k.typ).name : '', k.notiz].filter(Boolean).join(' · ')}</span>
        </span>
      </button>
    </li>
  {/each}
</ul>

<style>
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
    border-radius: var(--radius);
    background: var(--flaeche);
    overflow: hidden;
  }
  .streifen {
    flex: 0 0 10px;
    background: var(--farbe);
  }
  .inhalt {
    display: grid;
    align-content: center;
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
  .typ:empty {
    display: none;
  }
</style>
