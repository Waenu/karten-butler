<script lang="ts">
  import Tresorbereich from './Tresorbereich.svelte';
  import { ladeReiterOrdnung, ordneReiter, speichereReiterOrdnung, verschiebeReiter } from '../lib/reiterOrdnung';
  import { ARTEN, GROESSE_MAX, GROESSE_MIN, TYPEN, artName, naechsteArt, setzeArt, setzeGroesse, setzeStufe, type SchriftTypen, type Stufe, type TypId } from '../lib/schriftTypen';
  import { MAXSTIL, KACHELREITER_SICHTBAR, SICHERHEIT_OPTIONEN_SICHTBAR, SICHERHEIT_SICHTBAR, RUECKMELDUNG_SICHTBAR, SUCHE_UNTEN_SICHTBAR, TRESOR_SICHTBAR, SCHRIFTTYPEN_SICHTBAR } from '../lib/variante';
  import { RUECKMELDUNGEN, naechsteRueckmeldung, type Rueckmeldung } from '../lib/rueckmeldung';
  import { FARBEN, type Karte, type Rubrik, type RubrikEntwurf } from '../lib/db';
  import { hexZuHsv, hsvZuHex } from '../lib/farben';
  import Farbmischer from './Farbmischer.svelte';
  import Kachelreiter from './Kachelreiter.svelte';
  import Sicherheitsoptionen from './Sicherheitsoptionen.svelte';
  import { ANSICHTEN, KNOEPFE, LEISTE_REIHENFOLGE, SCHRIFT_MAX, SCHRIFT_MIN, SCHRIFT_SCHRITT, SCHRIFT_STANDARD, begrenzeSchrift, SORTIERUNGEN, THEMEN, knopfAn, naechste, type KnopfId, type KartenAnsicht, type Schrift, type Sortierung, type Thema } from '../lib/einstellungen';
  import { BACKUP_TAGE_WAHL } from '../lib/einstellungen';
  import { BACKUP_SICHTBAR, PAPIERKORB_SICHTBAR } from '../lib/variante';
  import { START_ALLE, START_KACHELN, naechsterStart } from '../lib/geraet';
  import { VERSION } from '../lib/version';
  import ReiterLeiste from './ReiterLeiste.svelte';
  import Symbol, { type SymbolName } from './Symbol.svelte';
  import { tick } from 'svelte';

  let {
    reiter,
    knoepfe,
    leisteOben,
    onLeisteOben,
    sucheUnten,
    onSucheUnten,
    sucheAus = false,
    onSucheAus = () => {},
    name,
    onName,
    start,
    onStart,
    rahmen,
    onRahmen,
    rueckmeldung,
    onRueckmeldung,
    sortierung,
    ansicht,
    thema,
    schrift,
    belegt,
    spalten,
    rubriken,
    offen,
    letztesBackup,
    backupTage,
    letzter,
    onBackupTage,
    onWiederherstellen,
    geloescht = [],
    onZurueckholen,
    onReiter,
    onThema,
    schriftTyp,
    onSchriftTyp,
    onSchrift,
    onSortierung,
    onAnsicht,
    onSpalten,
    onKnopf,
    zahlen,
    meineFarben,
    onMerken,
    onVergessen,
    onKachelSpeichern,
    onKachelLoeschen,
    onRubrik,
    onNeueRubrik,
    onSicherung,
    onInfo,
    onTresorGeaendert,
    onSchliessen,
  }: {
    reiter: string;
    knoepfe: number;
    leisteOben: boolean;
    onLeisteOben: (oben: boolean) => void;
    /** Suchfeld unten statt oben (nur wenn der Schalter sichtbar ist) */
    sucheUnten: boolean;
    onSucheUnten: (unten: boolean) => void;
    sucheAus?: boolean;
    onSucheAus?: (aus: boolean) => void;
    /** Name über «Karten Butler» (Gerät, nicht in der Sicherung) */
    name: string;
    onName: (n: string) => void;
    /** Startoption: «kacheln», «alle» oder die Kennung einer Rubrik */
    start: string;
    onStart: (wert: string) => void;
    /** Rahmenfarbe des gewählten Reiters, leer = Standard */
    rahmen: string;
    onRahmen: (farbe: string) => void;
    /** Rückmeldung beim Antippen (nur sichtbar, wenn der Schalter an ist) */
    rueckmeldung: Rueckmeldung;
    onRueckmeldung: (m: Rueckmeldung) => void;
    sortierung: Sortierung;
    ansicht: KartenAnsicht;
    thema: Thema;
    schrift: Schrift;
    /** Belegte Plätze der Leiste auf der Startseite (von acht) */
    belegt: number;
    spalten: 2 | 3;
    rubriken: Rubrik[];
    offen: number;
    letztesBackup: number | undefined;
    backupTage: number;
    /** Abgelegter Stand vor dem letzten Abgleich */
    letzter: { erstellt: number; karten: number } | null;
    onBackupTage: (t: number) => void;
    onWiederherstellen: () => void;
    /** Papierkorb (0.37.0.0) */
    geloescht?: Karte[];
    onZurueckholen?: (id: string) => void | Promise<void>;
    onReiter: (id: string) => void;
    onThema: (t: Thema) => void;
    onSchrift: (s: Schrift) => void;
    schriftTyp: SchriftTypen;
    onSchriftTyp: (s: SchriftTypen) => void;
    onSortierung: (s: Sortierung) => void;
    onAnsicht: (a: KartenAnsicht) => void;
    onSpalten: (n: 2 | 3) => void;
    onKnopf: (id: KnopfId) => void;
    zahlen: Record<string, number>;
    meineFarben: string[];
    onMerken: (hex: string) => void | Promise<void>;
    onVergessen: (hex: string) => void | Promise<void>;
    onKachelSpeichern: (e: RubrikEntwurf, id?: string) => Promise<Rubrik>;
    onKachelLoeschen: (id: string) => void | Promise<void>;
    onRubrik: (id: string) => void;
    onNeueRubrik: () => void;
    onSicherung: () => void;
    onInfo: () => void;
    onTresorGeaendert: () => void | Promise<void>;
    onSchliessen: () => void;
  } = $props();

  // Schrift pro Texttyp: Stufe wählen, Text antippen (Rahmen), Grösse in 1-%-Schritten und Schriftart einstellen
  let gewaehlt = $state<TypId | ''>('');
  const typIndex = $derived(TYPEN.findIndex((t) => t.id === gewaehlt));
  const gewaehltGroesse = $derived(typIndex >= 0 ? (schriftTyp.groessen[schriftTyp.stufe]?.[typIndex] ?? 100) : 100);
  const BASIS: Record<TypId, number> = { name: 1.05, nr: 1.25, text: 0.9 };
  const typFamilie = (i: number) => ARTEN.find((a) => a.id === schriftTyp.arten[i])?.css || 'inherit';
  const aendereGroesse = (w: number) => onSchriftTyp(setzeGroesse(schriftTyp, schriftTyp.stufe, typIndex, w));

  const KNOPF_SYMBOL: Record<KnopfId, SymbolName> = { suche: 'suche', thema: 'mond', sortieren: 'az', ansicht: 'liste', schrift: 'schrift3', haus: 'haus', spalten: 'spalten3', einstellungen: 'regler' };

  const SUCHE_MODI = ['Feld oben', 'Feld unten', 'Lupe, Feld oben', 'Lupe, Feld unten'];
  /** Ein Knopf, vier Möglichkeiten: Bit 1 = unten, Bit 2 = Lupe-Knopf in der Leiste */
  function weiterSuche() {
    if (SCHRIFTTYPEN_SICHTBAR && sucheAus) {
      // Aus → wieder Feld oben (Modus 0)
      onSucheAus(false);
      if (knopfAn(knoepfe, 'suche')) onKnopf('suche');
      if (sucheUnten) onSucheUnten(false);
      return;
    }
    const jetzt = (sucheUnten ? 1 : 0) + (knopfAn(knoepfe, 'suche') ? 2 : 0);
    if (SCHRIFTTYPEN_SICHTBAR && jetzt === 3) {
      onSucheAus(true);
      return;
    }
    const neu = (jetzt + 1) % 4;
    if (((neu & 2) !== 0) !== ((jetzt & 2) !== 0)) onKnopf('suche');
    if (((neu & 1) !== 0) !== ((jetzt & 1) !== 0)) onSucheUnten((neu & 1) !== 0);
  }

  let reiterOrdnung = $state<string[]>(SCHRIFTTYPEN_SICHTBAR ? ladeReiterOrdnung() : []);
  const standardReiter = $derived([
    { id: 'allgemein', name: 'Allgemein' },
    ...(SCHRIFTTYPEN_SICHTBAR ? [{ id: 'knoepfe', name: 'Startseite' }, { id: 'kacheln', name: 'Kacheln' }] : [{ id: 'kacheln', name: 'Kacheln' }, { id: 'knoepfe', name: 'Startseite' }]),
    ...(BACKUP_SICHTBAR ? [{ id: 'backup', name: 'Sicherung' }] : []),
    ...(SICHERHEIT_SICHTBAR && TRESOR_SICHTBAR ? [{ id: 'sicherheit', name: 'Sicherheit' }] : []),
    { id: 'info', name: 'Info' },
  ]);
  const alleReiter = $derived(SCHRIFTTYPEN_SICHTBAR ? ordneReiter(standardReiter, reiterOrdnung) : standardReiter);
  function schiebeReiter(id: string, r: -1 | 1) {
    reiterOrdnung = verschiebeReiter(alleReiter.map((x) => x.id), id, r);
    speichereReiterOrdnung(reiterOrdnung);
  }
  const aktiv = $derived(alleReiter.some((r) => r.id === reiter) ? reiter : 'allgemein');

  // Übersicht aller Bereiche (wie «Alle Bereiche» in Zeit Butler) und Suche über alle Einstellungen
  let uebersicht = $state(false);
  let suche = $state(false);
  let begriff = $state('');
  let sucheFeld = $state<HTMLInputElement>();
  let liste = $state<HTMLElement>();
  let keinTreffer = $state(false);
  function schliesseSuche() {
    suche = false;
    begriff = '';
  }
  $effect(() => {
    if (suche) void tick().then(() => sucheFeld?.focus());
  });
  // Zeilen ausblenden, die nicht zum Suchtext passen; leere Gruppen mit
  $effect(() => {
    if (!suche || !liste) return;
    const q = begriff.trim().toLocaleLowerCase('de-CH');
    void tick().then(() => {
      let treffer = 0;
      for (const g of liste!.querySelectorAll<HTMLElement>('.gruppe')) {
        let hier = 0;
        for (const z of g.querySelectorAll<HTMLElement>('.zeile')) {
          const passt = q === '' || (z.textContent ?? '').toLocaleLowerCase('de-CH').includes(q);
          z.hidden = !passt;
          if (passt) hier++;
        }
        for (const x of g.querySelectorAll<HTMLElement>('.hilfe, .rubriken, .knoepfe, .voll')) x.hidden = q !== '';
        g.hidden = q !== '' && hier === 0;
        treffer += hier;
      }
      keinTreffer = q !== '' && treffer === 0;
    });
  });

  const startName = $derived(
    start === START_ALLE ? 'Alle Karten' : start === START_KACHELN ? 'Kacheln' : (rubriken.find((r) => r.id === start)?.name ?? 'Kacheln'),
  );
  const weiter = (liste: readonly { id: number }[], id: number): number => naechste(liste, id).id;
  const datum = (t: number) => new Date(t).toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' });
</script>

{#snippet inhaltAllgemein()}
    <div class="zeile namenzeile">
      <div class="text"><strong>Name</strong><span>Steht klein über «Karten Butler». Leer lassen blendet die Zeile aus.</span></div>
      <input class="namenfeld" type="text" value={name} maxlength="30" autocomplete="off" aria-label="Name im Kopf" onchange={(e) => onName(e.currentTarget.value)} />
    </div>
    <div class="zeile">
      <div class="text"><strong>Beim Öffnen zeigen</strong><span>Was die App nach dem Start zuerst zeigt. «Zurück» führt zu den Kacheln.</span></div>
      <button class="wertknopf" data-start onclick={() => onStart(naechsterStart(start, rubriken.map((r) => r.id)))}>{startName}</button>
    </div>
    {#if SICHERHEIT_SICHTBAR}
      <div class="rahmenwahl" data-rahmenwahl>
        <div class="text"><strong>{MAXSTIL ? 'Akzentfarbe' : 'Rahmenfarbe'}</strong><span>{MAXSTIL ? 'Gewählter Reiter, Knöpfe, Symbole und Schalter. Gilt nur für dieses Gerät.' : 'So sieht der gewählte Reiter aus. Gilt nur für dieses Gerät.'}</span></div>
        <div class="rahmenfarben">
          <button type="button" class="rfarbe gold" class:an={rahmen === ''} aria-label="Rahmenfarbe Standard (Gold)" data-rahmen="" onclick={() => onRahmen('')}></button>
          {#each FARBEN as f (f)}
            <button type="button" class="rfarbe" class:an={rahmen === f.toLowerCase()} style:--f={f} aria-label={'Rahmenfarbe ' + f} data-rahmen={f} onclick={() => onRahmen(f.toLowerCase())}></button>
          {/each}
        </div>
        <Farbmischer wert={hexZuHsv(rahmen || '#b8892a')} onAendern={() => {}} onFertig={(c) => onRahmen(hsvZuHex(c))} />
      </div>
    {/if}
    {#if RUECKMELDUNG_SICHTBAR}
      <div class="zeile">
        <div class="text"><strong>Tasten-Rückmeldung</strong><span>Beim Antippen eines Knopfs: Aus, Vibration, Ton oder beides. Jedes Tippen wechselt zur nächsten Möglichkeit. Der Ton folgt der Medienlautstärke. Gilt nur für dieses Gerät.</span></div>
        <button class="wertknopf" data-rueckmeldung onclick={() => onRueckmeldung(naechsteRueckmeldung(rueckmeldung))}>{(RUECKMELDUNGEN.find((r) => r.id === rueckmeldung) ?? RUECKMELDUNGEN[0])?.name}</button>
      </div>
    {/if}
    <div class="zeile">
      <div class="text"><strong>Darstellung</strong><span>Hell, Dunkel oder wie das Handy.</span></div>
      <button class="wertknopf" onclick={() => onThema(weiter(THEMEN, thema) as Thema)}>{THEMEN[thema].name}</button>
    </div>
    {#if SCHRIFTTYPEN_SICHTBAR}
      <div class="schrifttypen" data-schrifttypen>
        <div class="text"><strong>Schriftgrösse und Schriftart</strong><span>Der Knopf «AAA» wechselt zwischen drei Stufen. Wähle eine Stufe, tippe dann auf einen Text und stelle Grösse und Schriftart ein. Jede Stufe hat eigene Grössen.</span></div>
        <div class="stufenwahl" role="radiogroup" aria-label="Stufe">
          {#each [0, 1, 2] as i (i)}
            <button type="button" class="wertknopf stufe" role="radio" aria-checked={schriftTyp.stufe === i} data-stufe={i} aria-label={`Stufe ${i + 1}`} onclick={() => onSchriftTyp(setzeStufe(schriftTyp, i as Stufe))}>
              <span style:font-size={`${0.9 + i * 0.3}rem`}>A</span>
            </button>
          {/each}
        </div>
        <div class="typvorschau" data-schriftvorschau>
          {#each TYPEN as t, i (t.id)}
            <button type="button" class="typzeile" class:gewaehlt={gewaehlt === t.id} data-typ={t.id} aria-pressed={gewaehlt === t.id} onclick={() => (gewaehlt = gewaehlt === t.id ? '' : t.id)} style:font-size={`${(BASIS[t.id] * (schriftTyp.groessen[schriftTyp.stufe]?.[i] ?? 100)) / 100}rem`} style:font-family={typFamilie(i)}>{t.beispiel}</button>
          {/each}
        </div>
        {#if gewaehlt}
          <div class="typsteuerung" data-typsteuerung>
            <strong>{TYPEN[typIndex]?.name}, Stufe {schriftTyp.stufe + 1}</strong>
            <div class="schriftwahl">
              <button class="wertknopf klein" type="button" data-gr-minus aria-label="1 Prozent kleiner" disabled={gewaehltGroesse <= GROESSE_MIN} onclick={() => aendereGroesse(gewaehltGroesse - 1)}>−</button>
              <output class="schriftwert" data-gr-wert aria-live="polite">{gewaehltGroesse} %</output>
              <button class="wertknopf klein" type="button" data-gr-plus aria-label="1 Prozent grösser" disabled={gewaehltGroesse >= GROESSE_MAX} onclick={() => aendereGroesse(gewaehltGroesse + 1)}>+</button>
            </div>
            <input class="regler" type="range" min={GROESSE_MIN} max={GROESSE_MAX} step="1" value={gewaehltGroesse} data-gr-regler aria-label="Grösse in Prozent" oninput={(e) => aendereGroesse(Number(e.currentTarget.value))} />
            <div class="zeile artzeile">
              <div class="text"><strong>Schriftart</strong><span>Gilt für alle drei Stufen.</span></div>
              <button class="wertknopf" type="button" data-art onclick={() => onSchriftTyp(setzeArt(schriftTyp, typIndex, naechsteArt(schriftTyp.arten[typIndex] ?? '')))} style:font-family={typFamilie(typIndex)}>{artName(schriftTyp.arten[typIndex] ?? '')}</button>
            </div>
          </div>
        {/if}
      </div>
    {:else}
    <div class="zeile schriftzeile">
      <div class="text"><strong>Schriftgrösse</strong><span>Gilt für die ganze App, in 5-%-Schritten von {SCHRIFT_MIN} bis {SCHRIFT_MAX} %.</span></div>
      <div class="schriftwahl">
        <button class="wertknopf klein" type="button" data-schrift-minus aria-label="Schrift kleiner, 5 Prozent" disabled={schrift <= SCHRIFT_MIN} onclick={() => onSchrift(begrenzeSchrift(schrift - SCHRIFT_SCHRITT))}>−</button>
        <output class="schriftwert" data-schriftwert aria-live="polite">{schrift} %</output>
        <button class="wertknopf klein" type="button" data-schrift-plus aria-label="Schrift grösser, 5 Prozent" disabled={schrift >= SCHRIFT_MAX} onclick={() => onSchrift(begrenzeSchrift(schrift + SCHRIFT_SCHRITT))}>+</button>
        <button class="wertknopf klein" type="button" data-schrift-standard aria-label="Schrift auf 100 Prozent zurücksetzen" disabled={schrift === SCHRIFT_STANDARD} onclick={() => onSchrift(SCHRIFT_STANDARD)}>100 %</button>
      </div>
    </div>
    <div class="schriftvorschau" data-schriftvorschau aria-label="Vorschau der Schriftgrösse">
      <span class="vorschau-etikett">So gross wird die Schrift ({schrift} %)</span>
      <div class="vorschau-text" style:font-size={`${(1 * schrift) / 100}em`}>
        <strong>Migros Cumulus</strong>
        <span>Karte Nr. 2000 1234 5678</span>
        <span class="vorschau-klein">Beispieltext: Kasse, Rubrik, Einstellungen</span>
      </div>
    </div>
    {/if}
    {#if SCHRIFTTYPEN_SICHTBAR}
      <div class="reiterordnung" data-reiterordnung>
        <div class="text"><strong>Reihenfolge der Einstellungen</strong><span>Mit ▲ und ▼ legst du fest, in welcher Reihenfolge die Reiter oben stehen.</span></div>
        {#each alleReiter as r, i (r.id)}
          <div class="ordnungszeile" data-reiter-id={r.id}>
            <span>{r.name}</span>
            <button type="button" class="wertknopf klein" aria-label={`${r.name} nach oben`} disabled={i === 0} onclick={() => schiebeReiter(r.id, -1)}>▲</button>
            <button type="button" class="wertknopf klein" aria-label={`${r.name} nach unten`} disabled={i === alleReiter.length - 1} onclick={() => schiebeReiter(r.id, 1)}>▼</button>
          </div>
        {/each}
      </div>
    {/if}
    <div class="zeile">
      <div class="text"><strong>Sortierung</strong><span>Reihenfolge der Karten in einer Rubrik. «Frei»: Karte 1 Sekunde halten und verschieben.</span></div>
      <button class="wertknopf" onclick={() => onSortierung(weiter(SORTIERUNGEN, sortierung) as Sortierung)}>{(SORTIERUNGEN.find((s) => s.id === sortierung) ?? SORTIERUNGEN[0])?.name}</button>
    </div>
    <div class="zeile">
      <div class="text"><strong>Ansicht</strong><span>Karten als Liste oder als kleine Karten.</span></div>
      <button class="wertknopf" onclick={() => onAnsicht(weiter(ANSICHTEN, ansicht) as KartenAnsicht)}>{(ANSICHTEN.find((a) => a.id === ansicht) ?? ANSICHTEN[0])?.name}</button>
    </div>
    <div class="zeile">
      <div class="text"><strong>Spalten</strong><span>Für Kacheln und kleine Karten.</span></div>
      <button class="wertknopf" onclick={() => onSpalten(spalten === 2 ? 3 : 2)}>{spalten} Spalten</button>
    </div>
  {/snippet}
{#snippet inhaltKacheln()}
  {#if KACHELREITER_SICHTBAR}
    {#if !MAXSTIL}<p class="hilfe">Kachel antippen, dann Name, Sichtbarkeit und Farbe ändern. Reihenfolge: auf der Startseite eine Kachel 1 Sekunde halten und verschieben.</p>{/if}
    <Kachelreiter {rubriken} {zahlen} {meineFarben} {onMerken} {onVergessen} onSpeichern={onKachelSpeichern} onLoeschen={onKachelLoeschen} />
  {:else}
    <p class="hilfe">Tippen: Name und Farbe ändern. Reihenfolge: auf der Startseite eine Kachel 1 Sekunde halten und verschieben.</p>
    <ul class="rubriken">
      {#each rubriken as r (r.id)}
        <li>
          <button class="rubrik" onclick={() => onRubrik(r.id)}>
            <span class="punkt" style:background={r.farbe} aria-hidden="true"></span>
            <span class="rname">{r.name}</span>
          </button>
        </li>
      {/each}
    </ul>
    <button class="knopf haupt voll" onclick={onNeueRubrik}>＋ Neue Rubrik</button>
  {/if}
  {/snippet}
{#snippet inhaltKnoepfe()}
    <p class="hilfe" data-belegt>{belegt} von 8 Plätzen belegt. {SCHRIFTTYPEN_SICHTBAR ? 'Ein: Der Knopf liegt auf der Startseite. Aus: nicht.' : 'Neben jedem Schalter steht ein Home-Symbol: leuchtet es, liegt der Schalter auf der Startseite, ist es blass, nicht.'} «Neue Karte» ist immer da. Die Plätze ordnest du auf der Startseite: einen Knopf 1 Sekunde halten und verschieben. In den Rubriken liegen höchstens vier Knöpfe unten, in dieser Reihenfolge: Home, Suche, Sortieren, Ansicht, Schrift, Hell/Dunkel, Spalten.</p>
    {#each [...KNOEPFE].sort((a, b) => LEISTE_REIHENFOLGE.indexOf(a.id) - LEISTE_REIHENFOLGE.indexOf(b.id)) as k (k.id)}
      <div class="zeile">
        {#if SCHRIFTTYPEN_SICHTBAR}<span class="knopfsymbol" aria-hidden="true"><Symbol name={KNOPF_SYMBOL[k.id]} /></span>{/if}
        <div class="text"><strong>{k.name}</strong><span>{k.info}</span></div>
        <button class="wertknopf hausschalter" class:ein-aus={SCHRIFTTYPEN_SICHTBAR} type="button" role="switch" aria-checked={knopfAn(knoepfe, k.id)} aria-label={`${k.name} ${knopfAn(knoepfe, k.id) ? 'liegt auf der Startseite' : 'liegt nicht auf der Startseite'}`} onclick={() => onKnopf(k.id)}>
          {#if SCHRIFTTYPEN_SICHTBAR}{knopfAn(knoepfe, k.id) ? 'Ein' : 'Aus'}{:else}<Symbol name="haus" />{/if}
        </button>
      </div>
    {/each}
    {#if SUCHE_UNTEN_SICHTBAR}
      <div class="zeile">
        <div class="text"><strong>Suche</strong><span>Jedes Tippen wechselt: Feld oben, Feld unten (über der Knopfzeile, näher am Daumen), Lupe mit Feld oben, Lupe mit Feld unten{SCHRIFTTYPEN_SICHTBAR ? ', Aus (kein Suchfeld, keine Lupe)' : ''}. Beim Lupen-Knopf erscheint das Feld erst nach Tippen.</span></div>
        <button class="wertknopf" data-suche-modus onclick={weiterSuche}>{sucheAus && SCHRIFTTYPEN_SICHTBAR ? 'Aus' : SUCHE_MODI[(sucheUnten ? 1 : 0) + (knopfAn(knoepfe, 'suche') ? 2 : 0)]}</button>
      </div>
    {/if}
    <div class="zeile">
      <div class="text"><strong>Knopfzeile oben / unten</strong><span>Unten fest oder oben unter dem Kopf.</span></div>
      <button class="wertknopf" onclick={() => onLeisteOben(!leisteOben)}>{leisteOben ? 'Oben' : 'Unten'}</button>
    </div>
  {/snippet}
{#snippet inhaltSicherung()}
    <p class="hilfe">
      {letztesBackup === undefined ? 'Noch nie gesichert.' : `Letzte Sicherung: ${datum(letztesBackup)}.`}
      {offen > 0 ? (letztesBackup === undefined ? '' : ` ${offen} Änderung${offen === 1 ? '' : 'en'} seither.`) : ' Alles gesichert.'}
    </p>
    <div class="zeile">
      <div class="text"><strong>Erinnerung</strong><span>Hinweis auf der Startseite, wenn die letzte Sicherung so alt ist und es Änderungen gibt. «Später» blendet ihn einen Tag aus.</span></div>
      <button class="wertknopf" onclick={() => onBackupTage(BACKUP_TAGE_WAHL[(BACKUP_TAGE_WAHL.indexOf(backupTage) + 1) % BACKUP_TAGE_WAHL.length] ?? 30)}>{backupTage > 0 ? `${backupTage} Tage` : 'Aus'}</button>
    </div>
    <div class="knoepfe">
      <button class="knopf haupt voll" onclick={onSicherung}>Sichern</button>
      <button class="knopf voll" onclick={onWiederherstellen}>Wiederherstellen (Datei laden)</button>
    </div>
    <p class="hilfe">
      {letzter
        ? `Vor jedem Abgleich legt die App den alten Stand ab (zuletzt ${datum(letzter.erstellt)}, ${letzter.karten} Karten). Zurückholen: unter «Sicherung und Abgleich».`
        : 'Vor jedem Abgleich legt die App den alten Stand ab, damit du ihn zurückholen kannst.'}
      Das ersetzt keine Sicherung: Löschst du die Websitedaten des Browsers, ist auch dieser Stand weg.
    </p>
    {#if PAPIERKORB_SICHTBAR}
      <div data-papierkorb>
        <p class="hilfe"><strong>Papierkorb</strong><br />{geloescht.length === 0 ? 'Keine gelöschten Karten.' : 'Gelöschte Karten samt Nummer und Fotos. «Zurückholen» legt die Karte wieder an ihren Platz.'}</p>
        {#each [...geloescht].sort((a, b) => (b.geloescht ?? 0) - (a.geloescht ?? 0)) as k (k.id)}
          <div class="zeile" data-papierkorb-karte={k.name}>
            <div class="text"><strong>{k.name}</strong><span>{rubriken.find((r) => r.id === k.rubrikId)?.name ?? 'Ohne Rubrik'}, gelöscht {datum(k.geloescht ?? 0)}</span></div>
            <button class="wertknopf" type="button" data-zurueckholen onclick={() => void onZurueckholen?.(k.id)}>Zurückholen</button>
          </div>
        {/each}
      </div>
    {/if}
  {/snippet}
{#snippet inhaltInfo()}
    <p class="hilfe">Karten Butler {VERSION}. Alle Daten bleiben nur auf diesem Handy.</p>
    <button class="knopf haupt voll" onclick={onInfo}>Kurzanleitung und Info</button>
    {#if TRESOR_SICHTBAR && !SICHERHEIT_SICHTBAR}<Tresorbereich onAktualisiert={onTresorGeaendert} />{/if}
  {/snippet}
{#snippet inhaltSicherheit()}
    <p class="hilfe">Tresor und Handy-Sperre. Gesperrte Karten sind mit einem gemeinsamen Passwort verschlüsselt. Die Handy-Sperre (Fingerabdruck, Gesicht, PIN oder Muster) öffnet den Tresor ohne Passwort.</p>
    <Tresorbereich onAktualisiert={onTresorGeaendert} />
    {#if SICHERHEIT_OPTIONEN_SICHTBAR}<Sicherheitsoptionen onAktualisiert={onTresorGeaendert} />{/if}
  {/snippet}

{#snippet bereich(id: string)}
  {#if id === 'allgemein'}{@render inhaltAllgemein()}
  {:else if id === 'kacheln'}{@render inhaltKacheln()}
  {:else if id === 'knoepfe'}{@render inhaltKnoepfe()}
  {:else if id === 'backup'}{@render inhaltSicherung()}
  {:else if id === 'sicherheit'}{@render inhaltSicherheit()}
  {:else}{@render inhaltInfo()}
  {/if}
{/snippet}

<svelte:window onkeydown={(e) => e.key === 'Escape' && (suche ? schliesseSuche() : onSchliessen())} />

<div class="seite-einst" role="dialog" aria-modal="true" aria-label="Einstellungen">
  <header class="kopfzeile">
    <button class="iconknopf" onclick={onSchliessen} aria-label="Zur Startseite"><Symbol name={MAXSTIL ? 'haken' : 'haus'} /></button>
    <h2>{suche ? 'Suche' : uebersicht || MAXSTIL ? 'Einstellungen' : alleReiter.find((r) => r.id === aktiv)?.name}</h2>
    <button class="iconknopf" onclick={() => (suche ? schliesseSuche() : (suche = true))} aria-label={suche ? 'Suche schliessen' : 'Suchen'}><Symbol name={suche ? 'schliessen' : 'suche'} /></button>
  </header>

  {#if suche}
    <input class="sucheingabe" type="search" placeholder="Einstellung suchen" aria-label="Einstellung suchen" autocomplete="off" bind:value={begriff} bind:this={sucheFeld} />
  {:else if !uebersicht}
    <ReiterLeiste reiter={alleReiter} {aktiv} kompakt={SICHERHEIT_SICHTBAR} {rahmen} onWaehle={(id) => { uebersicht = false; onReiter(id); }} />
  {/if}

  <div class="liste" bind:this={liste}>
    {#if suche}
      {#each alleReiter as r (r.id)}
        <section class="gruppe" data-gruppe={r.id}>
          <h3>{r.name}</h3>
          {@render bereich(r.id)}
        </section>
      {/each}
      <p class="hilfe nichts" hidden={!keinTreffer}>Keine Einstellung gefunden.</p>
    {:else if uebersicht}
      <div class="alle">
        {#each alleReiter as r (r.id)}
          <button class="knopf bereichknopf" onclick={() => { uebersicht = false; onReiter(r.id); }}>{r.name}</button>
        {/each}
      </div>
    {:else}
      {@render bereich(aktiv)}
    {/if}
  </div>

  {#if !suche && !uebersicht}
    <button class="knopf voll alle-bereiche" onclick={() => (uebersicht = true)}>‹  Alle Bereiche</button>
  {/if}
  <p class="version">Karten Butler · Version {VERSION}</p>
</div>

<style>
  .rahmenwahl {
    display: grid;
    gap: 10px;
    padding: 12px 0;
    border-bottom: 1px solid var(--linie);
  }
  .rahmenwahl .text {
    display: grid;
    gap: 2px;
  }
  .rahmenwahl .text span {
    font-size: 0.85rem;
    color: var(--text-leise);
  }
  .rahmenfarben {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .rfarbe {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 2px solid transparent;
    background: var(--f);
  }
  .rfarbe.gold {
    background: var(--gold);
  }
  .rfarbe.an {
    border-color: var(--text);
    box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--gold);
  }
  .namenfeld {
    font: inherit;
    font-size: 0.88rem;
    flex: 0 1 150px;
    min-width: 0;
    height: 44px;
    padding: 0 12px;
    border: 1.5px solid var(--gold);
    border-radius: var(--radius);
    background: var(--flaeche);
    font-weight: 700;
  }
  /* Eigene Seite wie in Zeit Butler: Kopf mit Haus links und Suche rechts, Reiter, Zeilen, unten «Alle Bereiche» */
  .seite-einst {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: flex;
    flex-direction: column;
    max-width: 440px;
    margin: 0 auto;
    padding: 28px 12px calc(8px + env(safe-area-inset-bottom));
    background: var(--bg);
  }
  .kopfzeile {
    display: grid;
    grid-template-columns: 44px 1fr 44px;
    align-items: center;
    gap: 8px;
    padding: 8px 0 4px;
  }
  .kopfzeile h2 {
    margin: 0;
    text-align: center;
    font-size: 1.25rem;
    font-weight: 400;
    color: var(--text-leise);
  }
  /* Die Suche blendet Zeilen per Attribut aus, das Svelte nicht sieht */
  .seite-einst :global([hidden]) {
    display: none !important;
  }
  .liste {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 2px;
  }
  .sucheingabe {
    width: 100%;
    min-height: 48px;
    margin: 8px 0 4px;
    padding: 10px 14px;
    border: 1px solid var(--linie);
    border-radius: var(--radius);
    background: var(--flaeche);
  }
  .gruppe h3 {
    margin: 14px 0 0;
    font-size: 0.95rem;
    color: var(--akzent);
  }
  .nichts {
    text-align: center;
    padding: 24px 0;
  }
  .alle {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    padding: 12px 0;
  }
  .bereichknopf {
    min-height: 44px;
    padding: 8px 6px;
  }
  .alle-bereiche {
    margin: 8px 0 4px;
  }
  .version {
    margin: 4px 0 0;
    text-align: center;
    color: var(--text-leise);
    font-size: 0.85rem;
  }
  .zeile {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--linie);
  }
  .text {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .text span {
    color: var(--text-leise);
    font-size: 0.85rem;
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
  .knopfsymbol {
    flex: 0 0 auto;
    width: 28px;
    color: var(--gold);
    display: grid;
    place-items: center;
  }
  .knopfsymbol :global(svg) {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .hausschalter.ein-aus {
    min-width: 72px;
    opacity: 1;
  }
  .hausschalter {
    min-width: 56px;
    padding: 0;
    display: grid;
    place-items: center;
    opacity: 0.4;
  }
  .hausschalter[aria-checked='true'] {
    opacity: 1;
  }
  .hausschalter :global(svg) {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .reiterordnung {
    display: grid;
    gap: 6px;
    padding: 10px 0;
  }
  .ordnungszeile {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
  }
  .ordnungszeile span {
    flex: 1;
  }
  .schrifttypen {
    display: grid;
    gap: 10px;
    padding: 10px 0;
  }
  .stufenwahl {
    display: flex;
    gap: 8px;
  }
  .wertknopf.stufe {
    min-width: 56px;
    display: grid;
    place-items: center;
  }
  .wertknopf.stufe span {
    line-height: 1;
  }
  .typvorschau {
    display: grid;
    gap: 6px;
    border: 1.5px solid var(--linie, #888);
    border-radius: var(--radius);
    background: var(--flaeche);
    padding: 10px;
    overflow: hidden;
  }
  .typzeile {
    display: block;
    width: 100%;
    text-align: left;
    padding: 6px 8px;
    border: 2px solid transparent;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .typzeile.gewaehlt {
    border-color: var(--gold);
  }
  .typsteuerung {
    display: grid;
    gap: 8px;
    padding: 10px;
    border: 1.5px solid var(--gold);
    border-radius: var(--radius);
  }
  .regler {
    width: 100%;
    accent-color: var(--gold);
  }
  .artzeile {
    padding: 0;
  }
  .schriftzeile {
    flex-wrap: wrap;
  }
  .schriftwahl {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-left: auto;
  }
  .wertknopf.klein {
    min-width: 44px;
    padding: 0 10px;
    font-size: 1.1rem;
  }
  .wertknopf:disabled {
    opacity: 0.35;
  }
  .schriftwert {
    min-width: 62px;
    text-align: center;
    font-weight: 700;
  }
  .schriftvorschau {
    border: 1.5px solid var(--gold);
    border-radius: var(--radius);
    background: var(--flaeche);
    padding: 10px 14px 14px;
    display: grid;
    gap: 8px;
    overflow: hidden;
  }
  .vorschau-etikett {
    font-size: 0.8rem;
    color: var(--text-leise);
  }
  .vorschau-text {
    display: grid;
    gap: 2px;
  }
  .vorschau-klein {
    font-size: 0.85em;
    color: var(--text-leise);
  }
  .wertknopf[aria-checked='true'] {
    background: var(--akzent);
    color: var(--akzent-text);
  }
  .hilfe {
    margin: 4px 0 12px;
    color: var(--text-leise);
    font-size: 0.9rem;
  }
  .voll {
    width: 100%;
  }
  .knoepfe {
    display: grid;
    gap: 10px;
    margin: 12px 0;
  }
  .rubriken {
    list-style: none;
    margin: 0 0 12px;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .rubrik {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 52px;
    padding: 0 14px;
    border: 1px solid var(--linie);
    border-radius: var(--radius);
    background: var(--flaeche);
    text-align: left;
  }
  .punkt {
    flex: 0 0 22px;
    height: 22px;
    border-radius: 50%;
  }
  .rname {
    font-weight: 700;
  }
</style>
