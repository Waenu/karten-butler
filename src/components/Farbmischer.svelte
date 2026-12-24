<script lang="ts">
  import { MIN_HELLIGKEIT, hsvZuRgb, type Hsv } from '../lib/farben';

  // Farbmischer nach Vorlage von Max Butler: Feld mit Farbton (waagrecht) und Sättigung (senkrecht), darunter die Helligkeit.
  // `onAendern` kommt laufend, `onFertig` beim Loslassen.
  let { wert, onAendern, onFertig }: { wert: Hsv; onAendern: (c: Hsv) => void; onFertig: (c: Hsv) => void } = $props();

  let feld: HTMLElement | undefined = $state();
  // Mit dem Finger zählt nur ein Tipp oder ein waagrechtes Ziehen. Senkrechtes Wischen scrollt die Seite und ändert nichts.
  let zieht = false;
  let aktiv = false;
  let startX = 0;
  let startY = 0;
  let vorher: Hsv | undefined;

  function ausPunkt(e: PointerEvent): Hsv {
    const r = feld!.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    return { h: Math.min(359, x * 360), s: (1 - y) * 100, v: wert.v };
  }
  function uebernimm(e: PointerEvent) {
    aktiv = true;
    onAendern(ausPunkt(e));
  }
  function runter(e: PointerEvent) {
    zieht = true;
    aktiv = false;
    vorher = wert;
    startX = e.clientX;
    startY = e.clientY;
    if (e.pointerType === 'mouse') {
      feld!.setPointerCapture(e.pointerId);
      uebernimm(e);
    }
  }
  function bewegt(e: PointerEvent) {
    if (!zieht) return;
    if (!aktiv && Math.abs(e.clientX - startX) > 8 && Math.abs(e.clientX - startX) > Math.abs(e.clientY - startY)) {
      feld!.setPointerCapture(e.pointerId);
      uebernimm(e);
    } else if (aktiv) onAendern(ausPunkt(e));
  }
  function hoch(e: PointerEvent) {
    if (!zieht) return;
    zieht = false;
    if (!aktiv && Math.abs(e.clientX - startX) < 8 && Math.abs(e.clientY - startY) < 8) uebernimm(e);
    if (aktiv) onFertig(ausPunkt(e));
  }
  function abbruch() {
    // Die Seite wurde gescrollt: nichts ändern, schon Übernommenes zurücknehmen.
    if (!zieht) return;
    zieht = false;
    if (aktiv && vorher) onAendern(vorher);
    aktiv = false;
  }
  const rgb = $derived(hsvZuRgb({ h: wert.h, s: wert.s, v: 100 }).map(Math.round).join(' '));
</script>

<div class="mischer">
  <div
    bind:this={feld}
    class="mfeld"
    role="slider"
    tabindex="0"
    aria-label="Farbton und Sättigung"
    aria-valuetext="Farbton {Math.round(wert.h)} Grad, Sättigung {Math.round(wert.s)} Prozent"
    aria-valuenow={Math.round(wert.h)}
    style="filter:brightness({wert.v / 100})"
    onpointerdown={runter}
    onpointermove={bewegt}
    onpointerup={hoch}
    onpointercancel={abbruch}
  >
    <span class="mpunkt" style="left:{(wert.h / 360) * 100}%;top:{(1 - wert.s / 100) * 100}%;background:rgb({rgb})"></span>
  </div>
  <label class="hlabel" for="mhell">Helligkeit {Math.round(wert.v)} %</label>
  <input
    id="mhell"
    class="mhell"
    type="range"
    min={MIN_HELLIGKEIT}
    max="100"
    step="1"
    value={Math.round(wert.v)}
    aria-label="Helligkeit"
    oninput={(e) => onAendern({ ...wert, v: Number(e.currentTarget.value) })}
    onchange={(e) => onFertig({ ...wert, v: Number(e.currentTarget.value) })}
  />
</div>

<style>
  .mischer {
    margin: 8px 0 12px;
  }
  .mfeld {
    position: relative;
    height: 150px;
    border-radius: var(--radius);
    touch-action: pan-y;
    cursor: crosshair;
    background:
      linear-gradient(to top, #fff, rgba(255, 255, 255, 0)),
      linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  }
  .mpunkt {
    position: absolute;
    width: 22px;
    height: 22px;
    margin: -11px 0 0 -11px;
    border-radius: 50%;
    border: 3px solid #fff;
    box-shadow: 0 0 0 1.5px #000;
    pointer-events: none;
  }
  .hlabel {
    display: block;
    margin-top: 8px;
    color: var(--text-leise);
    font-size: 0.9rem;
  }
  .mhell {
    width: 100%;
    accent-color: var(--akzent);
    height: 36px;
  }
</style>
