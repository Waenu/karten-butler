<script lang="ts">
  import { CODE_TYPEN, bereinige, pruefe, typInfo, vorschlag, type CodeTyp } from '../lib/codes';
  import { FARBEN, STANDARD_RUBRIK_ID, type Entwurf, type Karte, type Rubrik } from '../lib/db';
  import { FOTOS_SICHTBAR } from '../lib/variante';
  import { verkleinere } from '../lib/foto';
  import Barcode from './Barcode.svelte';

  let {
    karte,
    onSpeichern,
    onAbbrechen,
    rubriken = [],
    rubrikId,
  }: {
    karte?: Karte;
    onSpeichern: (e: Entwurf) => void | Promise<void>;
    onAbbrechen: () => void;
    /** Zur Auswahl. Ohne Rubriken (normale App vor 0.3.0.0) fällt die Auswahl weg. */
    rubriken?: Rubrik[];
    /** Vorgewählte Rubrik für eine neue Karte (die Rubrik, aus der man kommt) */
    rubrikId?: string;
  } = $props();

  // Startwerte aus der bestehenden Karte (Bearbeiten) oder leer (Neu). Die Karte ändert sich während des Bearbeitens nicht.
  // svelte-ignore state_referenced_locally
  const start = karte;
  let name = $state(start?.name ?? '');
  let nummer = $state(start?.nummer ?? '');
  let typ = $state<CodeTyp>(start?.typ ?? 'code128');
  let farbe = $state<string>(start?.farbe ?? FARBEN[0]);
  let notiz = $state(start?.notiz ?? '');
  // svelte-ignore state_referenced_locally
  let wahlRubrik = $state<string>(start?.rubrikId ?? rubrikId ?? rubriken[0]?.id ?? STANDARD_RUBRIK_ID);
  // Der Typ wird anhand der Nummer vorgeschlagen, bis man ihn selbst wählt (oder die Karte schon eine Nummer hat).
  let typGewaehlt = $state(start !== undefined && start.nummer !== '');
  // Die Auswahlliste für den Codetyp erscheint erst nach «Ändern», damit man sie nicht aus Versehen öffnet.
  let typAendern = $state(false);
  let versucht = $state(false);
  let laeuft = $state(false);
  let meldung = $state('');
  let foto1 = $state<string | undefined>(start?.foto1);
  let foto2 = $state<string | undefined>(start?.foto2);
  let fotoFehler = $state('');
  async function fotoWaehlen(seite: 1 | 2, e: Event) {
    const eingabe = e.currentTarget as HTMLInputElement;
    const datei = eingabe.files?.[0];
    eingabe.value = '';
    if (!datei) return;
    fotoFehler = '';
    try {
      const url = await verkleinere(datei);
      if (seite === 1) foto1 = url;
      else foto2 = url;
    } catch (x) {
      fotoFehler = x instanceof Error ? x.message : 'Das Bild konnte nicht gelesen werden.';
    }
  }
  let nameFeld = $state<HTMLInputElement>();
  let nummerFeld = $state<HTMLInputElement>();

  $effect(() => {
    if (!typGewaehlt) typ = vorschlag(nummer);
  });

  // Die Nummer ist freiwillig. Nur wenn eine da ist, wird sie geprüft.
  const hatNummer = $derived(nummer.trim() !== '');
  const fehler = $derived(hatNummer ? pruefe(typ, nummer) : null);
  const nameFehlt = $derived(name.trim() === '');

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    versucht = true;
    const probleme: string[] = [];
    if (nameFehlt) probleme.push('Der Name fehlt.');
    if (fehler) probleme.push(fehler);
    if (probleme.length > 0) {
      meldung = 'Speichern nicht möglich. ' + probleme.join(' ');
      // Zum ersten Feld springen, das nicht stimmt.
      const ziel = nameFehlt ? nameFeld : nummerFeld;
      ziel?.focus();
      ziel?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    meldung = '';
    if (laeuft) return;
    laeuft = true;
    try {
      await onSpeichern({ name: name.trim(), nummer: hatNummer ? bereinige(typ, nummer) : '', typ, farbe, notiz: notiz.trim(), rubrikId: wahlRubrik, foto1, foto2 });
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
    <input
      type="text"
      bind:this={nameFeld}
      bind:value={name}
      class:ungueltig={versucht && nameFehlt}
      aria-invalid={versucht && nameFehlt}
      placeholder="z. B. Migros Cumulus"
      autocomplete="off"
      required
    />
    {#if versucht && nameFehlt}<em class="fehler">Name fehlt.</em>{/if}
  </label>

  <label>
    <span>Nummer (freiwillig, die Zahl unter dem Strichcode)</span>
    <input
      type="text"
      bind:this={nummerFeld}
      bind:value={nummer}
      class:ungueltig={versucht && fehler !== null}
      aria-invalid={versucht && fehler !== null}
      placeholder="leer lassen, wenn die Karte keine hat"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      inputmode="text"
    />
    {#if versucht && fehler}<em class="fehler">{fehler}</em>{:else if !hatNummer}<em class="tipp">Ohne Nummer zeigt die App keinen Strichcode, nur Name und Notiz.</em>{/if}
  </label>

  {#if hatNummer}
  <div class="typ" role="group" aria-label="Codetyp">
    <span class="etikett">Codetyp</span>
    {#if typAendern}
      <select
        aria-label="Codetyp wählen"
        bind:value={typ}
        onchange={() => (typGewaehlt = true)}
      >
        {#each CODE_TYPEN as t (t.id)}
          <option value={t.id}>{t.name}</option>
        {/each}
      </select>
    {:else}
      <div class="typzeile">
        <span class="typtext"><strong>{typInfo(typ).name}</strong>{typGewaehlt ? '' : ' · automatisch erkannt'}</span>
        <button class="knopf klein" type="button" onclick={() => (typAendern = true)}>Ändern</button>
      </div>
    {/if}
  </div>
  {/if}

  {#if hatNummer}
    <div class="vorschau">
      <Barcode {typ} {nummer} />
      {#if !fehler}<p class="tipp">Vorschau. Prüfe an der Kasse oder mit einem Scanner, ob der Code gelesen wird.</p>{/if}
    </div>
  {/if}

  {#if rubriken.length > 0}
    <fieldset>
      <legend>Rubrik</legend>
      <div class="rubriken">
        {#each rubriken as r (r.id)}
          <label class="rubrik" class:an={wahlRubrik === r.id}>
            <input type="radio" name="rubrik" value={r.id} bind:group={wahlRubrik} />
            <span>{r.name}</span>
          </label>
        {/each}
      </div>
    </fieldset>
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

  {#if FOTOS_SICHTBAR}
    <fieldset class="fotos">
      <legend>Fotos der Karte (freiwillig)</legend>
      <p class="tipp">Die Fotos bleiben auf diesem Handy und kommen in die verschlüsselte Sicherungsdatei, nie ins Drive-Hub.</p>
      <div class="fotoreihe">
        {#each [1, 2] as seite (seite)}
          {@const bild = seite === 1 ? foto1 : foto2}
          <div class="fotoplatz" data-foto={seite}>
            <span class="etikett">{seite === 1 ? 'Vorderseite' : 'Rückseite'}</span>
            {#if bild}
              <img src={bild} alt={seite === 1 ? 'Vorderseite der Karte' : 'Rückseite der Karte'} />
              <button class="knopf klein" type="button" onclick={() => (seite === 1 ? (foto1 = undefined) : (foto2 = undefined))}>Entfernen</button>
            {:else}
              <div class="leer">kein Foto</div>
            {/if}
            <label class="knopf klein fotoknopf">
              Foto aufnehmen
              <input type="file" accept="image/*" capture="environment" data-aufnehmen={seite} onchange={(e) => void fotoWaehlen(seite as 1 | 2, e)} hidden />
            </label>
            <label class="knopf klein fotoknopf">
              Aus Fotos wählen
              <input type="file" accept="image/*" data-waehlen={seite} onchange={(e) => void fotoWaehlen(seite as 1 | 2, e)} hidden />
            </label>
          </div>
        {/each}
      </div>
      {#if fotoFehler}<p class="meldung" role="alert">{fotoFehler}</p>{/if}
    </fieldset>
  {/if}

  <label>
    <span>Notiz (optional)</span>
    <textarea rows="2" bind:value={notiz} placeholder="z. B. Familienkarte"></textarea>
  </label>

  {#if meldung}<p class="meldung" role="alert">{meldung}</p>{/if}

  <div class="aktionen">
    <button class="knopf haupt" type="submit" disabled={laeuft}>Speichern</button>
    <button class="knopf" type="button" onclick={onAbbrechen}>Abbrechen</button>
  </div>
</form>

<style>
  .fotoreihe {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-top: 8px;
  }
  .fotoplatz {
    display: grid;
    gap: 8px;
    align-content: start;
  }
  .fotoplatz img,
  .leer {
    width: 100%;
    aspect-ratio: 4 / 3;
    object-fit: cover;
    border-radius: 12px;
    border: 1px solid var(--linie);
    background: var(--flaeche);
  }
  .leer {
    display: grid;
    place-items: center;
    color: var(--text-leise);
    font-size: 0.9rem;
  }
  .fotoknopf {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    cursor: pointer;
  }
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
  .etikett,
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
  input.ungueltig {
    border-color: var(--fehler);
    border-width: 2px;
  }
  .typ {
    display: grid;
    gap: 4px;
  }
  .typzeile {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 4px 4px 4px 2px;
  }
  .typtext {
    overflow-wrap: anywhere;
  }
  .knopf.klein {
    min-height: 40px;
    padding: 6px 14px;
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
  .meldung {
    margin: 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--fehler-bg);
    color: var(--fehler);
    font-weight: 600;
  }
  .rubriken {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 6px;
  }
  .rubrik {
    display: block;
    cursor: pointer;
  }
  .rubrik input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  .rubrik span {
    display: block;
    padding: 10px 14px;
    border: 1px solid var(--linie);
    border-radius: 999px;
    background: var(--flaeche);
    font-size: 0.95rem;
    color: var(--text);
  }
  .rubrik.an span {
    background: var(--akzent);
    border-color: var(--akzent);
    color: var(--akzent-text);
    font-weight: 700;
  }
  .rubrik input:focus-visible + span {
    outline: 3px solid var(--text);
    outline-offset: 2px;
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
