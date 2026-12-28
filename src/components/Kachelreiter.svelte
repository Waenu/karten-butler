<script lang="ts">
  import { ALLE_RUBRIKEN_SICHTBAR } from '../lib/variante';
  import { FARBEN, type Rubrik, type RubrikEntwurf } from '../lib/db';
  import { hexZuHsv, hsvZuHex, kachelStil, type Hsv } from '../lib/farben';
  import Farbmischer from './Farbmischer.svelte';
  import KachelSymbol, { symbolDerRubrik, symbolFuerRubrik } from './KachelSymbol.svelte';
  import { KACHEL_SYMBOLE } from '../lib/kachelSymbole';
  import { MAXSTIL } from '../lib/variante';

  // Reiter «Kacheln» wie in Zeit Butler (0.29.0.0): oben alle Kacheln zum Auswählen, darunter Name, Sichtbarkeit und Farbe der gewählten Kachel.
  let {
    rubriken,
    zahlen,
    meineFarben,
    onMerken,
    onVergessen,
    onSpeichern,
    onLoeschen,
  }: {
    rubriken: Rubrik[];
    zahlen: Record<string, number>;
    meineFarben: string[];
    onMerken: (hex: string) => void | Promise<void>;
    onVergessen: (hex: string) => void | Promise<void>;
    onSpeichern: (e: RubrikEntwurf, id?: string) => Promise<Rubrik>;
    onLoeschen: (id: string) => void | Promise<void>;
  } = $props();

  let gewaehlt = $state<string | undefined>(undefined);
  const aktuell = $derived(rubriken.find((r) => r.id === gewaehlt) ?? rubriken[0]);
  let name = $state('');
  let mischer = $state<Hsv>({ h: 0, s: 0, v: 100 });
  let farbe = $state<string>(FARBEN[5]);
  let sicher = $state(false);
  let meldung = $state('');
  let laeuft = $state(false);

  // Beim Wechsel der Auswahl die Felder neu füllen (nicht bei jedem Speichern, sonst springt der Mischer)
  let geladenFuer = '';
  $effect(() => {
    const r = aktuell;
    if (r && r.id !== geladenFuer) {
      geladenFuer = r.id;
      name = r.name;
      farbe = r.farbe;
      mischer = hexZuHsv(r.farbe);
      sicher = false;
      meldung = '';
    }
  });

  const gleich = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const gemerkt = $derived(meineFarben.some((f) => gleich(f, farbe)));
  const zahlText = (n: number) => (n === 0 ? 'Noch leer' : n === 1 ? '1 Karte' : `${n} Karten`);

  async function speichere(teil: Partial<RubrikEntwurf>) {
    const r = aktuell;
    if (!r || laeuft) return;
    laeuft = true;
    meldung = '';
    try {
      await onSpeichern({ name: r.name, farbe: r.farbe, versteckt: r.versteckt, symbol: r.symbol, ...teil }, r.id);
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
    }
  }
  function nameFertig() {
    const t = name.trim();
    if (t === '') {
      name = aktuell?.name ?? '';
      meldung = 'Der Name darf nicht leer sein.';
      return;
    }
    if (t !== aktuell?.name) void speichere({ name: t });
  }
  function waehleFarbe(hex: string) {
    farbe = hex;
    mischer = hexZuHsv(hex);
    void speichere({ farbe: hex });
  }
  function mische(c: Hsv) {
    mischer = c;
    farbe = hsvZuHex(c);
  }
  function mischeFertig(c: Hsv) {
    mische(c);
    void speichere({ farbe: hsvZuHex(c) });
  }
  async function neu() {
    if (laeuft) return;
    laeuft = true;
    try {
      const r = await onSpeichern({ name: 'Neue Rubrik', farbe: FARBEN[5] });
      gewaehlt = r.id;
    } finally {
      laeuft = false;
    }
  }
  async function loeschen() {
    const r = aktuell;
    if (!r) return;
    laeuft = true;
    try {
      await onLoeschen(r.id);
      gewaehlt = undefined;
      geladenFuer = '';
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
    } finally {
      laeuft = false;
      sicher = false;
    }
  }
</script>

<div class="raster" data-kachelraster role="listbox" aria-label="Kacheln">
  {#each rubriken as r (r.id)}
    <button
      class="mini"
      class:gewaehlt={aktuell?.id === r.id}
      class:versteckt={r.versteckt}
      style={kachelStil(aktuell?.id === r.id ? farbe : r.farbe)}
      role="option"
      aria-selected={aktuell?.id === r.id}
      data-kachel-id={r.id}
      onclick={() => (gewaehlt = r.id)}
    >
      {#if MAXSTIL}<KachelSymbol name={symbolDerRubrik(aktuell?.id === r.id ? { name: name || r.name, symbol: r.symbol } : r)} />{/if}
      <span class="mn">{aktuell?.id === r.id ? name || r.name : r.name}</span>
      {#if r.versteckt}<span class="mv">versteckt</span>{/if}
    </button>
  {/each}
</div>
<button class={["knopf", "voll", !MAXSTIL && "haupt"]} type="button" data-rubrik-neu onclick={() => void neu()} disabled={laeuft}>{MAXSTIL ? 'Neue Kachel hinzufügen' : '＋ Neue Rubrik'}</button>
{#if MAXSTIL}<p class="maxhinweis">Tippe eine Kachel an, dann änderst du sie hier. Auf der Startseite hält man eine Kachel nur noch zum Verschieben.</p>{/if}

{#if aktuell}
  <section class="bearbeiten" data-kachelbearbeiten>
    <label class="feld">
      <span>Name</span>
      <input type="text" bind:value={name} maxlength="60" autocomplete="off" aria-label="Name der Kachel" data-kachelname onchange={nameFertig} onblur={nameFertig} />
    </label>
    <div class="zeile">
      <div class="text"><strong>Auf der Startseite</strong><span>{ALLE_RUBRIKEN_SICHTBAR ? 'Versteckte Kacheln fehlen dort, ihre Karten bleiben unter «Alle Karten» und «Alle Rubriken» erreichbar.' : 'Versteckte Kacheln fehlen dort, ihre Karten findest du über die Suche auf der Startseite.'}</span></div>
      <button class="wertknopf" type="button" data-kachel-sichtbar onclick={() => void speichere({ versteckt: !aktuell.versteckt })}>{aktuell.versteckt ? 'Versteckt' : 'Sichtbar'}</button>
    </div>
    {#if MAXSTIL}
      <p class="titel">Symbol</p>
      <div class="symbole" data-kachel-symbole>
        <button type="button" class="symbolwahl" class:an={!aktuell.symbol} data-symbol="" aria-label="Symbol automatisch, passend zum Namen" aria-pressed={!aktuell.symbol} onclick={() => void speichere({ symbol: '' })}>Auto</button>
        {#each KACHEL_SYMBOLE as s (s)}
          <button type="button" class="symbolwahl" class:an={aktuell.symbol === s} data-symbol={s} aria-label={'Symbol ' + s} aria-pressed={aktuell.symbol === s} onclick={() => void speichere({ symbol: s })}><KachelSymbol name={s} /></button>
        {/each}
      </div>
    {/if}
    <p class="titel">Farbe</p>
    <div class="farben">
      {#each FARBEN as f (f)}
        <button type="button" class="farbe" class:an={gleich(farbe, f)} style:--f={f} aria-label={'Farbe ' + f} onclick={() => waehleFarbe(f)}></button>
      {/each}
    </div>
    <Farbmischer wert={mischer} onAendern={mische} onFertig={mischeFertig} />
    {#if meineFarben.length > 0}
      <p class="titel">Meine Farben</p>
      <div class="farben" data-meine>
        {#each meineFarben as f (f)}
          <button type="button" class="farbe" class:an={gleich(farbe, f)} style:--f={f} aria-label={'Meine Farbe ' + f} onclick={() => waehleFarbe(f)}></button>
        {/each}
      </div>
    {/if}
    {#if gemerkt}
      <button class="knopf" type="button" onclick={() => void onVergessen(farbe)}>Farbe aus «Meine Farben» entfernen</button>
    {:else}
      <button class="knopf" type="button" onclick={() => void onMerken(farbe)}>＋ Farbe merken</button>
    {/if}
    {#if meldung}<p class="meldung" role="alert">{meldung}</p>{/if}
    <div class="loeschen">
      {#if (zahlen[aktuell.id] ?? 0) > 0}
        <p class="hinweis">Löschen geht erst, wenn keine Karte mehr in dieser Rubrik liegt ({zahlText(zahlen[aktuell.id] ?? 0)}).</p>
      {:else if sicher}
        <p>Rubrik «{aktuell.name}» wirklich löschen?</p>
        <div class="aktionen">
          <button class="knopf gefahr" type="button" data-kachel-loeschen-ja disabled={laeuft} onclick={() => void loeschen()}>Ja, löschen</button>
          <button class="knopf" type="button" onclick={() => (sicher = false)}>Nein</button>
        </div>
      {:else}
        <button class="knopf gefahr" type="button" data-kachel-loeschen onclick={() => (sicher = true)}>Rubrik löschen</button>
      {/if}
    </div>
  </section>
{/if}

<style>
  .symbole {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 10px;
  }
  .symbolwahl {
    min-width: 44px;
    height: 44px;
    padding: 0 10px;
    border: 1.5px solid var(--linie);
    border-radius: 12px;
    background: var(--flaeche);
    color: var(--text);
    font-weight: 700;
    font-size: 0.8rem;
    display: grid;
    place-items: center;
  }
  .symbolwahl.an {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 18%, var(--flaeche));
  }
  .symbolwahl :global(svg.ksym) {
    width: 24px;
    height: 24px;
  }
  .raster {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 12px;
  }
  .mini {
    min-height: 72px;
    padding: 8px;
    border-radius: 14px;
    border: 2px solid transparent;
    background: var(--kachel);
    color: var(--kachel-text);
    display: grid;
    align-content: end;
    text-align: left;
    gap: 2px;
  }
  .mini.gewaehlt {
    border-color: var(--gold);
    box-shadow: 0 0 0 2px var(--gold);
  }
  .mini.versteckt {
    opacity: 0.55;
  }
  .mn {
    font-weight: 800;
    font-size: 0.85rem;
    overflow-wrap: break-word;
    hyphens: auto;
  }
  .mv {
    font-size: 0.75rem;
  }
  .bearbeiten {
    display: grid;
    gap: 12px;
    margin-top: 14px;
  }
  .feld {
    display: grid;
    gap: 4px;
  }
  .feld > span,
  .titel {
    font-size: 0.9rem;
    color: var(--text-leise);
    margin: 0;
  }
  input[type='text'] {
    width: 100%;
    min-height: 48px;
    padding: 10px 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--bg);
  }
  .zeile {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .text {
    display: grid;
    gap: 2px;
  }
  .text span {
    font-size: 0.85rem;
    color: var(--text-leise);
  }
  .farben {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .farbe {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 2px solid transparent;
    background: var(--f);
  }
  .farbe.an {
    border-color: var(--text);
    box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--gold);
  }
  .wertknopf {
    flex: 0 0 auto;
    min-width: 96px;
    height: 44px;
    padding: 0 14px;
    border: 1.5px solid var(--gold);
    border-radius: var(--radius);
    background: var(--flaeche);
    font-size: 0.88rem;
    font-weight: 700;
  }
  .voll {
    width: 100%;
  }
  .gefahr {
    background: var(--fehler-bg);
    color: var(--fehler);
  }
  .hinweis {
    margin: 0;
    font-size: 0.9rem;
    color: var(--text-leise);
  }
  .meldung {
    margin: 0;
    color: var(--fehler, #b3261e);
  }
  .aktionen {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  .loeschen {
    margin-top: 6px;
  }
</style>
