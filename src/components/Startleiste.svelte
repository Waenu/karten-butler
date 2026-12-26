<script lang="ts">
  import { SCHRIFTTYPEN_SICHTBAR } from '../lib/variante';
  import { vibriere } from '../lib/rueckmeldung';
  import Symbol, { type SymbolName } from './Symbol.svelte';
  import { THEMEN, type Schrift, type Thema } from '../lib/einstellungen';
  import { LUECKE, PRO_REIHE, SL, reihen, verschiebe } from '../lib/startleiste';

  // Die Knopfzeilen der Startseite wie in Zeit Butler: bis acht Plätze in zwei Reihen, 1 Sekunde halten hebt einen Knopf an,
  // dann auf einen anderen Platz oder in eine Lücke ziehen. Die Leiste steht unten (fest) oder oben (unter dem Kopf).
  let {
    slots,
    oben,
    thema,
    schrift,
    spalten,
    sucheOffen,
    sucheAus = false,
    eintragVon,
    onLayout,
    onNeu,
    onSuche,
    onThema,
    onSchrift,
    onSpalten,
    onEinstellungen,
  }: {
    slots: number[];
    oben: boolean;
    thema: Thema;
    schrift: Schrift;
    spalten: 2 | 3;
    sucheOffen: boolean;
    sucheAus?: boolean;
    /** Eigene Zuordnung Nummer → Knopf (Knopfleiste in den Rubriken) statt der Knöpfe der Startseite */
    eintragVon?: (id: number) => { symbol: SymbolName; label: string; aktiv?: boolean; tu: () => void } | undefined;
    onLayout: (slots: number[]) => void;
    onNeu: () => void;
    onSuche: () => void;
    onThema: () => void;
    onSchrift: () => void;
    onSpalten: () => void;
    onEinstellungen: () => void;
  } = $props();

  interface Eintrag {
    symbol: SymbolName;
    label: string;
    aktiv?: boolean;
    tu: () => void;
  }
  const eintrag = (id: number): Eintrag | undefined => {
    if (eintragVon) return eintragVon(id);
    switch (id) {
      case SL.neu:
        return { symbol: 'plus', label: 'Neue Karte', tu: onNeu };
      case SL.suche:
        if (sucheAus) return undefined;
        return { symbol: 'suche', label: `Suche ${sucheOffen ? 'ausblenden' : 'einblenden'}`, aktiv: sucheOffen, tu: onSuche };
      case SL.thema:
        return { symbol: thema === 0 ? 'auto' : thema === 1 ? 'sonne' : 'mond', label: `Darstellung: ${THEMEN.find((x) => x.id === thema)?.name}. Tippen zum Wechseln`, tu: onThema };
      case SL.schrift:
        return SCHRIFTTYPEN_SICHTBAR
          ? { symbol: 'schrift3', label: `Schriftgrösse: Stufe ${schrift} von 3. Tippen zum Wechseln`, tu: onSchrift }
          : { symbol: 'schrift', label: `Schriftgrösse: ${schrift} %. Tippen zum Wechseln`, tu: onSchrift };
      case SL.spalten:
        return { symbol: spalten === 2 ? 'spalten2' : 'spalten3', label: `${spalten} Spalten. Tippen zum Wechseln`, tu: onSpalten };
      case SL.einstellungen:
        return { symbol: 'regler', label: 'Einstellungen', tu: onEinstellungen };
      default:
        return undefined;
    }
  };

  const HALTEN_MS = 1000;
  let gehoben = $state<number | null>(null);
  let ziel = $state<number | null>(null);
  let dx = $state(0);
  let dy = $state(0);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let start = { x: 0, y: 0 };
  let schluckeKlick = false;
  let griffEl: HTMLElement | undefined;
  let griffId = 0;
  let gitter: HTMLElement | undefined = $state();

  const anzahlReihen = $derived(gehoben !== null ? 2 : reihen(slots));
  const plaetzeZahl = $derived(anzahlReihen * PRO_REIHE);

  function zielAn(x: number, y: number): number | null {
    if (!gitter) return null;
    const zellen = gitter.querySelectorAll<HTMLElement>('[data-platz]');
    for (const z of zellen) {
      const r = z.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return Number(z.dataset.platz);
    }
    return null;
  }
  const sperre = (e: TouchEvent) => {
    if (gehoben !== null && e.cancelable) e.preventDefault();
  };
  function aufraeumen() {
    clearTimeout(timer);
    window.removeEventListener('touchmove', sperre);
    gehoben = null;
    ziel = null;
    dx = 0;
    dy = 0;
  }

  function runter(e: PointerEvent, platz: number) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY };
    griffEl = e.currentTarget as HTMLElement;
    griffId = e.pointerId;
    schluckeKlick = false;
    clearTimeout(timer);
    timer = setTimeout(() => {
      gehoben = platz;
      ziel = platz;
      schluckeKlick = true;
      // Die Maus soll den Knopf auch ausserhalb seines Platzes weiter melden (Finger tun das von selbst).
      try {
        griffEl?.setPointerCapture(griffId);
      } catch {
        /* Zeiger schon weg */
      }
      window.addEventListener('touchmove', sperre, { passive: false });
      vibriere(30);
    }, HALTEN_MS);
  }
  function bewegt(e: PointerEvent) {
    if (gehoben === null) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) clearTimeout(timer);
      return;
    }
    dx = e.clientX - start.x;
    dy = e.clientY - start.y;
    ziel = zielAn(e.clientX, e.clientY);
  }
  function hoch(e: PointerEvent) {
    clearTimeout(timer);
    if (gehoben === null) return;
    const von = gehoben;
    const nach = zielAn(e.clientX, e.clientY);
    aufraeumen();
    if (nach !== null && nach !== von) onLayout(verschiebe(slots, von, nach));
  }
  function klick(e: MouseEvent, tu: () => void) {
    if (schluckeKlick) {
      e.preventDefault();
      schluckeKlick = false;
      return;
    }
    tu();
  }
</script>

<div class="leiste" class:oben role="toolbar" aria-label="Funktionen">
  <div class="gitter" class:zwei={anzahlReihen === 2} bind:this={gitter}>
    {#each { length: plaetzeZahl } as _, i (i)}
      {@const id = slots[i] ?? LUECKE}
      {@const e = eintrag(id)}
      <div class="platz" data-platz={i} class:leer={!e} class:ziel={gehoben !== null && ziel === i && ziel !== gehoben} class:zeige={gehoben !== null && !e}>
        {#if e}
          <button
            class="gross"
            class:aktiv={e.aktiv}
            class:gehoben={gehoben === i}
            style:transform={gehoben === i ? `translate(${dx}px, ${dy}px) scale(1.05)` : undefined}
            aria-label={e.label}
            aria-pressed={e.aktiv}
            data-knopf={id}
            onpointerdown={(ev) => runter(ev, i)}
            onpointermove={bewegt}
            onpointerup={hoch}
            onpointercancel={aufraeumen}
            onclick={(ev) => klick(ev, e.tu)}
            oncontextmenu={(ev) => ev.preventDefault()}
          >
            <Symbol name={e.symbol} />
          </button>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  /* Wie in Zeit Butler: Reihe zu vier Plätzen, Abstand 12, Höhe 56 bei einer und 44 bei zwei Reihen, Fläche ohne Rand, Symbol 32 */
  .leiste {
    position: fixed;
    z-index: 20;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 12px 0 calc(14px + env(safe-area-inset-bottom));
    background: linear-gradient(to top, var(--bg) 70%, transparent);
    pointer-events: none;
    touch-action: none;
  }
  .leiste.oben {
    position: static;
    padding: 6px 0 6px;
    background: none;
  }
  .gitter {
    max-width: 440px;
    margin: 0 auto;
    padding: 0 18px;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-auto-rows: 56px;
    gap: 12px;
    pointer-events: auto;
  }
  .oben .gitter {
    padding: 0 6px;
  }
  .gitter.zwei {
    grid-auto-rows: 44px;
  }
  .platz {
    position: relative;
    min-width: 0;
    border-radius: var(--radius);
  }
  .platz.zeige {
    outline: 1.5px dashed var(--linie);
    outline-offset: -1.5px;
  }
  .platz.ziel {
    outline: 2px solid var(--akzent);
    outline-offset: -2px;
  }
  .gross {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: var(--flaeche);
    color: var(--symbol);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .gross.aktiv {
    background: color-mix(in srgb, var(--akzent) 16%, var(--flaeche));
  }
  .gross.gehoben {
    position: relative;
    z-index: 5;
    opacity: 0.9;
    box-shadow: 0 8px 20px rgb(0 0 0 / 0.3);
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
  .gitter.zwei .gross :global(svg) {
    width: 28px;
    height: 28px;
  }
  .gross:focus-visible {
    outline: 3px solid #3568c9;
    outline-offset: 2px;
  }
</style>
