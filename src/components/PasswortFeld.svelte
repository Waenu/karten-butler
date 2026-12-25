<script lang="ts">
  import Symbol from './Symbol.svelte';
  import { maskiere, tippe } from '../lib/passwortfeld';

  /**
   * Passwortfeld mit Anzeige des zuletzt getippten Zeichens (wie bei Handy-Tastaturen). Mit `zeigen` ist der ganze Text sichtbar.
   * Das echte Passwort liegt in `wert`, das Feld selbst enthält nur die Anzeige (Punkte und das letzte Zeichen).
   */
  let {
    wert = $bindable(''),
    zeigen = $bindable(false),
    name = '',
    beschriftung = '',
  }: { wert: string; zeigen?: boolean; name?: string; beschriftung?: string } = $props();

  const KURZ_MS = 1200;
  let feld = $state<HTMLInputElement>();
  let offen = $state<{ von: number; bis: number } | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const anzeige = $derived(zeigen ? wert : maskiere(wert, offen));

  function eingabe(e: Event) {
    const el = e.currentTarget as HTMLInputElement;
    const r = tippe(wert, anzeige, el.value);
    wert = r.wert;
    offen = r.neu;
    clearTimeout(timer);
    if (r.neu) timer = setTimeout(() => (offen = null), KURZ_MS);
    // Das Feld zeigt immer die berechnete Anzeige; die Schreibmarke bleibt hinter dem Eingefügten.
    const pos = r.neu ? r.neu.bis : Math.min(wert.length, (el.selectionStart ?? wert.length));
    queueMicrotask(() => {
      if (!feld) return;
      feld.value = zeigen ? wert : maskiere(wert, offen);
      feld.setSelectionRange(pos, pos);
    });
  }
  $effect(() => () => clearTimeout(timer));
</script>

<div class="pw">
<input
  bind:this={feld}
  type="text"
  value={anzeige}
  oninput={eingabe}
  {name}
  aria-label={beschriftung || undefined}
  autocomplete="off"
  autocapitalize="off"
  autocorrect="off"
  spellcheck="false"
  inputmode="text"
  data-pwfeld
  data-zeigen={zeigen}
/>
<button class="auge" type="button" data-pw-auge aria-pressed={zeigen} aria-label={zeigen ? 'Passwort verbergen' : 'Passwort anzeigen'} onclick={() => (zeigen = !zeigen)}>
  <Symbol name={zeigen ? 'augezu' : 'auge'} />
</button>
</div>

<style>
  .pw {
    position: relative;
  }
  .auge {
    position: absolute;
    right: 4px;
    top: 50%;
    transform: translateY(-50%);
    width: 44px;
    height: 40px;
    display: grid;
    place-items: center;
    border: 0;
    background: transparent;
    color: var(--akzent);
  }
  .auge :global(svg) {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  input {
    padding-right: 52px !important;
    width: 100%;
    min-height: 48px;
    padding: 10px 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--bg);
    font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
    letter-spacing: 0.04em;
  }
</style>
