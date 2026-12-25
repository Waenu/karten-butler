<script lang="ts">
  import { onMount } from 'svelte';
  import { VERSCHIEBEN_SICHTBAR } from '../lib/variante';
  import Infoknopf from './Infoknopf.svelte';
  import { GRUNDLAGE, KARTE_VERHAELTNIS, TRAPEZ_MAX, begrenze, entzerre, erzeugeKartenfoto, fuellMass, passeEin, trapezEcken, zeichneAngepasst, type Anpassung } from '../lib/foto';
  import { erkenneKarte } from '../lib/kartenerkennung';

  let {
    quelle,
    titel,
    automatisch = false,
    onFertig,
    onAbbrechen,
  }: {
    /** Das Bild als Daten-Adresse */
    quelle: string;
    /** «Vorderseite» oder «Rückseite» */
    titel: string;
    /** Beim Öffnen gleich versuchen, die Karte im Foto zu finden und einzupassen */
    automatisch?: boolean;
    onFertig: (kartenfoto: string) => void;
    onAbbrechen: () => void;
  } = $props();

  let a = $state<Anpassung>({ ...GRUNDLAGE });
  let vorschau = $state<HTMLCanvasElement>();
  const trapez = $derived(a.trapezV !== 0 || a.trapezH !== 0);
  const vorz = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

  // Mit Trapezkorrektur zeigt die Vorschau das entzerrte Ergebnis (gleiche Rechnung wie beim Speichern, nur kleiner)
  let zeichnet = 0;
  $effect(() => {
    const aktuell = { ...a };
    const sichtbar = trapez && zeigt && !!vorschau && !!bild;
    cancelAnimationFrame(zeichnet);
    if (!sichtbar || !vorschau || !bild) return;
    zeichnet = requestAnimationFrame(() => {
      if (!vorschau || !bild) return;
      const W = Math.max(16, Math.round(rahmenB));
      const H = Math.max(16, Math.round(rahmenH));
      const roh = document.createElement('canvas');
      roh.width = W;
      roh.height = H;
      const rz = roh.getContext('2d', { willReadFrequently: true });
      const vz = vorschau.getContext('2d');
      if (!rz || !vz) return;
      rz.fillStyle = '#fff';
      rz.fillRect(0, 0, W, H);
      zeichneAngepasst(rz, bild, bildB, bildH, W, H, aktuell);
      const q = rz.getImageData(0, 0, W, H);
      const ziel = vz.createImageData(W, H);
      entzerre(q.data, W, H, ziel.data, W, H, trapezEcken(aktuell.trapezV, aktuell.trapezH));
      vorschau.width = W;
      vorschau.height = H;
      vz.putImageData(ziel, 0, 0);
    });
    return () => cancelAnimationFrame(zeichnet);
  });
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
  let hinweis = $state('');
  /** Sucht die Karte im Bild (verkleinerte Fassung) und passt sie in den Rahmen ein. */
  function einpassen(still = false) {
    if (!bild || bildB === 0 || rahmenB === 0) return;
    const f = Math.min(1, 256 / Math.max(bildB, bildH));
    const w = Math.max(16, Math.round(bildB * f));
    const h = Math.max(16, Math.round(bildH * f));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const z = c.getContext('2d', { willReadFrequently: true });
    if (!z) return;
    z.drawImage(bild, 0, 0, w, h);
    let k = null;
    try {
      k = erkenneKarte(z.getImageData(0, 0, w, h).data, w, h);
    } catch {
      k = null;
    }
    if (!k) {
      hinweis = still ? 'Die Karte wurde nicht sicher erkannt. Bitte von Hand einpassen oder «Automatisch einpassen» nochmals versuchen.' : 'Die Karte wurde im Bild nicht sicher erkannt (die Karte muss sich vom Hintergrund abheben). Bitte von Hand einpassen.';
      return;
    }
    a = passeEin({ cx: k.cx / f, cy: k.cy / f, laenge: k.laenge / f, breite: k.breite / f, winkel: k.winkel }, bildB, bildH, rahmenB, rahmenH);
    hinweis = 'Karte erkannt und eingepasst. Du kannst jetzt von Hand nachstellen. Schräge Aufnahmen entzerrt die App nicht.';
  }
  function geladen() {
    if (!bild) return;
    bildB = bild.naturalWidth;
    bildH = bild.naturalHeight;
    messe();
    if (automatisch) einpassen(true);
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
    <p class="tipp">Rahmen in Bankkartenformat.<Infoknopf titel="Foto anpassen"><span>Der Rahmen hat das Format einer Bankkarte (85,6 × 54 mm). Mit dem Finger verschieben, mit zwei Fingern zoomen und drehen. Tipp: Fotografiere die Karte aus 20 bis 30 cm Abstand und lass die App sie einpassen, dann bleibt das Foto scharf.</span></Infoknopf></p>

    <div class="rahmen" role="group" aria-label="Kartenrahmen, ziehen zum Verschieben" bind:this={rahmen} style:aspect-ratio={KARTE_VERHAELTNIS} data-rahmen onpointerdown={runter} onpointermove={bewegt} onpointerup={hoch} onpointercancel={hoch}>
      <img bind:this={bild} src={quelle} alt="Foto zum Anpassen" style={stil} onload={geladen} draggable="false" class:verdeckt={trapez} />
      <canvas bind:this={vorschau} class="vorschau" class:an={trapez} data-vorschau aria-hidden="true"></canvas>
      <div class="gitter" aria-hidden="true"></div>
    </div>

    <div class="regler">
      <div class="reihe">
        <span class="name">Zoom <strong data-zoomwert>{zoomProzent} %</strong></span>
        <button class="knopf klein" type="button" aria-label="Zoom 1 Prozent kleiner" data-zoom-minus onclick={() => setze({ zoom: a.zoom - 0.01 })}>−1 %</button>
        <input type="range" min={20} max={600} step={1} value={zoomProzent} aria-label="Zoom in Prozent" data-zoom oninput={(e) => setze({ zoom: Number(e.currentTarget.value) / 100 })} />
        <button class="knopf klein" type="button" aria-label="Zoom 1 Prozent grösser" data-zoom-plus onclick={() => setze({ zoom: a.zoom + 0.01 })}>+1 %</button>
      </div>
      {#if VERSCHIEBEN_SICHTBAR}
        <div class="reihe pfeile" data-pfeile>
          <span class="name">Verschieben <strong data-pos>{Math.round(a.x * 100)} / {Math.round(a.y * 100)} %</strong></span>
          <button class="knopf klein" type="button" aria-label="Bild 1 Prozent nach links" data-pf-links onclick={() => setze({ x: a.x - 0.01 })}>←</button>
          <button class="knopf klein" type="button" aria-label="Bild 1 Prozent nach oben" data-pf-oben onclick={() => setze({ y: a.y - 0.01 })}>↑</button>
          <button class="knopf klein" type="button" aria-label="Bild 1 Prozent nach unten" data-pf-unten onclick={() => setze({ y: a.y + 0.01 })}>↓</button>
          <button class="knopf klein" type="button" aria-label="Bild 1 Prozent nach rechts" data-pf-rechts onclick={() => setze({ x: a.x + 0.01 })}>→</button>
        </div>
      {/if}
      <div class="reihe">
        <span class="name">Drehung <strong data-drehwert>{a.drehung} °</strong></span>
        <button class="knopf klein" type="button" aria-label="1 Grad gegen den Uhrzeigersinn" data-dreh-minus onclick={() => setze({ drehung: a.drehung - 1 })}>−1 °</button>
        <input type="range" min={-180} max={180} step={1} value={a.drehung} aria-label="Drehung in Grad" data-dreh oninput={(e) => setze({ drehung: Number(e.currentTarget.value) })} />
        <button class="knopf klein" type="button" aria-label="1 Grad im Uhrzeigersinn" data-dreh-plus onclick={() => setze({ drehung: a.drehung + 1 })}>+1 °</button>
      </div>
      <div class="reihe">
        <span class="name">Trapez oben/unten <strong data-tvwert>{vorz(a.trapezV)} %</strong></span>
        <button class="knopf klein" type="button" aria-label="Trapez oben/unten um 1 verringern" data-tv-minus onclick={() => setze({ trapezV: a.trapezV - 1 })}>−1</button>
        <input type="range" min={-TRAPEZ_MAX} max={TRAPEZ_MAX} step={1} value={a.trapezV} aria-label="Trapez oben/unten in Prozent" data-tv oninput={(e) => setze({ trapezV: Number(e.currentTarget.value) })} />
        <button class="knopf klein" type="button" aria-label="Trapez oben/unten um 1 erhöhen" data-tv-plus onclick={() => setze({ trapezV: a.trapezV + 1 })}>+1</button>
      </div>
      <div class="reihe">
        <span class="name">Trapez links/rechts <strong data-thwert>{vorz(a.trapezH)} %</strong></span>
        <button class="knopf klein" type="button" aria-label="Trapez links/rechts um 1 verringern" data-th-minus onclick={() => setze({ trapezH: a.trapezH - 1 })}>−1</button>
        <input type="range" min={-TRAPEZ_MAX} max={TRAPEZ_MAX} step={1} value={a.trapezH} aria-label="Trapez links/rechts in Prozent" data-th oninput={(e) => setze({ trapezH: Number(e.currentTarget.value) })} />
        <button class="knopf klein" type="button" aria-label="Trapez links/rechts um 1 erhöhen" data-th-plus onclick={() => setze({ trapezH: a.trapezH + 1 })}>+1</button>
      </div>
      <p class="tipp">Trapez gegen schräge Aufnahmen<Infoknopf titel="Trapez"><span>Ist die obere Kante der Karte im Bild kürzer als die untere (Aufnahme von unten), erhöhst du «oben/unten» (+), bis die Kanten parallel sind. Dasselbe seitlich bei «links/rechts» (+ = linke Kante kürzer). Erst Zoom, Drehung und Lage einstellen, dann das Trapez. Ein Schritt ist 1 % der Kartenbreite beziehungsweise -höhe.</span></Infoknopf></p>
      <div class="zusatz">
        <button class="knopf klein" type="button" data-90-links onclick={() => setze({ drehung: a.drehung - 90 })}>↺ 90 °</button>
        <button class="knopf klein" type="button" data-90-rechts onclick={() => setze({ drehung: a.drehung + 90 })}>↻ 90 °</button>
        <button class="knopf klein" type="button" data-auto onclick={() => einpassen()}>Automatisch einpassen</button>
        <button class="knopf klein" type="button" data-reset onclick={() => ((a = { ...GRUNDLAGE }), (hinweis = ''))}>Zurücksetzen</button>
      </div>
    </div>

    {#if hinweis}<p class="tipp" role="status" data-hinweis>{hinweis}</p>{/if}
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
    overflow-x: hidden;
    background: var(--bg);
  }
  .innen {
    max-width: 440px;
    margin: 0 auto;
    padding: 28px 14px 0;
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
    position: sticky;
    top: 8px;
    z-index: 3;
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
  .rahmen img.verdeckt {
    visibility: hidden;
  }
  .vorschau {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: none;
    pointer-events: none;
  }
  .vorschau.an {
    display: block;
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
  /* Vier gleich breite Pfeilknöpfe unter der Beschriftung */
  .reihe.pfeile {
    grid-template-columns: repeat(4, 1fr);
    grid-template-areas: 'name name name name';
  }
  .reihe.pfeile button:first-of-type,
  .reihe.pfeile button:last-of-type {
    grid-area: auto;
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
    position: sticky;
    bottom: 0;
    z-index: 2;
    background: var(--bg);
    padding: 10px 0 calc(10px + env(safe-area-inset-bottom));
    margin-top: 4px;
  }
  .innen {
    min-width: 0;
  }
  .reihe > * {
    min-width: 0;
  }
</style>
