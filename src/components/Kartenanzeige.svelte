<script lang="ts">
  import type { Karte } from '../lib/db';
  import { typInfo } from '../lib/codes';
  import { passeWort } from '../lib/passeWort';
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
    /** 0 = Liste, 1 = kleine Karten, 2 = Miniaturen mit Foto und Titel */
    ansicht: 0 | 1 | 2;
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
      <span class="name st-name">{k.name}</span>
      <span class="typ st-text">{[k.gesperrt ? '🔒 gesperrt' : k.art === 'fuehrer' ? (k.kategorien ?? []).join(' ') : k.nummer ? typInfo(k.typ).name : '', k.notiz].filter(Boolean).join(' · ')}</span>
    </span>
  {:else if ansicht === 1}
    <span class="mname st-name" use:passeWort={k.name}>{k.name}</span>
  {:else}
    <span class="titel st-name" style:--sb="0.95rem">{k.name}</span>
    {#if k.gesperrt}
      <span class="bild sperr" style={`--farbe:${k.farbe}`} data-sperr-mini>
        {#if k.vorschau}<img class="verwischt" src={k.vorschau} alt="" draggable="false" data-vorschau />{/if}
        <span class="schloss" aria-hidden="true">🔒</span>
      </span>
    {:else if k.foto1}
      <img class="bild" src={k.foto1} alt="" loading="lazy" draggable="false" />
    {:else}
      <span class="bild leer" style={`--farbe:${k.farbe}`} aria-hidden="true"></span>
    {/if}
  {/if}
{/snippet}

<ul class="anzeige" class:karten={ansicht === 1} class:drei={ansicht === 1 && spalten === 3} class:minis={ansicht === 2}>
  {#each karten as k (k.id)}
    <li class="eintrag" class:gehoben={frei && ziehen.gehobenId === k.id} data-id={k.id} data-gruppe="karten" style={stil(k.id)}>
      <button
        class={ansicht === 0 ? 'zeile' : ansicht === 1 ? 'mini' : 'foto'}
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
  .anzeige.minis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 12px;
  }
  .eintrag {
    min-width: 0;
  }
  /* Miniatur: Titel über der Karte (umbricht, nie breiter als die Karte), darunter das Foto der Vorderseite */
  .foto {
    display: grid;
    gap: 6px;
    width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text);
    text-align: left;
  }
  .titel {
    font-weight: 700;
    font-size: 0.95rem;
    line-height: 1.2;
    overflow-wrap: anywhere;
    min-height: 2.4em;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .bild {
    display: block;
    width: 100%;
    aspect-ratio: 1.586 / 1;
    object-fit: cover;
    border-radius: 10px;
    border: 1px solid var(--linie);
    background: var(--flaeche);
  }
  .bild.leer {
    background: var(--farbe);
    opacity: 0.85;
  }
  /* Gesperrte Karte: unscharfe Fläche in der Kartenfarbe, kein echtes Foto (die Fotos sind verschlüsselt) */
  .bild.sperr {
    position: relative;
    display: grid;
    place-items: center;
    overflow: hidden;
    background: var(--farbe);
  }
  .bild.sperr::before {
    content: '';
    position: absolute;
    inset: -20%;
    background: radial-gradient(circle at 30% 30%, rgb(255 255 255 / 0.55), transparent 45%), radial-gradient(circle at 75% 70%, rgb(0 0 0 / 0.45), transparent 50%);
    filter: blur(14px);
  }
  .verwischt {
    position: absolute;
    inset: -12%;
    width: 124%;
    height: 124%;
    object-fit: cover;
    filter: blur(3px);
    image-rendering: auto;
  }
  .schloss {
    position: relative;
    font-size: 1.8rem;
  }
  .minis .eintrag.platzhalter {
    aspect-ratio: 1.586 / 1;
    min-height: 0;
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
    font-size: calc(1.05rem * var(--wf, 1));
    line-height: 1.15;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .drei .mname {
    font-size: calc(0.85rem * var(--st-name, 1) * var(--wf, 1));
  }
</style>
