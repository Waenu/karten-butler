<script lang="ts">
  import { untrack } from 'svelte';
  import { FARBEN, type Rubrik, type RubrikEntwurf } from '../lib/db';
  import { hexZuHsv, hsvZuHex, kachelStil, type Hsv } from '../lib/farben';
  import Farbmischer from './Farbmischer.svelte';

  let {
    rubrik,
    anzahlKarten = 0,
    meineFarben = [],
    onMerken,
    onVergessen,
    onSpeichern,
    onLoeschen,
    onAbbrechen,
  }: {
    rubrik?: Rubrik;
    /** Karten in dieser Rubrik: Nur eine leere Rubrik lässt sich löschen. */
    anzahlKarten?: number;
    /** «Meine Farben», neuste zuerst */
    meineFarben?: string[];
    onMerken?: (hex: string) => void | Promise<void>;
    onVergessen?: (hex: string) => void | Promise<void>;
    onSpeichern: (e: RubrikEntwurf) => void | Promise<void>;
    onLoeschen?: () => void | Promise<void>;
    onAbbrechen: () => void;
  } = $props();

  // Startwerte aus der bestehenden Rubrik (Bearbeiten) oder neu. Die Rubrik ändert sich während des Bearbeitens nicht.
  const start = untrack(() => rubrik);
  let name = $state(start?.name ?? '');
  let farbe = $state<string>(start?.farbe ?? FARBEN[5]);
  let mischer = $state<Hsv>(hexZuHsv(start?.farbe ?? FARBEN[5]));
  let meldung = $state('');
  let laeuft = $state(false);
  let sicher = $state(false);
  let nameFeld = $state<HTMLInputElement>();

  function waehle(hex: string) {
    farbe = hex;
    mischer = hexZuHsv(hex);
  }
  function mische(c: Hsv) {
    mischer = c;
    farbe = hsvZuHex(c);
  }

  const gleich = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const gemerkt = $derived(meineFarben.some((f) => gleich(f, farbe)));

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    if (name.trim() === '') {
      meldung = 'Speichern nicht möglich. Der Name fehlt.';
      nameFeld?.focus();
      return;
    }
    meldung = '';
    if (laeuft) return;
    laeuft = true;
    try {
      await onSpeichern({ name: name.trim(), farbe });
    } finally {
      laeuft = false;
    }
  }
  async function loeschen() {
    laeuft = true;
    try {
      await onLoeschen?.();
    } catch (e) {
      meldung = e instanceof Error ? e.message : String(e);
      sicher = false;
    } finally {
      laeuft = false;
    }
  }
</script>

<header class="kopf">
  <button class="knopf" type="button" onclick={onAbbrechen} aria-label="Abbrechen">‹ Abbrechen</button>
</header>

<h1>{rubrik ? 'Rubrik ändern' : 'Neue Rubrik'}</h1>

<div class="probe" style={kachelStil(farbe)} aria-label="Vorschau der Kachel">
  <span class="pn">{name.trim() || 'Name'}</span>
  <span class="pz">{anzahlKarten === 1 ? '1 Karte' : anzahlKarten > 0 ? `${anzahlKarten} Karten` : 'Noch leer'}</span>
</div>

<form onsubmit={speichern} novalidate>
  <label>
    <span>Name</span>
    <input type="text" bind:this={nameFeld} bind:value={name} placeholder="z. B. Reisen" autocomplete="off" maxlength="60" />
  </label>

  <fieldset>
    <legend>Farbe</legend>
    <div class="farben">
      {#each FARBEN as f (f)}
        <button type="button" class="farbe" class:an={farbe.toLowerCase() === f.toLowerCase()} style:--f={f} aria-label={'Farbe ' + f} onclick={() => waehle(f)}></button>
      {/each}
    </div>
    <Farbmischer wert={mischer} onAendern={mische} onFertig={mische} />
    <div class="eigene">
      <span class="eigen-titel">Meine Farben</span>
      {#if meineFarben.length === 0}
        <p class="hinweis">Noch keine gemerkt. Mische eine Farbe und tippe auf «＋ Farbe merken».</p>
      {:else}
        <div class="farben" data-meine>
          {#each meineFarben as f (f)}
            <button type="button" class="farbe" class:an={gleich(farbe, f)} style:--f={f} aria-label={'Meine Farbe ' + f} onclick={() => waehle(f)}></button>
          {/each}
        </div>
      {/if}
      {#if onMerken}
        {#if gemerkt}
          <button class="knopf" type="button" onclick={() => void onVergessen?.(farbe)}>Farbe aus «Meine Farben» entfernen</button>
        {:else}
          <button class="knopf" type="button" onclick={() => void onMerken?.(farbe)}>＋ Farbe merken</button>
        {/if}
      {/if}
    </div>
    <p class="hinweis">Eigene Farbe mischen: ins Feld tippen oder ziehen, unten die Helligkeit. Die Schrift passt sich an.</p>
  </fieldset>

  {#if meldung}<p class="meldung" role="alert">{meldung}</p>{/if}

  <div class="aktionen">
    <button class="knopf haupt" type="submit" disabled={laeuft}>Speichern</button>
    <button class="knopf" type="button" onclick={onAbbrechen}>Abbrechen</button>
  </div>
</form>

{#if rubrik && onLoeschen}
  <section class="loeschen">
    {#if anzahlKarten > 0}
      <p class="hinweis">Diese Rubrik lässt sich erst löschen, wenn keine Karte mehr darin liegt ({anzahlKarten}). Verschiebe die Karten oder lösche sie zuerst.</p>
    {:else if sicher}
      <p>Rubrik «{rubrik.name}» wirklich löschen?</p>
      <div class="aktionen">
        <button class="knopf gefahr" type="button" disabled={laeuft} onclick={() => void loeschen()}>Ja, löschen</button>
        <button class="knopf" type="button" onclick={() => (sicher = false)}>Nein</button>
      </div>
    {:else}
      <button class="knopf gefahr" type="button" onclick={() => (sicher = true)}>Rubrik löschen</button>
    {/if}
  </section>
{/if}

<style>
  .kopf {
    padding: 14px 0 6px;
  }
  h1 {
    margin: 8px 0 14px;
    font-size: 1.5rem;
  }
  .probe {
    display: grid;
    align-content: end;
    gap: 2px;
    min-height: 96px;
    margin-bottom: 14px;
    padding: 12px 14px;
    border-radius: var(--radius);
    background: var(--kachel);
    color: var(--kachel-text);
  }
  .pn {
    font-weight: 800;
    font-size: 1.15rem;
    overflow-wrap: anywhere;
  }
  .pz {
    font-size: 0.9rem;
    opacity: 0.9;
  }
  form {
    display: grid;
    gap: 14px;
  }
  label {
    display: grid;
    gap: 4px;
  }
  label > span,
  legend {
    font-size: 0.9rem;
    color: var(--text-leise);
  }
  input[type='text'] {
    width: 100%;
    min-height: 48px;
    padding: 10px 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--flaeche);
  }
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
  }
  .farben {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 6px 0 4px;
  }
  .farbe {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 2px solid var(--linie);
    background: var(--f);
    padding: 0;
  }
  .farbe.an {
    outline: 3px solid var(--text);
    outline-offset: 2px;
  }
  .eigene {
    display: grid;
    gap: 8px;
    margin: 12px 0;
  }
  .eigen-titel {
    font-size: 0.9rem;
    color: var(--text-leise);
  }
  .hinweis {
    margin: 0;
    color: var(--text-leise);
    font-size: 0.9rem;
  }
  .meldung {
    margin: 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--fehler-bg);
    color: var(--fehler);
    font-weight: 600;
  }
  .aktionen {
    display: flex;
    gap: 10px;
  }
  .loeschen {
    margin-top: 28px;
    padding-top: 16px;
    border-top: 1px solid var(--linie);
  }
  .gefahr {
    background: var(--fehler-bg);
    color: var(--fehler);
  }
</style>
