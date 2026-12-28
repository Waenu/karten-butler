<script lang="ts">
  import { onMount } from 'svelte';
  import type { Karte } from '../lib/db';
  import { typInfo } from '../lib/codes';
  import { ECHT_SICHTBAR, FOTOS_SICHTBAR } from '../lib/variante';
  import { ladePxMm, speicherePxMm, PXMM_MIN, PXMM_MAX } from '../lib/geraet';
  import { ZAHLART_TEXT, abgelaufen, gruppiere } from '../lib/arten';
  import Infoknopf from './Infoknopf.svelte';
  import Fuehrerliste from './Fuehrerliste.svelte';
  import Barcode from './Barcode.svelte';

  let {
    karte,
    onBearbeiten,
    onLoeschen,
    onZurueck,
  }: { karte: Karte; onBearbeiten: () => void; onLoeschen: () => void | Promise<void>; onZurueck: () => void } = $props();

  let sicher = $state(false);
  let cvcZeigen = $state(false);
  /** Echte Grösse: Fotos in 85,6 mm Breite, geeicht mit einer echten Bankkarte */
  let echt = $state(false);
  let pxmm = $state(ladePxMm());
  const eichen = (v: number) => {
    pxmm = v;
    speicherePxMm(v);
  };
  /** Welches Foto gerade gross gezeigt wird (1 = Vorderseite, 2 = Rückseite) */
  let gross = $state<1 | 2 | null>(null);

  // Bildschirm anlassen, solange die Karte an der Kasse gezeigt wird (Wake Lock, nicht überall verfügbar).
  // Die Helligkeit kann eine Web-App nicht steuern: bitte am Handy selbst hochstellen.
  onMount(() => {
    let sperre: WakeLockSentinel | null = null;
    let aktiv = true;
    async function anfordern() {
      try {
        if (aktiv && 'wakeLock' in navigator && document.visibilityState === 'visible') {
          sperre = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Ohne Wake Lock geht die App trotzdem, der Bildschirm dunkelt dann nach der üblichen Zeit ab.
      }
    }
    const sichtbar = () => void anfordern();
    document.addEventListener('visibilitychange', sichtbar);
    void anfordern();
    return () => {
      aktiv = false;
      document.removeEventListener('visibilitychange', sichtbar);
      void sperre?.release().catch(() => {});
    };
  });
</script>

<header class="kopf">
  <button class="knopf zurueck" onclick={onZurueck} aria-label="Zurück zur Liste">‹ Zurück</button>
</header>

<h1 class="st-name" style:--sb="1.5rem" style:--farbe={karte.farbe}><span class="punkt" aria-hidden="true"></span>{karte.name}</h1>

{#if karte.art === 'bank'}
  <dl class="bank" data-bankdaten>
    {#if karte.nummer}<dt>Kartennummer</dt><dd class="gross st-nr" style:--sb="1.25rem" data-bank-nr>{gruppiere(karte.nummer)}</dd>{/if}
    {#if karte.bank?.inhaber}<dt>Name auf der Karte</dt><dd>{karte.bank.inhaber}</dd>{/if}
    {#if karte.bank?.bank}<dt>Bank</dt><dd>{karte.bank.bank}</dd>{/if}
    {#if karte.bank?.zahlart}
      <dt>Art</dt>
      <dd>{ZAHLART_TEXT[karte.bank.zahlart].name}
        <Infoknopf titel={ZAHLART_TEXT[karte.bank.zahlart].name}><span>{ZAHLART_TEXT[karte.bank.zahlart].erklaerung}</span></Infoknopf>
      </dd>
    {/if}
    {#if karte.bank?.ablauf}<dt>Gültig bis</dt><dd class:abgelaufen={abgelaufen(karte.bank.ablauf)}>{karte.bank.ablauf}{abgelaufen(karte.bank.ablauf) ? ' (abgelaufen)' : ''}</dd>{/if}
    {#if karte.bank?.cvc}
      <dt>CVC</dt>
      <dd><button class="knopf klein" type="button" onclick={() => (cvcZeigen = !cvcZeigen)} data-cvc aria-pressed={cvcZeigen}>{cvcZeigen ? karte.bank.cvc : '••• anzeigen'}</button></dd>
    {/if}
    {#if karte.bank?.iban}<dt>IBAN</dt><dd data-bank-iban>{karte.bank.iban.replace(/(.{4})/g, '$1 ').trim()}</dd>{/if}
    {#if karte.bank?.service}<dt>Kartenservice</dt><dd><a href={'tel:' + karte.bank.service.replace(/[^\d+]/g, '')}>{karte.bank.service}</a></dd>{/if}
  </dl>
{:else if karte.art === 'fuehrer'}
  <div class="fuehrer" data-fuehrer>
    <p class="kategorienzeile">
      {#each karte.kategorien ?? [] as k (k)}<span class="chip">{k}</span>{:else}<em>Keine Kategorien eingetragen.</em>{/each}
      <Infoknopf titel="Kategorien nachschlagen"><Fuehrerliste markiert={karte.kategorien ?? []} /></Infoknopf>
    </p>
  </div>
{:else if karte.nummer}
  <Barcode typ={karte.typ} nummer={karte.nummer} gross />

  <p class="nummer st-nr" style:--sb="1.25rem" aria-label="Nummer">{karte.nummer}</p>
  <p class="typ st-text">{typInfo(karte.typ).name}</p>
{:else if !(FOTOS_SICHTBAR && (karte.foto1 || karte.foto2))}
  <p class="ohne" role="note">Diese Karte hat keine Nummer und keinen Strichcode.</p>
{/if}
{#if karte.notiz}<p class="notiz st-text">{karte.notiz}</p>{/if}

{#if FOTOS_SICHTBAR && (karte.foto1 || karte.foto2)}
  {#if ECHT_SICHTBAR}<div class="echtleiste">
    <button class="knopf" onclick={() => (echt = !echt)} aria-pressed={echt} data-echt>{echt ? 'Normale Grösse' : 'Echte Grösse'}</button>
  </div>{/if}
  {#if ECHT_SICHTBAR && echt}
    <label class="eichen">
      <span>Eichen: Lege eine echte Bankkarte auf den Bildschirm und stelle so ein, dass das Foto genau gleich breit ist.</span>
      <input type="range" min={PXMM_MIN} max={PXMM_MAX} step="0.01" value={pxmm} oninput={(e) => eichen(Number(e.currentTarget.value))} data-eichen />
    </label>
  {/if}
  <div class="fotos" class:echt={ECHT_SICHTBAR && echt} style:--pxmm={pxmm}>
    {#each [1, 2] as seite (seite)}
      {@const bild = seite === 1 ? karte.foto1 : karte.foto2}
      {#if bild}
        <button class="fotobtn" class:gross={gross === seite} onclick={() => (gross = gross === seite ? null : (seite as 1 | 2))} aria-label={(seite === 1 ? 'Vorderseite' : 'Rückseite') + (gross === seite ? ' verkleinern' : ' gross zeigen')} data-foto={seite}>
          <img src={bild} alt={seite === 1 ? 'Vorderseite der Karte' : 'Rückseite der Karte'} />
          <span>{seite === 1 ? 'Vorderseite' : 'Rückseite'}</span>
        </button>
      {/if}
    {/each}
  </div>
{/if}

<div class="aktionen">
  <button class="knopf" onclick={onBearbeiten}>Bearbeiten</button>
  {#if sicher}
    <button class="knopf gefahr" onclick={() => void onLoeschen()}>Ja, löschen</button>
    <button class="knopf" onclick={() => (sicher = false)}>Nein</button>
  {:else}
    <button class="knopf gefahr" onclick={() => (sicher = true)}>Löschen</button>
  {/if}
</div>

<style>
  .bank {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 8px 14px;
    margin: 14px 0;
  }
  .bank dt {
    color: var(--text-leise);
    font-size: 0.9rem;
  }
  .bank dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .bank dd.gross {
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: 0.04em;
  }
  .bank dd.abgelaufen {
    color: var(--fehler, #b3261e);
  }
  .kategorienzeile {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin: 14px 0;
  }
  .chip {
    padding: 8px 14px;
    border: 1.5px solid var(--gold);
    border-radius: 12px;
    font-weight: 700;
    font-size: 1.1rem;
  }

  .fotos {
    display: flex;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 12px;
    margin: 14px 0;
  }
  .fotobtn {
    flex: 1 1 140px;
    align-self: flex-start;
    display: grid;
    gap: 4px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-leise);
    font-size: 0.85rem;
    text-align: left;
  }
  .fotobtn.gross {
    flex-basis: 100%;
  }
  .echtleiste {
    margin-top: 12px;
  }
  .eichen {
    display: grid;
    gap: 6px;
    margin-top: 8px;
    font-size: 0.85rem;
    color: var(--text-leise);
  }
  /* Echte Grösse: 85,6 × 53,98 mm, auch quer; passt nicht beides nebeneinander, geht es darunter weiter */
  .fotos.echt {
    flex-wrap: wrap;
    justify-content: center;
  }
  .fotos.echt .fotobtn,
  .fotos.echt .fotobtn.gross {
    flex: 0 0 auto;
  }
  .fotos.echt .fotobtn img {
    width: calc(85.6px * var(--pxmm));
    height: calc(53.98px * var(--pxmm));
    max-width: none;
  }
  .fotobtn img {
    width: 100%;
    aspect-ratio: 85.6 / 53.98;
    object-fit: cover;
    border-radius: 3.5%;
    border: 1px solid var(--linie);
  }
  /* Quer gehalten: die Kartenfotos nebeneinander so gross, wie die Höhe es erlaubt */
  @media (orientation: landscape) {
    .fotos {
      flex-wrap: nowrap;
      justify-content: center;
    }
    .fotobtn {
      flex: 0 1 auto;
    }
    .fotos:not(.echt) .fotobtn img {
      width: auto;
      height: min(62vh, 320px);
    }
    .fotobtn.gross {
      flex-basis: auto;
    }
    .fotos:not(.echt) .fotobtn.gross img {
      height: 78vh;
    }
  }
  .kopf {
    padding: 14px 0 6px;
  }
  .zurueck {
    min-height: 44px;
    padding: 6px 14px;
  }
  h1 {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 8px 0 14px;
    font-size: 1.5rem;
    overflow-wrap: anywhere;
  }
  .punkt {
    flex: 0 0 auto;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--farbe);
  }
  .ohne {
    margin: 8px 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--flaeche);
    border: 1px solid var(--linie);
    color: var(--text-leise);
  }
  .nummer {
    margin: 14px 0 0;
    font-family: ui-monospace, Menlo, Consolas, monospace;
    font-size: 1.25rem;
    letter-spacing: 0.04em;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .typ {
    margin: 2px 0 0;
    text-align: center;
    color: var(--text-leise);
    font-size: 0.9rem;
  }
  .notiz {
    margin: 12px 0 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--flaeche);
    border: 1px solid var(--linie);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .aktionen {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 22px;
  }
</style>
