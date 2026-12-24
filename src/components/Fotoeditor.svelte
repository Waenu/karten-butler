<script lang="ts">
  import { onMount } from 'svelte';
  import { GRUNDLAGE, KARTE_VERHAELTNIS, begrenze, erzeugeKartenfoto, fuellMass, type Anpassung } from '../lib/foto';

  let {
    quelle,
    titel,
    onFertig,
    onAbbrechen,
  }: {
    /** Das Bild als Daten-Adresse */
    quelle: string;
    /** «Vorderseite» oder «Rückseite» */
    titel: string;
    onFertig: (kartenfoto: string) => void;
    onAbbrechen: () => void;
  } = $props();

  let a = $state<Anpassung>({ ...GRUNDLAGE });
  let bild = $state<HTMLImageElement>();
  let rahmen = $state<HTMLDivElement>();
  let rahmenB = $state(0);
  let rahmenH = $state(0);
  let bildB = $state(0);
  let bildH = $state(0);
  let fehler = $state('');
  let laeuft = $state(false);

  const zeigt = $derived(bildB > 0 && rahmenB > 0);
  const mass = $derived(zeigt ? fuellMass(bildB, bildH, rahmenB, rahmenH) * a.zoom : 1);
  const stil = $derived(
    zeigt
      ? `width:${bildB}px;height:${bildH}px;transform:translate(${rahmenB / 2 + a.x * rahmenB}px,${rahmenH / 2 + a.y * rahmenH}px) rotate(${a.drehung}deg) scale(${mass}) translate(${-bildB / 2}px,${-bildH / 2}px)`
      : 'visibility:hidden',
  );

  function messe() {
    if (rahmen) {
      rahmenB = rahmen.clientWidth;
      rahmenH = rahmen.clientHeight;
    }
  }
  onMount(() => {
    messe();
    const ro = new ResizeObserver(messe);
    if (rahmen) ro.observe(rahmen);
    return () => ro.disconnect();
  });
  function geladen() {
    if (!bild) return;
    bildB = bild.naturalWidth;
    bildH = bild.naturalHeight;
  }

  const setze = (n: Partial<Anpassung>) => (a = begrenze({ ...a, ...n }));
  const zoomProzent = $derived(Math.round(a.zoom * 100));

  // Ziehen verschiebt, mit zwei Fingern zoomen und drehen
  const zeiger = new Map<number, { x: number; y: number }>();
  let startAbstand = 0;
  let startWinkel = 0;
  let startA: Anpassung = { ...GRUNDLAGE };
  function abstandWinkel() {
    const [p, q] = [...zeiger.values()];
    if (!p || !q) return { d: 0, w: 0 };
    return { d: Math.hypot(q.x - p.x, q.y - p.y), w: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI };
  }
  function runter(e: PointerEvent) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zeiger.size === 2) {
      const { d, w } = abstandWinkel();
      startAbstand = d;
      startWinkel = w;
      startA = { ...a };
    }
  }
  function bewegt(e: PointerEvent) {
    const alt = zeiger.get(e.pointerId);
    if (!alt) return;
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zeiger.size === 1 && rahmenB > 0) {
      setze({ x: a.x + (e.clientX - alt.x) / rahmenB, y: a.y + (e.clientY - alt.y) / rahmenH });
    } else if (zeiger.size === 2 && startAbstand > 0) {
      const { d, w } = abstandWinkel();
      setze({ zoom: startA.zoom * (d / startAbstand), drehung: startA.drehung + (w - startWinkel) });
    }
  }
  function hoch(e: PointerEvent) {
    zeiger.delete(e.pointerId);
    if (zeiger.size === 1) {
      // Von zwei auf einen Finger: der Rest zieht weiter, ohne zu springen
      startAbstand = 0;
    }
  }

  async function fertig() {
    if (!bild || laeuft) return;
    laeuft = true;
    fehler = '';
    try {
      onFertig(erzeugeKartenfoto(bild, a));
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das Bild konnte nicht verarbeitet werden.';
    } finally {
      laeuft = false;
    }
  }
  function taste(e: KeyboardEvent) {
    if (e.key === 'Escape') onAbbrechen();
  }
</script>

<svelte:window onkeydown={taste} />

<div class="editor" role="dialog" aria-modal="true" aria-label={'Foto anpassen: ' + titel}>
  <div class="innen">
    <h2>{titel} anpassen</h2>
    <p class="tipp">Der Rahmen hat das Format einer Bankkarte (85,6 × 54 mm). Mit dem Finger verschieben, mit zwei Fingern zoomen und drehen.</p>

    <div class="rahmen" role="group" aria-label="Kartenrahmen, ziehen zum Verschieben" bind:this={rahmen} style:aspect-ratio={KARTE_VERHAELTNIS} data-rahmen onpointerdown={runter} onpointermove={bewegt} onpointerup={hoch} onpointercancel={hoch}>
      <img bind:this={bild} src={quelle} alt="Foto zum Anpassen" style={stil} onload={geladen} draggable="false" />
      <div class="gitter" aria-hidden="true"></div>
    </div>

    <div class="regler">
      <div class="reihe">
        <span class="name">Zoom <strong data-zoomwert>{zoomProzent} %</strong></span>
        <button class="knopf klein" type="button" aria-label="Zoom 1 Prozent kleiner" data-zoom-minus onclick={() => setze({ zoom: a.zoom - 0.01 })}>−1 %</button>
        <input type="range" min={20} max={600} step={1} value={zoomProzent} aria-label="Zoom in Prozent" data-zoom oninput={(e) => setze({ zoom: Number(e.currentTarget.value) / 100 })} />
        <button class="knopf klein" type="button" aria-label="Zoom 1 Prozent grösser" data-zoom-plus onclick={() => setze({ zoom: a.zoom + 0.01 })}>+1 %</button>
      </div>
      <div class="reihe">
        <span class="name">Drehung <strong data-drehwert>{a.drehung} °</strong></span>
        <button class="knopf klein" type="button" aria-label="1 Grad gegen den Uhrzeigersinn" data-dreh-minus onclick={() => setze({ drehung: a.drehung - 1 })}>−1 °</button>
        <input type="range" min={-180} max={180} step={1} value={a.drehung} aria-label="Drehung in Grad" data-dreh oninput={(e) => setze({ drehung: Number(e.currentTarget.value) })} />
        <button class="knopf klein" type="button" aria-label="1 Grad im Uhrzeigersinn" data-dreh-plus onclick={() => setze({ drehung: a.drehung + 1 })}>+1 °</button>
      </div>
      <div class="zusatz">
        <button class="knopf klein" type="button" data-90-links onclick={() => setze({ drehung: a.drehung - 90 })}>↺ 90 °</button>
        <button class="knopf klein" type="button" data-90-rechts onclick={() => setze({ drehung: a.drehung + 90 })}>↻ 90 °</button>
        <button class="knopf klein" type="button" data-reset onclick={() => (a = { ...GRUNDLAGE })}>Zurücksetzen</button>
      </div>
    </div>

    {#if fehler}<p class="meldung" role="alert">{fehler}</p>{/if}
    <div class="aktionen">
      <button class="knopf haupt" type="button" data-uebernehmen disabled={!zeigt || laeuft} onclick={() => void fertig()}>Übernehmen</button>
      <button class="knopf" type="button" onclick={onAbbrechen}>Abbrechen</button>
    </div>
  </div>
</div>

<style>
  .editor {
    position: fixed;
    inset: 0;
    z-index: 60;
    overflow-y: auto;
    background: var(--bg);
  }
  .innen {
    max-width: 440px;
    margin: 0 auto;
    padding: 28px 14px 24px;
    display: grid;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 1.3rem;
  }
  .tipp {
    margin: 0;
    color: var(--text-leise);
    font-size: 0.9rem;
  }
  .rahmen {
    position: relative;
    width: 100%;
    overflow: hidden;
    border-radius: 3.5%;
    background: #fff;
    border: 1.5px solid var(--gold);
    touch-action: none;
    cursor: grab;
    user-select: none;
  }
  .rahmen img {
    position: absolute;
    left: 0;
    top: 0;
    max-width: none;
    transform-origin: 0 0;
    pointer-events: none;
  }
  .gitter {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      linear-gradient(to right, transparent calc(33.33% - 0.5px), rgb(255 255 255 / 0.55) calc(33.33% - 0.5px), rgb(255 255 255 / 0.55) calc(33.33% + 0.5px), transparent calc(33.33% + 0.5px), transparent calc(66.66% - 0.5px), rgb(255 255 255 / 0.55) calc(66.66% - 0.5px), rgb(255 255 255 / 0.55) calc(66.66% + 0.5px), transparent calc(66.66% + 0.5px)),
      linear-gradient(to bottom, transparent calc(33.33% - 0.5px), rgb(255 255 255 / 0.55) calc(33.33% - 0.5px), rgb(255 255 255 / 0.55) calc(33.33% + 0.5px), transparent calc(33.33% + 0.5px), transparent calc(66.66% - 0.5px), rgb(255 255 255 / 0.55) calc(66.66% - 0.5px), rgb(255 255 255 / 0.55) calc(66.66% + 0.5px), transparent calc(66.66% + 0.5px));
    mix-blend-mode: difference;
  }
  .regler {
    display: grid;
    gap: 10px;
  }
  .reihe {
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-template-areas: 'name name name' 'minus regler plus';
    gap: 6px 8px;
    align-items: center;
  }
  .name {
    grid-area: name;
    color: var(--text-leise);
    font-size: 0.9rem;
  }
  .name strong {
    color: var(--text);
  }
  .reihe input[type='range'] {
    grid-area: regler;
    width: 100%;
    min-height: 44px;
  }
  .reihe button:first-of-type {
    grid-area: minus;
  }
  .reihe button:last-of-type {
    grid-area: plus;
  }
  .zusatz {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .aktionen {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
</style>
