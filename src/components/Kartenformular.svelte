<script lang="ts">
  import { CODE_TYPEN, bereinige, pruefe, vorschlag, type CodeTyp } from '../lib/codes';
  import { FARBEN, type Entwurf, type Karte } from '../lib/db';
  import Barcode from './Barcode.svelte';

  let {
    karte,
    onSpeichern,
    onAbbrechen,
  }: { karte?: Karte; onSpeichern: (e: Entwurf) => void | Promise<void>; onAbbrechen: () => void } = $props();

  // Startwerte aus der bestehenden Karte (Bearbeiten) oder leer (Neu). Die Karte ändert sich während des Bearbeitens nicht.
  // svelte-ignore state_referenced_locally
  const start = karte;
  let name = $state(start?.name ?? '');
  let nummer = $state(start?.nummer ?? '');
  let typ = $state<CodeTyp>(start?.typ ?? 'code128');
  let farbe = $state<string>(start?.farbe ?? FARBEN[0]);
  let notiz = $state(start?.notiz ?? '');
  // Der Typ wird anhand der Nummer vorgeschlagen, bis man ihn selbst wählt (oder die Karte schon existiert).
  let typGewaehlt = $state(start !== undefined);
  let versucht = $state(false);
  let laeuft = $state(false);

  $effect(() => {
    if (!typGewaehlt) typ = vorschlag(nummer);
  });

  const fehler = $derived(pruefe(typ, nummer));
  const nameFehlt = $derived(name.trim() === '');

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    versucht = true;
    if (nameFehlt || fehler || laeuft) return;
    laeuft = true;
    try {
      await onSpeichern({ name: name.trim(), nummer: bereinige(typ, nummer), typ, farbe, notiz: notiz.trim() });
    } finally {
      laeuft = false;
    }
  }
</script>

<header class="kopf">
  <button class="knopf" type="button" onclick={onAbbrechen} aria-label="Abbrechen">‹ Abbrechen</button>
</header>

<h1>{karte ? 'Karte ändern' : 'Neue Karte'}</h1>

<form onsubmit={speichern} novalidate>
  <label>
    <span>Name</span>
    <input type="text" bind:value={name} placeholder="z. B. Migros Cumulus" autocomplete="off" required />
    {#if versucht && nameFehlt}<em class="fehler">Name fehlt.</em>{/if}
  </label>

  <label>
    <span>Nummer</span>
    <input type="text" bind:value={nummer} placeholder="Nummer unter dem Strichcode" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text" />
  </label>

  <label>
    <span>Codetyp{typGewaehlt ? '' : ' (Vorschlag)'}</span>
    <select
      bind:value={typ}
      onchange={() => (typGewaehlt = true)}
    >
      {#each CODE_TYPEN as t (t.id)}
        <option value={t.id}>{t.name}</option>
      {/each}
    </select>
  </label>

  {#if nummer.trim()}
    <div class="vorschau">
      <Barcode {typ} {nummer} />
      {#if !fehler}<p class="tipp">Vorschau. Prüfe an der Kasse oder mit einem Scanner, ob der Code gelesen wird.</p>{/if}
    </div>
  {:else if versucht}
    <em class="fehler">Nummer fehlt.</em>
  {/if}

  <fieldset>
    <legend>Farbe</legend>
    <div class="farben">
      {#each FARBEN as f (f)}
        <label class="farbe" style:--f={f}>
          <input type="radio" name="farbe" value={f} bind:group={farbe} aria-label={'Farbe ' + f} />
          <span></span>
        </label>
      {/each}
    </div>
  </fieldset>

  <label>
    <span>Notiz (optional)</span>
    <textarea rows="2" bind:value={notiz} placeholder="z. B. Familienkarte"></textarea>
  </label>

  <div class="aktionen">
    <button class="knopf haupt" type="submit" disabled={laeuft}>Speichern</button>
    <button class="knopf" type="button" onclick={onAbbrechen}>Abbrechen</button>
  </div>
</form>

<style>
  .kopf {
    padding: 14px 0 6px;
  }
  h1 {
    margin: 8px 0 14px;
    font-size: 1.5rem;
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
  input[type='text'],
  select,
  textarea {
    width: 100%;
    min-height: 48px;
    padding: 10px 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--flaeche);
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .farben {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 6px;
  }
  .farbe {
    position: relative;
    display: block;
  }
  .farbe input {
    position: absolute;
    opacity: 0;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    cursor: pointer;
  }
  .farbe span {
    display: block;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--f);
    border: 3px solid transparent;
    box-shadow: 0 0 0 1px var(--linie);
  }
  .farbe input:checked + span {
    border-color: var(--bg);
    box-shadow: 0 0 0 3px var(--text);
  }
  .farbe input:focus-visible + span {
    outline: 3px solid #3568c9;
    outline-offset: 3px;
  }
  .fehler {
    color: var(--fehler);
    font-style: normal;
    font-size: 0.9rem;
  }
  .tipp {
    margin: 6px 0 0;
    color: var(--text-leise);
    font-size: 0.85rem;
  }
  .aktionen {
    display: flex;
    gap: 10px;
  }
</style>
