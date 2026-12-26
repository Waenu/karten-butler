<script lang="ts">
  import { OHNE_RUBRIK, type BackupHinweis, type Karte, type Rubrik } from '../lib/db';
  import { kachelStil } from '../lib/farben';
  import { knopfAn, type KartenAnsicht, type Schrift, type Sortierung, type Thema } from '../lib/einstellungen';
  import { filtere } from '../lib/suche';
  import { Ziehen } from '../lib/ziehen.svelte';
  import { onMount, tick } from 'svelte';
  import { reihen, reihenProSeite } from '../lib/startleiste';
  import Startleiste from './Startleiste.svelte';
  import Kartenzeilen from './Kartenzeilen.svelte';
  import Butler from './Butler.svelte';
  import KachelSymbol, { symbolDerRubrik } from './KachelSymbol.svelte';
  import { MAXSTIL } from '../lib/variante';

  let {
    kopfName,
    rubriken,
    karten,
    zahlen,
    ohneRubrik,
    spalten,
    knoepfe,
    leistePlaetze,
    leisteOben,
    sucheUnten = false,
    sucheAus = false,
    sortierung,
    ansicht,
    thema,
    schrift,
    offen,
    hinweis,
    tageSeit,
    onOeffneRubrik,
    onOeffneKarte,
    onNeueKarte,
    onBearbeiteRubrik,
    onOrdnen,
    onEinstellungen,
    onThema,
    onSchrift,
    onSpalten,
    onSicherung,
    onSpaeter,
    onLeisteLayout,
  }: {
    rubriken: Rubrik[];
    /** Alle Karten, nur für die Suche über alle Rubriken */
    karten: Karte[];
    zahlen: Record<string, number>;
    /** Karten ohne vorhandene Rubrik */
    ohneRubrik: number;
    spalten: 2 | 3;
    knoepfe: number;
    /** Die acht Plätze der Leiste (Knopfnummern, 0 = Lücke) */
    leistePlaetze: number[];
    leisteOben: boolean;
    /** Suchfeld über der Knopfzeile statt über den Kacheln */
    sucheUnten?: boolean;
    sucheAus?: boolean;
    sortierung: Sortierung;
    ansicht: KartenAnsicht;
    thema: Thema;
    schrift: Schrift;
    offen: number;
    /** Backup-Erinnerung: nie gesichert, fällig oder keine */
    hinweis: BackupHinweis;
    /** Kleine Zeile über «Karten Butler» (leer = ausgeblendet) */
    kopfName: string;
    tageSeit: number;
    onOeffneRubrik: (id: string) => void;
    onOeffneKarte: (id: string) => void;
    onNeueKarte: () => void;
    onBearbeiteRubrik: (id: string) => void;
    onOrdnen: (ids: string[]) => void;
    onEinstellungen: () => void;
    onThema: () => void;
    onSchrift: () => void;
    onSpalten: () => void;
    onSicherung: () => void;
    onSpaeter: () => void;
    onLeisteLayout: (plaetze: number[]) => void;
  } = $props();

  let begriff = $state('');
  let sucheOffen = $state(false);
  const feldSichtbar = $derived(!sucheAus && karten.length > 0 && (!knopfAn(knoepfe, 'suche') || sucheOffen));
  const treffer = $derived(filtere(karten, begriff));
  const rubrikName = $derived(new Map(rubriken.map((r) => [r.id, r.name] as const)));

  // Halten und Ziehen wie in Max Butler: 1 Sekunde halten hebt die Kachel an. Loslassen ohne Bewegung öffnet «Rubrik ändern».
  const ids = $derived(rubriken.map((r) => r.id));
  const ziehen = new Ziehen({
    elemente: '.kachel[data-id]',
    ids: () => ids,
    onAbsetzen: (neu) => onOrdnen(neu),
    onHalten: (id) => onBearbeiteRubrik(id),
  });

  // Seiten ohne Scrollen: Wie viele Reihen auf eine Seite passen, wird nach der Höhe gemessen. Der Rest kommt auf die nächste Seite.
  // Neue Rubriken legt man in den Einstellungen an (Entscheid Wänu), nicht auf der Startseite. Verschoben wird innerhalb einer Seite.
  let reihenSeite = $state(3);
  // Querformat (Handy gedreht, niedrig): drei Spalten, sonst passt keine ganze Kachel auf den Bildschirm (0.33.1.0)
  let quer = $state(false);
  const spaltenEff = $derived(quer ? 3 : spalten);
  const proSeite = $derived(spaltenEff * reihenSeite);
  const seitenListe = $derived.by(() => {
    const alle = [...ids, ...(ohneRubrik > 0 ? [OHNE_RUBRIK] : [])];
    const aus: string[][] = [];
    for (let i = 0; i < alle.length; i += proSeite) aus.push(alle.slice(i, i + proSeite));
    return aus;
  });
  let seitenEl: HTMLElement | undefined = $state();
  let seite = $state(0);
  function seitenScroll() {
    if (seitenEl) seite = Math.round(seitenEl.scrollLeft / Math.max(1, seitenEl.clientWidth));
  }
  function gehZuSeite(i: number) {
    seitenEl?.scrollTo({ left: i * (seitenEl?.clientWidth ?? 0), behavior: 'smooth' });
  }
  function messe() {
    if (!seitenEl) return;
    const oben = seitenEl.getBoundingClientRect().top;
    // Unten: die feste Leiste (Abstand 12, Knöpfe 56 oder 2 x 44 + 12, Abstand 14) und die Punkte
    const leiste = (leisteOben ? 0 : 12 + (reihen(leistePlaetze) === 1 ? 56 : 100) + 14 + 8) + (sucheUnten && feldSichtbar ? 64 : 0);
    quer = MAXSTIL && window.innerWidth > window.innerHeight && window.innerHeight < 560;
    const sp = quer ? 3 : spalten;
    const frei = window.innerHeight - oben - leiste - 34;
    const seite = (seitenEl.clientWidth - 12 - 12 * (sp - 1)) / sp;
    const n = reihenProSeite(frei, seite);
    if (n !== reihenSeite) reihenSeite = n;
  }
  // Kachelnamen ohne Umbruch: Die Schrift wird für alle Kacheln gemeinsam so klein, dass der längste Name in eine Zeile passt (0.33.2.0)
  function passeNamen() {
    if (!seitenEl) return;
    seitenEl.style.removeProperty('--kn-size');
    let faktor = 1;
    let basis = 0;
    for (const el of seitenEl.querySelectorAll<HTMLElement>('.kn')) {
      basis = parseFloat(getComputedStyle(el).fontSize) || basis;
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth) faktor = Math.min(faktor, el.clientWidth / el.scrollWidth);
    }
    if (faktor < 1 && basis > 0) seitenEl.style.setProperty('--kn-size', `${Math.max(basis * 0.55, Math.floor(basis * faktor * 10) / 10 - 0.3)}px`);
  }
  $effect(() => {
    void [rubriken.map((r) => r.name).join('|'), seitenListe.length, quer];
    void [spalten, schrift];
    void tick().then(passeNamen);
  });
  $effect(() => {
    void [spalten, schrift, hinweis, feldSichtbar, sucheUnten, leisteOben, reihen(leistePlaetze), begriff === ''];
    void tick().then(messe);
  });
  onMount(() => {
    messe();
    void document.fonts?.ready.then(() => { messe(); passeNamen(); });
    window.addEventListener('resize', passeNamen);
    return () => window.removeEventListener('resize', passeNamen);
  });
  const zahlText = (n: number) => (n === 0 ? 'Noch leer' : n === 1 ? '1 Karte' : `${n} Karten`);
</script>

<header class="kopf">
  <div class="titel">
    {#if kopfName}<span class="klein">{kopfName}</span>{/if}
    <h1>Karten Butler</h1>
  </div>
  <div class="butler" aria-hidden="true"><Butler /></div>
</header>

{#snippet leisteSnippet()}
  <Startleiste
    slots={leistePlaetze}
    oben={leisteOben}
    {thema}
    {schrift}
    spalten={spalten}
    {sucheOffen}
    {sucheAus}
    onLayout={onLeisteLayout}
    onNeu={onNeueKarte}
    onSuche={() => {
      sucheOffen = !sucheOffen;
      if (!sucheOffen) begriff = '';
    }}
    {onThema}
    {onSchrift}
    {onSpalten}
    {onEinstellungen}
  />
{/snippet}

{#if leisteOben}{@render leisteSnippet()}{/if}

{#if hinweis}
  <div class="warnung" role="status">
    <span>{hinweis === 'nie' ? 'Noch nie gesichert.' : `Letzte Sicherung vor ${tageSeit} ${tageSeit === 1 ? 'Tag' : 'Tagen'}, ${offen} ${offen === 1 ? 'Änderung' : 'Änderungen'} seither.`}</span>
    <span class="aktion">
      <button class="knopf" onclick={onSicherung}>Sichern</button>
      <button class="knopf" onclick={onSpaeter}>Später</button>
    </span>
  </div>
{/if}

{#if feldSichtbar}
  <input class="suche" class:unten={sucheUnten} class:leisteunten={sucheUnten && !leisteOben} class:zweireihig={reihen(leistePlaetze) > 1} type="search" placeholder="Karte suchen" aria-label="Karte suchen" autocomplete="off" autocapitalize="off" bind:value={begriff} />
{/if}

{#snippet kachel(r: Rubrik, si: number)}
  {@const n = zahlen[r.id] ?? 0}
  <button
    class="kachel"
    class:gehoben={ziehen.gehobenId === r.id}
    data-id={r.id}
    data-gruppe={String(si)}
    style="{kachelStil(r.farbe)};{ziehen.stil(r.id)}"
    onclick={() => ziehen.klick(() => onOeffneRubrik(r.id))}
    onpointerdown={(e) => ziehen.beginn(e, r.id)}
    onpointermove={ziehen.bewegen}
    onpointerup={ziehen.ende}
    onpointercancel={ziehen.abbruch}
    onpointerleave={ziehen.verlassen}
    oncontextmenu={(e) => e.preventDefault()}
    aria-label="{r.name}, {zahlText(n)}. 1 Sekunde halten zum Bearbeiten oder Verschieben"
  >
    {#if MAXSTIL}<KachelSymbol name={symbolDerRubrik(r)} />{/if}
    <span class="kt"><span class="kn">{r.name}</span>
    <span class="kz">{zahlText(n)}</span></span>
  </button>
  {#if ziehen.gehobenId === r.id}
    <div class="kachel platzhalter" style="order:{ziehen.platz(r.id)}" aria-hidden="true"></div>
  {/if}
{/snippet}

{#if begriff.trim() !== ''}
  {#if treffer.length === 0}
    <p class="nichts">Keine Karte gefunden für «{begriff}».</p>
  {:else}
    <Kartenzeilen karten={treffer} onOeffne={onOeffneKarte} zusatz={(k) => rubrikName.get(k.rubrikId) ?? ''} />
  {/if}
{:else}
  <div class="seiten" bind:this={seitenEl} onscroll={seitenScroll}>
    {#each seitenListe as seitenIds, si (si)}
      <div class="seitenblatt">
        <div class="grid" class:drei={spalten === 3 && !quer} class:quer>
          {#each seitenIds as id (id)}
            {#if id === OHNE_RUBRIK}
              <button class="kachel ohne" style="order:999" onclick={() => onOeffneRubrik(OHNE_RUBRIK)}>
                <span class="kn">Ohne Rubrik</span>
                <span class="kz">{zahlText(ohneRubrik)}</span>
              </button>
            {:else}
              {@const r = rubriken.find((x) => x.id === id)}
              {#if r}{@render kachel(r, si)}{/if}
            {/if}
          {/each}
        </div>
      </div>
    {/each}
  </div>
  {#if seitenListe.length > 1}
    <div class="punkte" role="tablist" aria-label="Seiten">
      {#each seitenListe as _, si (si)}
        <button role="tab" class="punkt" class:an={si === seite} aria-selected={si === seite} aria-label="Seite {si + 1} von {seitenListe.length}" onclick={() => gehZuSeite(si)}></button>
      {/each}
    </div>
  {/if}
{/if}

{#if !leisteOben}{@render leisteSnippet()}{/if}
<svelte:window onresize={messe} />

<style>
  .kopf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 6px 4px 6px;
  }
  .titel {
    display: grid;
  }
  .klein {
    color: var(--text-leise);
    font-weight: 400;
    font-size: 1rem;
    line-height: 1.2;
  }
  h1 {
    margin: 0;
    font-size: 1.53rem;
    line-height: 1.15;
    font-weight: 400;
  }
  /* Der Butler steht auf einer dunklen Fläche, 80 x 50, wie in Zeit Butler */
  .butler {
    width: 80px;
    height: 50px;
    flex: 0 0 auto;
    padding: 4px 4px 0;
    border-radius: var(--radius);
    background: #12141c;
  }
  .butler :global(.butler) {
    width: 100%;
    height: 100%;
    display: block;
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
  .aktion {
    display: flex;
    gap: 6px;
  }
  .warnung .knopf {
    min-height: 40px;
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
  /* Suchfeld unten (0.25.0.0): fest über der Knopfzeile, bei Knopfzeile oben am unteren Rand */
  .suche.unten {
    position: fixed;
    z-index: 19;
    left: 50%;
    transform: translateX(-50%);
    width: min(404px, calc(100% - 36px));
    margin: 0;
    bottom: calc(12px + env(safe-area-inset-bottom));
  }
  .suche.unten.leisteunten {
    bottom: calc(12px + 56px + 14px + 12px + env(safe-area-inset-bottom));
  }
  .suche.unten.leisteunten.zweireihig {
    bottom: calc(12px + 100px + 14px + 12px + env(safe-area-inset-bottom));
  }
  .nichts {
    color: var(--text-leise);
    text-align: center;
    padding: 24px 0;
  }
  .seiten {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    overscroll-behavior-x: contain;
    margin: 0;
  }
  .seiten::-webkit-scrollbar {
    display: none;
  }
  .seitenblatt {
    flex: 0 0 100%;
    scroll-snap-align: start;
    /* Seitenrand 12 plus 6 je Kachel, Abstand der Kacheln 12: wie in Zeit Butler */
    padding: 6px 6px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .grid.drei {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }
  .kachel {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 2px;
    min-width: 0;
    aspect-ratio: 1 / 1;
    padding: 9px 6px 7px 10px;
    border: 0;
    border-radius: var(--radius);
    background: var(--kachel);
    color: var(--kachel-text);
    text-align: left;
    touch-action: pan-x pan-y;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .kn {
    font-weight: 800;
    font-size: var(--kn-size, 1.05rem);
    line-height: 1.15;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .drei .kn {
    /* Schmale Kachel (3 Spalten): Schrift so, dass «Kreditkarten» in einer Zeile bleibt */
    font-size: var(--kn-size, 0.82rem);
  }
  .kz {
    font-size: 0.85rem;
    opacity: 0.9;
  }
  .kachel.gehoben {
    box-shadow: 0 10px 28px rgb(0 0 0 / 0.35);
    transform: scale(1.04);
    opacity: 0.95;
  }
  .kachel.platzhalter {
    background: transparent;
    border: 2px dashed var(--linie);
  }
  .kachel.ohne {
    background: transparent;
    color: var(--text-leise);
    border: 2px dashed var(--linie);
    align-items: flex-start;
  }
  .punkte {
    display: flex;
    justify-content: center;
    gap: 4px;
    margin-top: 4px;
  }
  .punkt {
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    background: transparent;
  }
  .punkt::after {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--linie);
  }
  .punkt.an::after {
    background: var(--akzent);
    width: 10px;
    height: 10px;
  }
</style>
