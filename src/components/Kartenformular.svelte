<script lang="ts">
  import { untrack } from 'svelte';
  import { wache } from '../lib/wache';
  import { CODE_TYPEN, bereinige, pruefe, typInfo, vorschlag, type CodeTyp } from '../lib/codes';
  import { FARBEN, STANDARD_RUBRIK_ID, type KartenEntwurf, type Karte, type Rubrik } from '../lib/db';
  import { ARTEN_SICHTBAR, FOTOS_SICHTBAR, KATEGORIEN_KOMPAKT, RUBRIKWAHL_VERSTECKEN, TRESOR_SICHTBAR } from '../lib/variante';
  import { artFuerRubrik, fuehrerWaehlbar, FUEHRER_KATEGORIEN, LEERE_BANKDATEN, bereinigeKategorien, ZAHLART_TEXT, bereinigeKartennummer, pruefeBankdaten, pruefeKartennummer, type Bankdaten, type KartenArt } from '../lib/arten';
  import Infoknopf from './Infoknopf.svelte';
  import Fuehrerliste from './Fuehrerliste.svelte';
  import { verkleinere } from '../lib/foto';
  import Barcode from './Barcode.svelte';
  import Kamera from './Kamera.svelte';
  import Strichcodescanner from './Strichcodescanner.svelte';
  import Fotoeditor from './Fotoeditor.svelte';

  let {
    karte,
    onSpeichern,
    onAbbrechen,
    rubriken = [],
    rubrikId,
  }: {
    karte?: Karte;
    onSpeichern: (e: KartenEntwurf) => void | Promise<void>;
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
  let sperren = $state(!!start?.gesperrt);
  /** Neue Karte aus einer Rubrik: Rubrik und Kartenart stehen fest (0.33.0.0) */
  const festeRubrik = RUBRIKWAHL_VERSTECKEN && !start && !!rubrikId && rubriken.some((r) => r.id === rubrikId);
  // Neue Karte: Der Typ folgt der Rubrik (auch beim Umschalten), bis man ihn selbst wählt (0.37.0.0).
  // svelte-ignore state_referenced_locally
  const ersteRubrik = rubriken.find((r) => r.id === rubrikId) ?? rubriken[0];
  let art = $state<KartenArt | ''>(start ? (start.art ?? '') : artFuerRubrik(ersteRubrik?.name ?? ''));
  let artGewaehlt = false;
  /** Feste Rubrik mit Wahl «Karte oder Führerausweis» (ID, Pass, Ausweise) */
  const fuehrerWahl = festeRubrik && fuehrerWaehlbar(ersteRubrik?.name ?? '');
  function waehleArt(a: KartenArt | '') {
    art = a;
    artGewaehlt = true;
  }
  let bank = $state<Bankdaten>({ ...LEERE_BANKDATEN, ...(start?.bank ?? {}) });
  let kategorien = $state<string[]>([...(start?.kategorien ?? [])]);
  let alleKat = $state(!KATEGORIEN_KOMPAKT);
  const istBank = $derived(art === 'bank');
  const istFuehrer = $derived(art === 'fuehrer');
  const kategorieSchalten = (id: string) => (kategorien = bereinigeKategorien(kategorien.includes(id) ? kategorien.filter((k) => k !== id) : [...kategorien, id]));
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
  /** Neue Fotos, die noch nicht Vorder- oder Rückseite sind */
  let ablage = $state<string[]>([]);
  let fotoFehler = $state('');
  let fotoLaeuft = $state(false);
  let kameraOffen = $state(false);
  let systemkamera = $state<HTMLInputElement>();
  function kameraFertig(bilder: string[]) {
    kameraOffen = false;
    for (const b of bilder) ablage.push(b);
  }
  function zurSystemkamera() {
    kameraOffen = false;
    systemkamera?.click();
  }
  async function fotosWaehlen(e: Event) {
    const eingabe = e.currentTarget as HTMLInputElement;
    const dateien = [...(eingabe.files ?? [])];
    eingabe.value = '';
    if (dateien.length === 0) return;
    fotoFehler = '';
    fotoLaeuft = true;
    let schlecht = 0;
    for (const d of dateien) {
      try {
        ablage.push(await verkleinere(d));
      } catch {
        schlecht++;
      }
    }
    fotoLaeuft = false;
    if (schlecht > 0) fotoFehler = schlecht === 1 ? 'Ein Bild konnte nicht gelesen werden.' : `${schlecht} Bilder konnten nicht gelesen werden.`;
  }
  /** Offener Foto-Editor: welches Bild, für welche Seite, und woher es kommt (Ablage-Platz oder -1 = Foto der Seite selbst) */
  let editor = $state<{ quelle: string; seite: 1 | 2; ablageIndex: number } | null>(null);
  /** Ein Bild aus der Ablage einer Seite zuordnen: zuerst anpassen (Zoom, Drehung), dann übernehmen. */
  function zuSeite(index: number, seite: 1 | 2) {
    const bild = ablage[index];
    if (!bild) return;
    editor = { quelle: bild, seite, ablageIndex: index };
  }
  function seiteAnpassen(seite: 1 | 2) {
    const bild = seite === 1 ? foto1 : foto2;
    if (bild) editor = { quelle: bild, seite, ablageIndex: -1 };
  }
  function editorFertig(kartenfoto: string) {
    const e = editor;
    editor = null;
    if (!e) return;
    const alt = e.seite === 1 ? foto1 : foto2;
    if (e.seite === 1) foto1 = kartenfoto;
    else foto2 = kartenfoto;
    if (e.ablageIndex >= 0) {
      ablage.splice(e.ablageIndex, 1);
      // Lag auf der Seite schon ein Foto, geht es zurück in die Ablage
      if (alt) ablage.push(alt);
    }
  }

  // Ziehen: ein Bild aus der Ablage auf «Vorderseite» oder «Rückseite» ziehen (Maus und Finger)
  let ziehen = $state<{ index: number; x: number; y: number; ziel: 1 | 2 | null } | null>(null);
  let ziehStart: { x: number; y: number; index: number; id: number } | null = null;
  function seiteUnter(x: number, y: number): 1 | 2 | null {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-foto]');
    const n = el?.dataset.foto;
    return n === '1' ? 1 : n === '2' ? 2 : null;
  }
  function ziehRunter(e: PointerEvent, index: number) {
    ziehStart = { x: e.clientX, y: e.clientY, index, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function ziehBewegt(e: PointerEvent) {
    if (!ziehStart || e.pointerId !== ziehStart.id) return;
    if (!ziehen && Math.hypot(e.clientX - ziehStart.x, e.clientY - ziehStart.y) < 8) return;
    ziehen = { index: ziehStart.index, x: e.clientX, y: e.clientY, ziel: seiteUnter(e.clientX, e.clientY) };
  }
  function ziehHoch(e: PointerEvent) {
    if (!ziehStart || e.pointerId !== ziehStart.id) return;
    const z = ziehen;
    ziehStart = null;
    ziehen = null;
    if (z?.ziel) zuSeite(z.index, z.ziel);
  }
  function seiteTauschen() {
    [foto1, foto2] = [foto2, foto1];
  }
  const rubrikName = $derived(rubriken.find((r) => r.id === wahlRubrik)?.name ?? '');
  function naechsteRubrik() {
    if (rubriken.length < 2) return;
    const i = rubriken.findIndex((r) => r.id === wahlRubrik);
    const neu = rubriken[(i + 1) % rubriken.length]!;
    wahlRubrik = neu.id;
    if (!start && !artGewaehlt) art = artFuerRubrik(neu.name);
  }
  let nameFeld = $state<HTMLInputElement>();
  let nummerFeld = $state<HTMLInputElement>();
  let scanner = $state(false);
  /** Übernimmt den gelesenen Code: Nummer setzen, Typ aus dem Code (das Ändern bleibt möglich). */
  function scanFertig(t: { nummer: string; typ: CodeTyp }) {
    nummer = t.nummer;
    typ = t.typ;
    typGewaehlt = true;
    scanner = false;
  }

  $effect(() => {
    if (!typGewaehlt) typ = vorschlag(nummer);
  });

  // Die Nummer ist freiwillig. Nur wenn eine da ist, wird sie geprüft.
  const hatNummer = $derived(nummer.trim() !== '' && !istFuehrer);
  const bankFehler = $derived(istBank ? (pruefeKartennummer(nummer) ?? pruefeBankdaten(bank)) : null);
  const fehler = $derived(istBank ? bankFehler : hatNummer ? pruefe(typ, nummer) : null);
  const nameFehlt = $derived(name.trim() === '');

  // Zurück-Taste (0.37.0.0): zuerst das offene Fenster schliessen, bei geänderten Angaben nachfragen.
  const abbild = () => JSON.stringify([name, nummer, typGewaehlt ? typ : '', farbe, notiz, sperren, art, bank, kategorien, wahlRubrik]);
  const anfang = untrack(abbild);
  // svelte-ignore state_referenced_locally
  const geaendert = $derived(abbild() !== anfang || foto1 !== start?.foto1 || foto2 !== start?.foto2 || ablage.length > 0);
  let frage = $state(false);
  $effect(() => {
    if (!geaendert || frage) return;
    return untrack(() => wache.anmelden(() => (frage = true), true));
  });
  $effect(() => {
    if (!frage) return;
    return untrack(() => wache.anmelden(() => (frage = false)));
  });
  $effect(() => {
    if (!scanner) return;
    return untrack(() => wache.anmelden(() => (scanner = false)));
  });
  $effect(() => {
    if (!kameraOffen) return;
    return untrack(() => wache.anmelden(() => (kameraOffen = false)));
  });
  const editorOffen = $derived(editor !== null);
  $effect(() => {
    if (!editorOffen) return;
    return untrack(() => wache.anmelden(() => (editor = null)));
  });
  function abbrechen() {
    if (geaendert) frage = true;
    else onAbbrechen();
  }

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    versucht = true;
    const probleme: string[] = [];
    if (nameFehlt) probleme.push('Der Name fehlt.');
    if (fehler) probleme.push(fehler);
    if (ablage.length > 0) probleme.push(ablage.length === 1 ? 'Ein Foto liegt noch in der Ablage: Vorderseite, Rückseite oder Entfernen wählen.' : `${ablage.length} Fotos liegen noch in der Ablage: jedem Vorderseite, Rückseite oder Entfernen zuweisen.`);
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
      await onSpeichern({ name: name.trim(), nummer: istBank ? bereinigeKartennummer(nummer) : hatNummer ? bereinige(typ, nummer) : '', typ: istBank ? 'code128' : typ, farbe, notiz: notiz.trim(), rubrikId: wahlRubrik, foto1, foto2, sperren: sperren || istBank, ...(art ? { art } : {}), ...(istFuehrer ? { kategorien: [...kategorien] } : {}), ...(istBank ? { bank: { ...bank } } : {}) });
    } finally {
      laeuft = false;
    }
  }
</script>

<header class="kopf">
  <button class="knopf" type="button" onclick={abbrechen} aria-label="Abbrechen">‹ Abbrechen</button>
</header>

<h1>{karte ? 'Karte ändern' : 'Neue Karte'}</h1>

{#if frage}
  <div class="frage" role="dialog" aria-modal="true" aria-label="Eingaben verwerfen?" data-verwerfen-frage>
    <div class="fragekasten">
      <p><strong>Eingaben verwerfen?</strong><br />Die Karte ist noch nicht gespeichert.</p>
      <button class="knopf haupt" type="button" onclick={() => (frage = false)} data-weiter>Weiter bearbeiten</button>
      <button class="knopf gefahr" type="button" onclick={onAbbrechen} data-verwerfen>Verwerfen</button>
    </div>
  </div>
{/if}

{#if scanner}
  <Strichcodescanner onGefunden={scanFertig} onAbbrechen={() => (scanner = false)} />
{/if}

{#if editor}
  <Fotoeditor quelle={editor.quelle} automatisch={editor.ablageIndex >= 0} titel={editor.seite === 1 ? 'Vorderseite' : 'Rückseite'} onFertig={editorFertig} onAbbrechen={() => (editor = null)} />
{/if}

{#if ziehen && ablage[ziehen.index]}
  <img class="geist" src={ablage[ziehen.index]} alt="" style:left={ziehen.x + 'px'} style:top={ziehen.y + 'px'} />
{/if}

{#if kameraOffen}
  <Kamera onFertig={kameraFertig} onAbbrechen={() => (kameraOffen = false)} onSystemkamera={zurSystemkamera} />
{/if}

<form onsubmit={speichern} novalidate>
  {#if (ARTEN_SICHTBAR || art) && (!festeRubrik || fuehrerWahl)}
    <div class="artwahl" role="group" aria-label="Kartenart">
      <button type="button" class="knopf klein" class:aktiv={art === ''} aria-pressed={art === ''} onclick={() => waehleArt('')} data-art="normal">Karte</button>
      {#if !festeRubrik}
        <button type="button" class="knopf klein" class:aktiv={art === 'bank'} aria-pressed={art === 'bank'} onclick={() => waehleArt('bank')} data-art="bank">Bankkarte</button>
      {/if}
      <button type="button" class="knopf klein" class:aktiv={art === 'fuehrer'} aria-pressed={art === 'fuehrer'} onclick={() => waehleArt('fuehrer')} data-art="fuehrer">Führerausweis</button>
    </div>
  {/if}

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

  {#if istFuehrer}
    <fieldset class="kategorien" data-kategorien>
      <legend>Kategorien<Infoknopf titel="Führerausweis-Kategorien"><Fuehrerliste markiert={kategorien} /></Infoknopf></legend>
      <div class="chips">
        {#each FUEHRER_KATEGORIEN.filter((x) => alleKat || kategorien.includes(x.id)) as k (k.id)}
          <button type="button" class="knopf klein chip" class:aktiv={kategorien.includes(k.id)} aria-pressed={kategorien.includes(k.id)} onclick={() => kategorieSchalten(k.id)} data-kat={k.id}>{k.id}</button>
        {/each}
        {#if KATEGORIEN_KOMPAKT}
          <button type="button" class="knopf klein chip" data-kat-alle aria-expanded={alleKat} onclick={() => (alleKat = !alleKat)}>{alleKat ? 'Weniger' : kategorien.length === 0 ? 'Wählen …' : 'Ändern …'}</button>
        {/if}
      </div>
      <em class="tipp">{kategorien.length === 0 ? 'Tippe die Kategorien an, die du hast.' : kategorien.join(', ')}</em>
    </fieldset>
  {:else if istBank}
    <label>
      <span>Kartennummer</span>
      <input type="text" bind:this={nummerFeld} bind:value={nummer} inputmode="numeric" autocomplete="off" placeholder="16 Ziffern" class:ungueltig={versucht && fehler !== null} data-bank-nummer />
    </label>
    <label>
      <span>Name auf der Karte</span>
      <input type="text" bind:value={bank.inhaber} autocomplete="off" data-bank-inhaber />
    </label>
    <label>
      <span>Bank</span>
      <input type="text" bind:value={bank.bank} autocomplete="off" data-bank-bank />
    </label>
    <div class="zahlart" role="group" aria-label="Debit oder Kredit">
      <span class="etikett">Art<Infoknopf titel="Debit oder Kredit?">
        <span><strong>{ZAHLART_TEXT.debit.name}:</strong> {ZAHLART_TEXT.debit.erklaerung}</span>
        <span><strong>{ZAHLART_TEXT.kredit.name}:</strong> {ZAHLART_TEXT.kredit.erklaerung}</span>
      </Infoknopf></span>
      <button type="button" class="knopf klein" class:aktiv={bank.zahlart === 'debit'} aria-pressed={bank.zahlart === 'debit'} onclick={() => (bank.zahlart = bank.zahlart === 'debit' ? '' : 'debit')} data-zahlart="debit">Debit</button>
      <button type="button" class="knopf klein" class:aktiv={bank.zahlart === 'kredit'} aria-pressed={bank.zahlart === 'kredit'} onclick={() => (bank.zahlart = bank.zahlart === 'kredit' ? '' : 'kredit')} data-zahlart="kredit">Kredit</button>
    </div>
    <label>
      <span>Ablaufdatum (MM/JJ)</span>
      <input type="text" bind:value={bank.ablauf} inputmode="numeric" maxlength="5" placeholder="08/29" autocomplete="off" data-bank-ablauf />
    </label>
    <label>
      <span>CVC (3 oder 4 Ziffern, steht nur verschlüsselt im Tresor)</span>
      <input type="text" bind:value={bank.cvc} inputmode="numeric" maxlength="4" autocomplete="off" data-bank-cvc />
    </label>
    <label>
      <span>IBAN</span>
      <input type="text" bind:value={bank.iban} autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="CH.. .... .... .... .... ." data-bank-iban />
    </label>
    <label>
      <span>Telefon Kartenservice (Sperrnummer)</span>
      <input type="tel" bind:value={bank.service} autocomplete="off" data-bank-service />
    </label>
    {#if versucht && fehler}<em class="fehler">{fehler}</em>{/if}
  {:else}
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
    <button class="knopf klein" type="button" data-scannen onclick={() => (scanner = true)}>Strichcode mit der Kamera scannen</button>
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
  {/if}

  <!-- Neue Karte aus einer Rubrik heraus: die Rubrik steht fest, keine Auswahl (0.31.0.0) -->
  {#if rubriken.length > 0 && !festeRubrik}
    <div class="rubrikzeile">
      <span class="etikett">Rubrik</span>
      <button class="knopf rubrikwahl" type="button" onclick={naechsteRubrik} aria-label={'Rubrik: ' + rubrikName + '. Tippen für die nächste Rubrik.'}>
        <span>{rubrikName}</span>
        {#if rubriken.length > 1}<span class="wechsel" aria-hidden="true">↻</span>{/if}
      </button>
    </div>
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
      <p class="tipp">Die Fotos bleiben auf diesem Handy und kommen in die verschlüsselte Sicherungsdatei.</p>
      <div class="fotoknoepfe">
        <button class="knopf fotoknopf" type="button" data-kamera onclick={() => (kameraOffen = true)}>Kamera</button>
        <label class="knopf fotoknopf">
          {fotoLaeuft ? 'Wird verkleinert …' : 'Galerie'}
          <input type="file" accept="image/*" multiple data-galerie onchange={(e) => void fotosWaehlen(e)} hidden />
        </label>
        <input type="file" accept="image/*" capture="environment" data-systemkamera bind:this={systemkamera} onchange={(e) => void fotosWaehlen(e)} hidden />
      </div>
      <p class="tipp" data-formathinweis>
        <strong>Format:</strong> Karte quer legen und quer fotografieren. Die Bankkarte (85,6 × 54 mm) ist fast 3:2, das passt am besten. 4:3 geht auch. Die eigene Kamera nimmt wenn möglich 3:2 auf. Bei der Kamera-App des Handys wählst du 3:2 oder 4:3 in deren Einstellungen.
      </p>
      <p class="tipp">Kamera: so viele Aufnahmen hintereinander, wie du willst. Galerie: mehrere Bilder auf einmal wählen. Danach ziehst du jedes Bild aus der Ablage auf Vorder- oder Rückseite (oder tippst auf «→») und passt es an.</p>
      <div class="fotoreihe">
        {#each [1, 2] as seite (seite)}
          {@const bild = seite === 1 ? foto1 : foto2}
          <div class="fotoplatz" class:ziel={ziehen?.ziel === seite} data-foto={seite}>
            <span class="etikett">{seite === 1 ? 'Vorderseite' : 'Rückseite'}</span>
            {#if bild}
              <img src={bild} alt={seite === 1 ? 'Vorderseite der Karte' : 'Rückseite der Karte'} />
              <div class="platzknoepfe">
                <button class="knopf klein" type="button" data-anpassen={seite} onclick={() => seiteAnpassen(seite as 1 | 2)}>Anpassen</button>
                <button class="knopf klein" type="button" onclick={() => (seite === 1 ? (foto1 = undefined) : (foto2 = undefined))}>Entfernen</button>
              </div>
            {:else}
              <div class="leer">{ziehen ? 'Hierher ziehen' : 'kein Foto'}</div>
            {/if}
          </div>
        {/each}
      </div>
      {#if foto1 && foto2}
        <button class="knopf klein tausch" type="button" onclick={seiteTauschen}>Vorder- und Rückseite tauschen</button>
      {/if}
      {#if ablage.length > 0}
        <div class="ablage" data-ablage>
          <span class="etikett">Ablage: Foto einer Seite zuordnen</span>
          <div class="ablageliste">
            {#each ablage as bild, i (bild.length + ':' + i)}
              <div class="ablagebild" data-ablagebild={i}>
                <img
                  src={bild}
                  alt={'Neues Foto ' + (i + 1) + ', ziehbar'}
                  class:gezogen={ziehen?.index === i}
                  onpointerdown={(e) => ziehRunter(e, i)}
                  onpointermove={ziehBewegt}
                  onpointerup={ziehHoch}
                  onpointercancel={ziehHoch}
                  draggable="false"
                />
                <div class="zuordnen">
                  <button class="knopf klein" type="button" data-zu="1" onclick={() => zuSeite(i, 1)}>→ Vorderseite</button>
                  <button class="knopf klein" type="button" data-zu="2" onclick={() => zuSeite(i, 2)}>→ Rückseite</button>
                  <button class="knopf klein" type="button" onclick={() => ablage.splice(i, 1)}>Entfernen</button>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}
      {#if fotoFehler}<p class="meldung" role="alert">{fotoFehler}</p>{/if}
    </fieldset>
  {/if}

  <label>
    <span>Notiz (optional)</span>
    <textarea rows="2" bind:value={notiz} placeholder="z. B. Familienkarte"></textarea>
  </label>

  {#if TRESOR_SICHTBAR || start?.gesperrt}
    <label class="reihe sperre">
      <input type="checkbox" checked={sperren || istBank} onchange={(e) => (sperren = e.currentTarget.checked)} disabled={istBank} data-sperren />
      <span><strong>Karte sperren (verschlüsseln)</strong><br />Nummer, Notiz und Fotos werden mit dem Tresor-Passwort verschlüsselt. Der Name bleibt lesbar. Zum Anzeigen musst du das Passwort eingeben.</span>
    </label>
  {/if}

  {#if meldung}<p class="meldung" role="alert">{meldung}</p>{/if}

  <div class="aktionen">
    <button class="knopf haupt" type="submit" disabled={laeuft}>Speichern</button>
    <button class="knopf" type="button" onclick={onAbbrechen}>Abbrechen</button>
  </div>
</form>

<style>
  .frage {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: grid;
    place-items: center;
    padding: 24px;
    background: rgb(0 0 0 / 0.6);
  }
  .fragekasten {
    display: grid;
    gap: 12px;
    width: min(100%, 340px);
    padding: 20px;
    border-radius: 16px;
    border: 1px solid var(--linie);
    background: var(--flaeche, Canvas);
    color: var(--text);
  }
  .fragekasten p {
    margin: 0;
  }
  .fotoplatz.ziel .leer,
  .fotoplatz.ziel img {
    outline: 3px solid var(--akzent);
    outline-offset: 2px;
  }
  .platzknoepfe {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .ablagebild img.gezogen {
    opacity: 0.35;
  }
  .geist {
    position: fixed;
    z-index: 80;
    width: 96px;
    aspect-ratio: 4 / 3;
    object-fit: cover;
    border-radius: 10px;
    border: 2px solid var(--akzent);
    transform: translate(-50%, -60%) rotate(-4deg);
    pointer-events: none;
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.35);
  }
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
    aspect-ratio: 85.6 / 53.98;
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
    width: 100%;
    margin: 0;
  }
  .fotoknoepfe {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 8px 0 4px;
  }
  .tausch {
    margin-top: 10px;
  }
  .ablage {
    margin-top: 14px;
  }
  .ablageliste {
    display: grid;
    gap: 12px;
    margin-top: 6px;
  }
  .ablagebild {
    display: grid;
    grid-template-columns: 110px 1fr;
    gap: 12px;
    align-items: center;
  }
  .ablagebild img {
    width: 110px;
    aspect-ratio: 4 / 3;
    touch-action: none;
    cursor: grab;
    user-select: none;
    -webkit-user-drag: none;
    object-fit: cover;
    border-radius: 10px;
    border: 1px solid var(--linie);
  }
  .zuordnen {
    display: grid;
    gap: 6px;
  }
  .rubrikzeile {
    display: grid;
    gap: 4px;
  }
  .rubrikwahl {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    font-weight: 700;
  }
  .wechsel {
    font-size: 1.3rem;
    color: var(--akzent);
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
  .tipp {
    margin: 6px 0 0;
    color: var(--text-leise);
    font-size: 0.85rem;
  }
  .aktionen {
    display: flex;
    gap: 10px;
  }
  .reihe.sperre {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 10px 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
  }
  .reihe.sperre input {
    width: 22px;
    height: 22px;
    flex: 0 0 auto;
    margin-top: 2px;
  }
  .reihe.sperre span {
    font-size: 0.9rem;
    color: var(--text-leise);
  }
  .artwahl,
  .zahlart,
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .kategorien {
    border: 1px solid var(--linie);
    border-radius: 12px;
    padding: 8px 12px 12px;
  }
  .chip {
    min-width: 48px;
  }
  .knopf.aktiv {
    background: var(--gold);
    color: var(--on-gold, #000);
  }
</style>
