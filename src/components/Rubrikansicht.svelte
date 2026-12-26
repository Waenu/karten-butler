<script lang="ts">
  import type { Karte } from '../lib/db';
  import { knopfAn, sortiereKarten, type KartenAnsicht, type Schrift, type Sortierung, type Thema } from '../lib/einstellungen';
  import { treffer as suchTreffer } from '../lib/suche';
  import Butler from './Butler.svelte';
  import Symbol from './Symbol.svelte';
  import Funktionsleiste from './Funktionsleiste.svelte';
  import Kartenanzeige from './Kartenanzeige.svelte';

  let {
    titel,
    karten,
    knoepfe,
    sortierung,
    ansicht,
    thema,
    schrift,
    spalten,
    sucheUnten = false,
    sucheAus = false,
    rubrikLeiste,
    onRubrikLeiste,
    onZurueck,
    onEinstellungen,
    onOeffne,
    onNeu,
    onOrdnen,
    onThema,
    onSortieren,
    onAnsicht,
    onSchrift,
    onSpalten,
    onHaus,
  }: {
    titel: string;
    /** Die Karten dieser Rubrik, unsortiert */
    karten: Karte[];
    knoepfe: number;
    sortierung: Sortierung;
    ansicht: KartenAnsicht;
    thema: Thema;
    schrift: Schrift;
    spalten: 2 | 3;
    /** Suchfeld über der Knopfzeile statt unter dem Titel */
    sucheUnten?: boolean;
    sucheAus?: boolean;
    rubrikLeiste?: number;
    onRubrikLeiste?: (plaetze: number[]) => void;
    onZurueck: () => void;
    /** Öffnet die Einstellungen gleich bei den Kacheln (hier wird auch die Rubrik bearbeitet) */
    onEinstellungen: () => void;
    onOeffne: (id: string) => void;
    onNeu: () => void;
    onOrdnen: (ids: string[]) => void;
    onThema: () => void;
    onSortieren: () => void;
    onAnsicht: () => void;
    onSchrift: () => void;
    onSpalten: () => void;
    onHaus: () => void;
  } = $props();

  let begriff = $state('');
  let sucheOffen = $state(false);
  const sucheKnopf = $derived(knopfAn(knoepfe, 'suche'));
  const feldSichtbar = $derived(!sucheAus && karten.length > 0 && (!sucheKnopf || sucheOffen));
  const gefiltert = $derived(suchTreffer(karten, begriff));
  const angezeigt = $derived(sortiereKarten(gefiltert, sortierung));
  const sucht = $derived(begriff.trim() !== '');
</script>

<header class="kopf">
  <button class="knopf info" onclick={onZurueck} aria-label="Zurück zu den Rubriken">‹ Zurück</button>
  <button class="iconknopf" onclick={onEinstellungen} aria-label="Einstellungen"><Symbol name="regler" /></button>
</header>
<h1 class="rubriktitel">{titel}</h1>

<Funktionsleiste
  {knoepfe}
  {sortierung}
  {ansicht}
  {thema}
  {schrift}
  {spalten}
  {sucheOffen}
  {sucheAus}
  zeigeHaus={true}
  zeigeKartenKnoepfe={true}
  onSuche={() => {
    sucheOffen = !sucheOffen;
    if (!sucheOffen) begriff = '';
  }}
  {onThema}
  {onSortieren}
  {onAnsicht}
  {onSchrift}
  {onSpalten}
  {onHaus}
  layout={rubrikLeiste}
  onLayout={onRubrikLeiste}
/>

{#if feldSichtbar}
  <input class="suche" class:unten={sucheUnten} type="search" placeholder="Karte suchen" aria-label="Karte suchen" autocomplete="off" autocapitalize="off" bind:value={begriff} />
{/if}

{#if karten.length === 0}
  <section class="leer">
    <div class="butler-box"><Butler /></div>
    <p><strong>Noch keine Karten.</strong></p>
    <p>Tippe auf «Neue Karte», um hier eine Karte einzutragen.</p>
  </section>
{:else if angezeigt.length === 0}
  <p class="nichts">Keine Karte gefunden für «{begriff}».</p>
{:else}
  <Kartenanzeige karten={angezeigt} {ansicht} {spalten} frei={sortierung === 2 && !sucht} {onOeffne} {onOrdnen} />
  {#if sortierung === 2 && !sucht && angezeigt.length > 1}
    <p class="hinweis">Frei: Karte 1 Sekunde halten und verschieben.</p>
  {/if}
{/if}

{#if sucheUnten && feldSichtbar}<div class="abstand" aria-hidden="true"></div>{/if}

<button class="neu knopf haupt" class:hoch={sucheUnten && feldSichtbar} onclick={onNeu}>＋ Neue Karte</button>

<style>
  .kopf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 18px 0 6px;
  }
  .rubriktitel {
    margin: 4px 0 4px;
    font-size: 1.5rem;
  }
  .info {
    min-height: 44px;
    padding: 6px 14px;
  }
  .suche {
    width: 100%;
    min-height: 48px;
    padding: 10px 14px;
    margin: 8px 0 12px;
    border: 1px solid var(--linie);
    border-radius: var(--radius);
    background: var(--flaeche);
  }
  /* Suchfeld unten (0.25.0.0): fest über der Knopfzeile (12 + 56 + 14) */
  .suche.unten {
    position: fixed;
    z-index: 19;
    left: 50%;
    transform: translateX(-50%);
    width: min(404px, calc(100% - 36px));
    margin: 0;
    bottom: calc(12px + 56px + 14px + 12px + env(safe-area-inset-bottom));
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
  .nichts,
  .hinweis {
    color: var(--text-leise);
    text-align: center;
    padding: 24px 0 0;
  }
  .hinweis {
    padding: 12px 0 0;
    font-size: 0.85rem;
  }
  .abstand {
    height: 70px;
  }
  .neu.hoch {
    bottom: calc(164px + env(safe-area-inset-bottom));
  }
  :global(html[data-leiste2='1']) .neu {
    bottom: calc(170px + env(safe-area-inset-bottom));
  }
  :global(html[data-leiste2='1']) .neu.hoch {
    bottom: calc(234px + env(safe-area-inset-bottom));
  }
  .neu {
    position: fixed;
    right: max(16px, calc(50% - 204px));
    bottom: calc(100px + env(safe-area-inset-bottom));
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.25);
  }
</style>
