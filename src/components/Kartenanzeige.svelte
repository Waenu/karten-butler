<script lang="ts">
  import type { Karte } from '../lib/db';
  import { typInfo } from '../lib/codes';
  import { kachelStil } from '../lib/farben';
  import { Ziehen } from '../lib/ziehen.svelte';

  let {
    karten,
    ansicht,
    spalten,
    frei,
    onOeffne,
    onOrdnen,
  }: {
    /** Schon in der gewünschten Reihenfolge */
    karten: Karte[];
    /** 0 = Liste, 1 = kleine Karten */
    ansicht: 0 | 1;
    spalten: 2 | 3;
    /** Bei freier Sortierung: 1 Sekunde halten und verschieben */
    frei: boolean;
    onOeffne: (id: string) => void;
    onOrdnen: (ids: string[]) => void;
  } = $props();

  const ids = $derived(karten.map((k) => k.id));
  const ziehen = new Ziehen({
    elemente: '.eintrag[data-id]',
    ids: () => ids,
    onAbsetzen: (neu) => onOrdnen(neu),
    onHalten: (id) => onOeffne(id),
  });
  const stil = (id: string) => (frei ? ziehen.stil(id) : '');
</script>

{#snippet inhalt(k: Karte)}
  {#if ansicht === 0}
    <span class="streifen" aria-hidden="true"></span>
    <span class="text">
      <span class="name">{k.name}</span>
      <span class="typ">{[k.gesperrt ? '🔒 gesperrt' : k.art === 'fuehrer' ? (k.kategorien ?? []).join(' ') : k.nummer ? typInfo(k.typ).name : '', k.notiz].filter(Boolean).join(' · ')}</span>
    </span>
  {:else}
    <span class="mname">{k.name}</span>
  {/if}
{/snippet}

<ul class="anzeige" class:karten={ansicht === 1} class:drei={ansicht === 1 && spalten === 3}>
  {#each karten as k (k.id)}
    <li class="eintrag" class:gehoben={frei && ziehen.gehobenId === k.id} data-id={k.id} data-gruppe="karten" style={stil(k.id)}>
      <button
        class={ansicht === 0 ? 'zeile' : 'mini'}
        style={ansicht === 1 ? kachelStil(k.farbe) : `--farbe:${k.farbe}`}
        onclick={() => (frei ? ziehen.klick(() => onOeffne(k.id)) : onOeffne(k.id))}
        onpointerdown={frei ? (e) => ziehen.beginn(e, k.id) : undefined}
        onpointermove={frei ? ziehen.bewegen : undefined}
        onpointerup={frei ? ziehen.ende : undefined}
        onpointercancel={frei ? ziehen.abbruch : undefined}
        onpointerleave={frei ? ziehen.verlassen : undefined}
        oncontextmenu={frei ? (e) => e.preventDefault() : undefined}
        aria-label={frei ? `${k.name}. 1 Sekunde halten zum Verschieben` : k.name}
      >
        {@render inhalt(k)}
      </button>
    </li>
    {#if frei && ziehen.gehobenId === k.id}
      <li class="eintrag platzhalter" style="order:{ziehen.platz(k.id)}" aria-hidden="true"></li>
    {/if}
  {/each}
</ul>

<style>
  .anzeige {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
    margin-top: 12px;
  }
  .anzeige.karten {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    padding: 0 24px;
  }
  .anzeige.karten.drei {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    padding: 0 8px;
  }
  .eintrag {
    min-width: 0;
  }
  .eintrag.gehoben {
    opacity: 0.95;
    box-shadow: 0 10px 28px rgb(0 0 0 / 0.35);
    border-radius: var(--radius);
  }
  .eintrag.platzhalter {
    border: 2px dashed var(--linie);
    border-radius: var(--radius);
    min-height: 64px;
  }
  .karten .eintrag.platzhalter {
    aspect-ratio: 1.586 / 1;
    min-height: 0;
  }
  button {
    touch-action: pan-x pan-y;
    -webkit-user-select: none;
    user-select: none;
    -webkit-touch-callout: none;
  }
  .zeile {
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
  .text {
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
  /* Kleine Karte im Kreditkartenformat */
  .mini {
    display: flex;
    align-items: flex-end;
    width: 100%;
    aspect-ratio: 1.586 / 1;
    padding: 12px;
    border: 0;
    border-radius: var(--radius);
    background: var(--kachel);
    color: var(--kachel-text);
    text-align: left;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08);
  }
  .drei .mini {
    padding: 8px;
    border-radius: 10px;
  }
  .mname {
    font-weight: 800;
    font-size: 1.05rem;
    line-height: 1.15;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .drei .mname {
    font-size: 0.85rem;
  }
</style>
