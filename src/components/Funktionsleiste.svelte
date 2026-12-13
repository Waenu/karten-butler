<script lang="ts">
  import Symbol, { type SymbolName } from './Symbol.svelte';
  import { ANSICHTEN, KNOEPFE, SCHRIFTEN, SORTIERUNGEN, THEMEN, knopfAn, type KartenAnsicht, type Schrift, type Sortierung, type Thema } from '../lib/einstellungen';

  let {
    knoepfe,
    sortierung,
    ansicht,
    thema,
    schrift,
    sucheOffen,
    zeigeHaus,
    zeigeKartenKnoepfe,
    onSuche,
    onThema,
    onSortieren,
    onAnsicht,
    onSchrift,
    onHaus,
  }: {
    knoepfe: number;
    sortierung: Sortierung;
    ansicht: KartenAnsicht;
    thema: Thema;
    schrift: Schrift;
    sucheOffen: boolean;
    /** Haus nur ausserhalb der Startseite */
    zeigeHaus: boolean;
    /** Sortieren und Ansicht betreffen Karten und gehören nur in eine Rubrik */
    zeigeKartenKnoepfe: boolean;
    onSuche: () => void;
    onThema: () => void;
    onSortieren: () => void;
    onAnsicht: () => void;
    onSchrift: () => void;
    onHaus: () => void;
  } = $props();

  const themaName = $derived(THEMEN.find((t) => t.id === thema)?.name ?? '');
  const themaSymbol: SymbolName = $derived(thema === 0 ? 'auto' : thema === 1 ? 'sonne' : 'mond');
  const sortName = $derived(SORTIERUNGEN.find((s) => s.id === sortierung)?.name ?? '');
  const ansichtName = $derived(ANSICHTEN.find((a) => a.id === ansicht)?.name ?? '');
  const schriftName = $derived(SCHRIFTEN.find((s) => s.id === schrift)?.name ?? '');
  const sortKurz = $derived(SORTIERUNGEN.find((s) => s.id === sortierung)?.kurz ?? '');
  // KNOEPFE nur zur Sicherheit importiert, damit eine neue Knopf-Kennung hier auffällt.
  void KNOEPFE;
</script>

<div class="leiste" role="toolbar" aria-label="Funktionen">
  {#if zeigeHaus && knopfAn(knoepfe, 'haus')}
    <button class="iconknopf" onclick={onHaus} aria-label="Zur Startseite"><Symbol name="haus" /></button>
  {/if}
  {#if knopfAn(knoepfe, 'suche')}
    <button class="iconknopf" class:aktiv={sucheOffen} onclick={onSuche} aria-label="Suche {sucheOffen ? 'ausblenden' : 'einblenden'}" aria-pressed={sucheOffen}><Symbol name="suche" /></button>
  {/if}
  {#if zeigeKartenKnoepfe && knopfAn(knoepfe, 'sortieren')}
    <button class="iconknopf mitText" onclick={onSortieren} aria-label="Sortierung: {sortName}. Tippen für die nächste">
      <Symbol name="sortieren" /><span class="kurz">{sortKurz}</span>
    </button>
  {/if}
  {#if zeigeKartenKnoepfe && knopfAn(knoepfe, 'ansicht')}
    <button class="iconknopf" onclick={onAnsicht} aria-label="Ansicht: {ansichtName}. Tippen zum Wechseln"><Symbol name={ansicht === 0 ? 'liste' : 'karten'} /></button>
  {/if}
  {#if knopfAn(knoepfe, 'schrift')}
    <button class="iconknopf" onclick={onSchrift} aria-label="Schriftgrösse: {schriftName}. Tippen zum Wechseln"><Symbol name="schrift" /></button>
  {/if}
  {#if knopfAn(knoepfe, 'thema')}
    <button class="iconknopf" onclick={onThema} aria-label="Darstellung: {themaName}. Tippen zum Wechseln"><Symbol name={themaSymbol} /></button>
  {/if}
</div>

<style>
  .leiste {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
    margin: 2px 0 10px;
  }
  .aktiv {
    background: var(--knopf);
  }
  .mitText {
    width: auto;
    min-width: 44px;
    padding: 0 8px 0 4px;
    gap: 2px;
    grid-auto-flow: column;
  }
  .kurz {
    font-size: 0.78rem;
    font-weight: 700;
  }
</style>
