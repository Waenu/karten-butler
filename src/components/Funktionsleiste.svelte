<script lang="ts">
  import Symbol, { type SymbolName } from './Symbol.svelte';
  import Startleiste from './Startleiste.svelte';
  import { plaetzeAus, reihen } from '../lib/startleiste';
  import { onDestroy } from 'svelte';
  import { SCHRIFTTYPEN_SICHTBAR } from '../lib/variante';
  /** Sortier-Symbole ohne Text (0.34.0.0): A–Z, Zuletzt = Stern, Frei = Vogel, Häufig, Alle Rubriken = Kartenstapel */
  const SORT_SYMBOL: Record<number, SymbolName> = { 0: 'az', 1: 'stern', 2: 'vogel', 3: 'stern', 4: 'stapel' };
  import {
    ANSICHTEN,
    LEISTE_REIHENFOLGE,
    MAX_KNOEPFE,
    SORTIERUNGEN,
    THEMEN,
    knopfAn,
    type KartenAnsicht,
    type KnopfId,
    type Schrift,
    type Sortierung,
    type Thema,
  } from '../lib/einstellungen';

  let {
    knoepfe,
    sortierung,
    ansicht,
    thema,
    schrift,
    spalten,
    sucheOffen,
    sucheAus = false,
    zeigeHaus,
    zeigeKartenKnoepfe,
    onEinstellungen,
    onSuche,
    onThema,
    onSortieren,
    onAnsicht,
    onSchrift,
    onSpalten,
    onHaus,
    layout,
    onLayout,
  }: {
    knoepfe: number;
    sortierung: Sortierung;
    ansicht: KartenAnsicht;
    thema: Thema;
    schrift: Schrift;
    spalten: 2 | 3;
    sucheOffen: boolean;
    sucheAus?: boolean;
    /** Haus nur ausserhalb der Startseite */
    zeigeHaus: boolean;
    /** Sortieren und Ansicht betreffen Karten und gehören nur in eine Rubrik */
    zeigeKartenKnoepfe: boolean;
    /** Nur auf der Startseite: der letzte Platz gehört den Einstellungen */
    onEinstellungen?: () => void;
    onSuche: () => void;
    onThema: () => void;
    onSortieren: () => void;
    onAnsicht: () => void;
    onSchrift: () => void;
    onSpalten: () => void;
    onHaus: () => void;
    /** Gespeichertes Layout der Leiste (Rubrik), mit Halten und Ziehen änderbar (0.35.0.0) */
    layout?: number;
    onLayout?: (plaetze: number[]) => void;
  } = $props();

  interface Eintrag {
    id: string;
    symbol: SymbolName;
    text?: string;
    label: string;
    aktiv?: boolean;
    tu: () => void;
  }

  const alle: Record<KnopfId, () => Eintrag | undefined> = {
    haus: () => (zeigeHaus ? { id: 'haus', symbol: 'haus', label: 'Zur Startseite', tu: onHaus } : undefined),
    suche: () => (sucheAus ? undefined : { id: 'suche', symbol: 'suche', label: `Suche ${sucheOffen ? 'ausblenden' : 'einblenden'}`, aktiv: sucheOffen, tu: onSuche }),
    sortieren: () => {
      if (!zeigeKartenKnoepfe) return undefined;
      const s = SORTIERUNGEN.find((x) => x.id === sortierung);
      if (SCHRIFTTYPEN_SICHTBAR) return { id: 'sortieren', symbol: SORT_SYMBOL[sortierung] ?? 'az', label: `Sortierung: ${s?.name}. Tippen für die nächste`, tu: onSortieren };
      return { id: 'sortieren', symbol: 'sortieren', text: s?.kurz, label: `Sortierung: ${s?.name}. Tippen für die nächste`, tu: onSortieren };
    },
    ansicht: () =>
      zeigeKartenKnoepfe
        ? { id: 'ansicht', symbol: ansicht === 0 ? 'kacheln' : ansicht === 1 ? 'karten' : 'liste', label: `Ansicht: ${ANSICHTEN.find((x) => x.id === ansicht)?.name}. Tippen zum Wechseln`, tu: onAnsicht }
        : undefined,
    schrift: () => ({ id: 'schrift', symbol: SCHRIFTTYPEN_SICHTBAR ? 'schrift3' : 'schrift', label: SCHRIFTTYPEN_SICHTBAR ? `Schriftgrösse: Stufe ${schrift} von 3. Tippen zum Wechseln` : `Schriftgrösse: ${schrift} %. Tippen zum Wechseln`, tu: onSchrift }),
    thema: () => ({
      id: 'thema',
      symbol: thema === 0 ? 'auto' : thema === 1 ? 'sonne' : 'mond',
      label: `Darstellung: ${THEMEN.find((x) => x.id === thema)?.name}. Tippen zum Wechseln`,
      tu: onThema,
    }),
    // Der Knopf «Einstellungen» gehört nur in die Leiste der Startseite.
    einstellungen: () => undefined,
    spalten: () => ({ id: 'spalten', symbol: spalten === 2 ? 'spalten2' : 'spalten3', label: `${spalten} Spalten. Tippen zum Wechseln`, tu: onSpalten }),
  };

  const eintraege = $derived.by(() => {
    const liste = LEISTE_REIHENFOLGE.filter((id) => knopfAn(knoepfe, id))
      .map((id) => alle[id]())
      .filter((e): e is Eintrag => e !== undefined);
    // Mit Einstellungen-Knopf bleiben drei Plätze für die übrigen.
    return liste.slice(0, onEinstellungen ? MAX_KNOEPFE - 1 : MAX_KNOEPFE);
  });

  // Rubrik-Leiste wie die der Startseite (0.35.0.0): bis acht Knöpfe, ab dem fünften eine zweite Reihe, Halten und Ziehen.
  const RK: Partial<Record<KnopfId, number>> = { haus: 1, suche: 2, sortieren: 3, ansicht: 4, schrift: 5, thema: 6, spalten: 7 };
  const verschiebbar = $derived(SCHRIFTTYPEN_SICHTBAR && onLayout !== undefined);
  const rkSlots = $derived(
    plaetzeAus(
      LEISTE_REIHENFOLGE.filter((id) => RK[id] !== undefined && knopfAn(knoepfe, id) && alle[id]() !== undefined).map((id) => RK[id] as number),
      layout,
    ),
  );
  // Rubrikansicht schiebt «Neue Karte» über die zweite Reihe
  $effect(() => {
    if (verschiebbar) document.documentElement.dataset.leiste2 = reihen(rkSlots) === 2 ? '1' : '';
  });
  onDestroy(() => {
    delete document.documentElement.dataset.leiste2;
  });
  const rkEintrag = (n: number) => {
    const id = (Object.keys(RK) as KnopfId[]).find((k) => RK[k] === n);
    return id ? alle[id]() : undefined;
  };
</script>

{#if verschiebbar}
  <Startleiste
    slots={rkSlots}
    oben={false}
    {thema}
    {schrift}
    {spalten}
    {sucheOffen}
    {sucheAus}
    eintragVon={rkEintrag}
    onLayout={(s) => onLayout?.(s)}
    onNeu={() => {}}
    onSuche={onSuche}
    onThema={onThema}
    onSchrift={onSchrift}
    onSpalten={onSpalten}
    onEinstellungen={() => onEinstellungen?.()}
  />
{:else}
<div class="leiste" role="toolbar" aria-label="Funktionen">
  <div class="reihe">
    {#each eintraege as e (e.id)}
      <button class="gross" class:aktiv={e.aktiv} onclick={e.tu} aria-label={e.label} aria-pressed={e.aktiv}>
        <Symbol name={e.symbol} />
        {#if e.text}<span class="kurz">{e.text}</span>{/if}
      </button>
    {/each}
    {#if onEinstellungen}
      <button class="gross" onclick={onEinstellungen} aria-label="Einstellungen"><Symbol name="regler" /></button>
    {/if}
  </div>
</div>
{/if}

<style>
  /* Wie in Zeit Butler (aus dem Code): vier Knöpfe so breit wie die Kachelreihe, Höhe 56, Abstand 12, Radius 16, Fläche ohne Rand, Symbol 32 */
  .leiste {
    position: fixed;
    z-index: 20;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 12px 0 calc(14px + env(safe-area-inset-bottom));
    background: linear-gradient(to top, var(--bg) 70%, transparent);
    pointer-events: none;
  }
  .reihe {
    max-width: 440px;
    margin: 0 auto;
    padding: 0 18px;
    display: flex;
    gap: 12px;
    pointer-events: auto;
  }
  .gross {
    flex: 1 1 0;
    min-width: 0;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: var(--flaeche);
    color: var(--symbol);
  }
  .gross.aktiv {
    background: color-mix(in srgb, var(--akzent) 16%, var(--flaeche));
  }
  .gross :global(svg) {
    width: 32px;
    height: 32px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .gross:focus-visible {
    outline: 3px solid #3568c9;
    outline-offset: 2px;
  }
  .kurz {
    font-size: 0.75rem;
    font-weight: 700;
  }
</style>
