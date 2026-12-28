<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { tresor } from './lib/tresorSitzung.svelte';
  import { entsperreKarte, sperreEntwurf } from './lib/tresor';
  import Tresordialog from './components/Tresordialog.svelte';
  import {
    BACKUP_TAGE_STANDARD,
    META_ANSICHT,
    META_BACKUP_SPAETER,
    META_BACKUP_TAGE,
    TAG_MS,
    backupHinweis,
    schnappschussLesen,
    META_KNOEPFE,
    META_LEISTE_LAYOUT,
    META_LEISTE_OBEN,
    META_RUBRIK_LEISTE,
    META_SUCHE_UNTEN,
    META_LETZTES_BACKUP,
    META_SCHRIFT,
    META_SORTIERUNG,
    META_SPALTEN,
    META_THEMA,
    OHNE_RUBRIK,
    alleKartenRoh,
    alleRubrikenRoh,
    farbeMerken,
    farbeVergessen,
    meineFarben,
    karteGeoeffnet,
    karteLoeschen,
    karteZurueckholen,
    karteSpeichern,
    kartenOrdnen,
    metaLesen,
    metaSchreiben,
    rubrikLoeschen,
    rubrikSpeichern,
    rubrikenOrdnen,
    sortiereRubriken,
    standardRubrikenAnlegen,
    ungesichert,
    type Entwurf,
    type KartenEntwurf,
    type Karte,
    type Rubrik,
    type RubrikEntwurf,
  } from './lib/db';
  import {
    ANSICHTEN,
    SCHRIFT_STANDARD,
    schriftAusMeta,
    begrenzeSchrift,
    naechsteSchriftStufe,
    SORTIERUNGEN,
    SORT_ALLE_RUBRIKEN,
    STANDARD_KNOEPFE,
    THEMEN,
    knopfSchalten,
    naechste,
    waehle,
    type KartenAnsicht,
    type KnopfId,
    type Schrift,
    type Sortierung,
    type Thema,
  } from './lib/einstellungen';
  import { kodiere, plaetze } from './lib/startleiste';
  import { BACKUP_SICHTBAR, RUBRIKEN_SICHTBAR, TESTVERSION, MINIATUR_SICHTBAR, SUCHE_UNTEN_SICHTBAR, KACHELREITER_SICHTBAR, MAXSTIL, SCHRIFTTYPEN_SICHTBAR } from './lib/variante';
  import { wache } from './lib/wache';
  import { cssVariablen, ladeSchriftTypen, naechsteStufe, speichereSchriftTypen, type SchriftTypen } from './lib/schriftTypen';
  import { textfarbe } from './lib/farben';
  import Kartenliste from './components/Kartenliste.svelte';
  import Startseite from './components/Startseite.svelte';
  import Rubrikformular from './components/Rubrikformular.svelte';
  import Kartendetail from './components/Kartendetail.svelte';
  import Kartenformular from './components/Kartenformular.svelte';
  import Einstellungen from './components/Einstellungen.svelte';
  import Rubrikansicht from './components/Rubrikansicht.svelte';
  import { installiereRueckmeldung, ladeRueckmeldung, setzeRueckmeldung, speichereRueckmeldung, type Rueckmeldung } from './lib/rueckmeldung';
  import { ladeVorschauStufe } from './lib/sicherheitEinst';
  import { bereinigeRahmen, ladeRahmen, speichereRahmen, ladeSucheAus, speichereSucheAus } from './lib/geraet';
  import { START_ALLE, START_KACHELN, bereinigeName, ladeName, ladeStart, speichereName, speichereStart } from './lib/geraet';
  import Info from './components/Info.svelte';
  import Sicherung from './components/Sicherung.svelte';

  type Ansicht =
    | { art: 'liste' }
    | { art: 'alle' }
    | { art: 'rubrik'; id: string }
    | { art: 'rubrikNeu' }
    | { art: 'rubrikBearbeiten'; id: string }
    | { art: 'detail'; id: string }
    | { art: 'neu'; rubrikId?: string }
    | { art: 'bearbeiten'; id: string }
    | { art: 'einstellungen' }
    | { art: 'info' }
    | { art: 'sicherung'; abschnitt?: 'einlesen' };

  let ansicht = $state<Ansicht>({ art: 'liste' });
  // Geräteeinstellungen mit Text (0.11.0.0): Name im Kopf, Startoption
  let kopfName = $state(ladeName());
  let startOption = $state(ladeStart());
  let rahmen = $state(ladeRahmen());
  function setzeRahmen(f: string) {
    rahmen = bereinigeRahmen(f);
    speichereRahmen(rahmen);
  }
  let rueckmeldung = $state<Rueckmeldung>(ladeRueckmeldung());
  function setzeRueckmeldungWahl(m: Rueckmeldung) {
    rueckmeldung = m;
    setzeRueckmeldung(m);
    speichereRueckmeldung(m);
  }
  function setzeName(n: string) {
    kopfName = bereinigeName(n);
    speichereName(kopfName);
  }
  function setzeStart(w: string) {
    startOption = w;
    speichereStart(w);
  }
  // Alle Karten inklusive der zum Schein gelöschten (für Backup und Abgleich), angezeigt werden nur die nicht gelöschten.
  let roh = $state<Karte[]>([]);
  let rubrikenRoh = $state<Rubrik[]>([]);
  let farbenListe = $state<string[]>([]);
  let leisteGespeichert = $state<number | undefined>(undefined);
  let leisteOben = $state(false);
  let sucheUnten = $state(false);
  let rubrikLeiste = $state<number | undefined>(undefined);
  async function setzeRubrikLeiste(neu: number[]) {
    rubrikLeiste = kodiere(neu);
    await metaSchreiben(META_RUBRIK_LEISTE, rubrikLeiste);
  }
  let sucheAus = $state(SCHRIFTTYPEN_SICHTBAR && ladeSucheAus());
  function setzeSucheAus(aus: boolean) {
    sucheAus = aus;
    speichereSucheAus(aus);
  }
  let spalten = $state<2 | 3>(2);
  // Einstellungen (0.4.0.0): nur auf diesem Gerät gespeichert
  let knoepfe = $state(STANDARD_KNOEPFE);
  let sortierung = $state<Sortierung>(0);
  let kartenAnsicht = $state<KartenAnsicht>(0);
  let thema = $state<Thema>(0);
  let schrift = $state<Schrift>(SCHRIFT_STANDARD);
  // Schrift pro Texttyp mit drei Stufen (0.34.0.0, nur Testversion)
  let schriftTyp = $state<SchriftTypen>(ladeSchriftTypen());
  const schriftAnzeige = $derived(SCHRIFTTYPEN_SICHTBAR ? schriftTyp.stufe + 1 : schrift);
  function waehleSchriftTyp(s: SchriftTypen) {
    schriftTyp = s;
    speichereSchriftTypen(s);
  }
  function schrittSchrift() {
    if (SCHRIFTTYPEN_SICHTBAR) waehleSchriftTyp(naechsteStufe(schriftTyp));
    else void waehleSchrift(naechsteSchriftStufe(schrift));
  }
  $effect(() => {
    if (!SCHRIFTTYPEN_SICHTBAR) return;
    const w = document.documentElement;
    w.dataset.st = '1';
    for (const [k, v] of Object.entries(cssVariablen(schriftTyp))) w.style.setProperty(k, v);
  });
  let reiter = $state('allgemein');
  let backupTage = $state(BACKUP_TAGE_STANDARD);
  let spaeterBis = $state<number | undefined>(undefined);
  let jetzt = $state(Date.now());
  let letzter = $state<{ erstellt: number; karten: number } | null>(null);
  let letztesBackup = $state<number | undefined>(undefined);
  let geladen = $state(false);
  let ladefehler = $state('');

  const karten = $derived(roh.filter((k) => k.geloescht === null));
  const offen = $derived(BACKUP_SICHTBAR ? ungesichert(roh, letztesBackup, rubrikenRoh) : 0);
  const rubriken = $derived(sortiereRubriken(rubrikenRoh.filter((r) => r.geloescht === null)));
  // Karten, deren Rubrik es nicht (mehr) gibt, landen auf der Sammelkachel «Ohne Rubrik».
  const rubrikIds = $derived(new Set(rubriken.map((r) => r.id)));
  const rubrikVon = (k: Karte): string => (rubrikIds.has(k.rubrikId) ? k.rubrikId : OHNE_RUBRIK);
  const zahlen = $derived.by(() => {
    const z: Record<string, number> = {};
    for (const k of karten) z[rubrikVon(k)] = (z[rubrikVon(k)] ?? 0) + 1;
    return z;
  });
  const hinweis = $derived(
    BACKUP_SICHTBAR ? backupHinweis({ karten: karten.length, offen, letztesBackup, jetzt, tage: backupTage, spaeterBis }) : null,
  );
  const tageSeit = $derived(letztesBackup === undefined ? 0 : Math.floor((jetzt - letztesBackup) / TAG_MS));
  const startAnsicht: Ansicht = { art: 'liste' };

  function karteZu(a: Ansicht): Karte | undefined {
    return a.art === 'detail' || a.art === 'bearbeiten' ? karten.find((k) => k.id === a.id) : undefined;
  }
  const aktuelle = $derived(karteZu(ansicht));

  // Gesperrte Karten: beim Öffnen den Tresor entsperren und die Karte im Arbeitsspeicher entschlüsseln (nie speichern).
  let klar = $state.raw<Karte | null>(null);
  let entsperrFehler = $state('');
  // Nur Primitive als Auslöser: Öffnen aktualisiert «zuletzt» und ersetzt das Kartenobjekt, das darf den Dialog nicht neu starten.
  const sperrSchluessel = $derived(aktuelle?.gesperrt ? aktuelle.id + ':' + aktuelle.geaendert : '');
  const tresorOffen = $derived(tresor.key !== null);
  $effect(() => {
    void sperrSchluessel;
    const offen = tresorOffen;
    const a = untrack(() => aktuelle);
    if (!a || !a.gesperrt) {
      klar = null;
      entsperrFehler = '';
      return;
    }
    if (!offen) {
      klar = null;
    }
    if (untrack(() => klar && klar.id === a.id && klar.geaendert === a.geaendert)) return;
    let abgebrochen = false;
    void (async () => {
      const s = await untrack(() => tresor.holeSchluessel());
      if (abgebrochen) return;
      if (!s) {
        zurueck();
        return;
      }
      try {
        klar = await entsperreKarte(a, s.key, s.id);
        entsperrFehler = '';
      } catch {
        entsperrFehler = 'Diese Karte lässt sich mit dem Tresor-Passwort dieses Geräts nicht öffnen.';
      }
    })();
    return () => {
      abgebrochen = true;
      // Verlässt man die Karte (zurück, andere Karte), schliesst sich auch ihr Dialog.
      // Die Frage «Handy-Sperre einschalten?» bleibt stehen: der Tresor ist dann schon offen und löst diese Bereinigung selbst aus.
      if (!tresor.fragt) tresor.abbrechen();
    };
  });
  /** Was angezeigt und bearbeitet wird: bei gesperrten Karten die entschlüsselte Fassung, sobald sie da ist */
  const anzeige = $derived(aktuelle?.gesperrt ? (klar && klar.id === aktuelle.id ? klar : undefined) : aktuelle);
  const aktuelleRubrik = $derived.by((): Rubrik | undefined => {
    if (ansicht.art !== 'rubrik' && ansicht.art !== 'rubrikBearbeiten') return undefined;
    const id = ansicht.id;
    const echte = rubriken.find((r) => r.id === id);
    if (echte) return echte;
    return ansicht.art === 'rubrik' && id === OHNE_RUBRIK ? { id: OHNE_RUBRIK, name: 'Ohne Rubrik', farbe: '#6B7280', position: 0, erstellt: 0, geaendert: 0, geloescht: null } : undefined;
  });

  async function farbeBehalten(hex: string) {
    await farbeMerken(hex);
    farbenListe = await meineFarben();
  }
  async function farbeEntfernen(hex: string) {
    await farbeVergessen(hex);
    farbenListe = await meineFarben();
  }

  async function laden() {
    if (RUBRIKEN_SICHTBAR) await standardRubrikenAnlegen();
    roh = await alleKartenRoh();
    rubrikenRoh = await alleRubrikenRoh();
    farbenListe = await meineFarben();
    spalten = (await metaLesen(META_SPALTEN)) === 3 ? 3 : 2;
    knoepfe = (await metaLesen(META_KNOEPFE)) ?? STANDARD_KNOEPFE;
    leisteGespeichert = await metaLesen(META_LEISTE_LAYOUT);
    rubrikLeiste = await metaLesen(META_RUBRIK_LEISTE);
    leisteOben = (await metaLesen(META_LEISTE_OBEN)) === 1;
    sucheUnten = SUCHE_UNTEN_SICHTBAR && (await metaLesen(META_SUCHE_UNTEN)) === 1;
    sortierung = waehle(SORTIERUNGEN.map((s) => s.id) as Sortierung[], await metaLesen(META_SORTIERUNG), 0);
    kartenAnsicht = waehle(ANSICHTEN.map((a) => a.id) as KartenAnsicht[], await metaLesen(META_ANSICHT), (MINIATUR_SICHTBAR ? 1 : 0) as KartenAnsicht);
    thema = waehle([0, 1, 2] as const, await metaLesen(META_THEMA), 0);
    schrift = schriftAusMeta(await metaLesen(META_SCHRIFT));
    letztesBackup = await metaLesen(META_LETZTES_BACKUP);
    backupTage = (await metaLesen(META_BACKUP_TAGE)) ?? BACKUP_TAGE_STANDARD;
    spaeterBis = await metaLesen(META_BACKUP_SPAETER);
    jetzt = Date.now();
    const sn = await schnappschussLesen();
    letzter = sn ? { erstellt: sn.erstellt, karten: sn.karten.filter((k) => k.geloescht === null).length } : null;
  }

  // Akzentfarbe (Max-Butler-Stil): ersetzt Gold in Reitern, Knöpfen, Symbolen und Schaltern
  $effect(() => {
    if (!MAXSTIL) return;
    const w = document.documentElement.style;
    if (rahmen) {
      w.setProperty('--gold', rahmen);
      w.setProperty('--akzent-text', textfarbe(rahmen));
    } else {
      w.removeProperty('--gold');
      w.removeProperty('--akzent-text');
    }
  });

  // Hell/Dunkel und Schriftgrösse wirken auf die ganze App.
  $effect(() => {
    if (!RUBRIKEN_SICHTBAR) return;
    const wurzel = document.documentElement;
    if (thema === 0) delete wurzel.dataset.thema;
    else wurzel.dataset.thema = thema === 1 ? 'hell' : 'dunkel';
    wurzel.style.fontSize = `${(17 * (SCHRIFTTYPEN_SICHTBAR ? 100 : schrift)) / 100}px`;
  });

  // Der Zurück-Knopf von Android soll in der App zurückgehen und nicht die App schliessen: jede Ansicht ist ein Verlaufseintrag.
  // Offene Fenster legen eigene Einträge in den Verlauf (wache.ts): vor jedem Ansichtswechsel wegräumen.
  const nachAbbau = (weiter: () => void) => void wache.abbauen().then(weiter);
  function gehe(a: Ansicht) {
    if (wache.aktiv()) return nachAbbau(() => gehe(a));
    history.pushState($state.snapshot(a), '');
    ansicht = a;
    window.scrollTo(0, 0);
  }
  function ersetze(a: Ansicht) {
    if (wache.aktiv()) return nachAbbau(() => ersetze(a));
    history.replaceState($state.snapshot(a), '');
    ansicht = a;
    window.scrollTo(0, 0);
  }
  function zurueck() {
    if (wache.aktiv()) return nachAbbau(zurueck);
    if (history.length > 1) history.back();
    else ersetze(startAnsicht);
  }

  onMount(() => {
    const abmelden = installiereRueckmeldung();
    const s = history.state as Ansicht | null;
    if (s && typeof s === 'object' && 'art' in s) ansicht = s;
    else history.replaceState(startAnsicht, '');

    const beiZurueck = (e: PopStateEvent) => {
      if (wache.popstate()) return;
      const z = e.state as Ansicht | null;
      ansicht = z && typeof z === 'object' && 'art' in z ? z : startAnsicht;
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', beiZurueck);
    void tresor.laden();
    const sichtbarkeit = () => tresor.sichtbarkeit(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', sichtbarkeit);

    // Startoption: nur beim frischen Öffnen. Die Kacheln bleiben darunter, «Zurück» führt also zu ihnen.
    const kaltStart = !(s && typeof s === 'object' && 'art' in s);
    laden()
      .then(() => {
        if (!RUBRIKEN_SICHTBAR || !kaltStart) return;
        const ziel = startOption;
        if (ziel === START_ALLE) gehe({ art: 'alle' });
        else if (ziel !== START_KACHELN && rubrikIds.has(ziel)) gehe({ art: 'rubrik', id: ziel });
      })
      .catch((e: unknown) => {
        ladefehler = 'Die Karten konnten nicht geladen werden: ' + (e instanceof Error ? e.message : String(e));
      })
      .finally(() => (geladen = true));

    return () => {
      window.removeEventListener('popstate', beiZurueck);
      document.removeEventListener('visibilitychange', sichtbarkeit);
      abmelden();
    };
  });

  /** Bei gesperrten Karten: mit dem Tresor-Schlüssel verschlüsseln. `null`: abgebrochen, nichts speichern. */
  async function vorbereiten(e: KartenEntwurf): Promise<Entwurf | null> {
    if (e.art === 'bank') e = { ...e, sperren: true };
    else if (e.bank) e = { ...e, bank: undefined };
    if (!e.sperren) return e;
    const s = await tresor.holeSchluessel();
    if (!s) return null;
    return sperreEntwurf(e, s.key, s.id, ladeVorschauStufe());
  }

  async function neuSpeichern(roh: KartenEntwurf) {
    const e = await vorbereiten(roh);
    if (!e) return;
    const k = await karteSpeichern(e);
    // Den Browser bitten, den Speicher nicht von sich aus zu löschen (nicht jeder Browser sagt ja).
    void navigator.storage?.persist?.();
    await laden();
    ersetze({ art: 'detail', id: k.id });
  }

  async function aendern(id: string, roh: KartenEntwurf) {
    const e = await vorbereiten(roh);
    if (!e) return;
    await karteSpeichern(e, id);
    klar = null;
    await laden();
    zurueck();
  }

  async function rubrikNeuSpeichern(e: RubrikEntwurf) {
    await rubrikSpeichern(e);
    await laden();
    zurueck();
  }
  async function rubrikAendern(id: string, e: RubrikEntwurf) {
    await rubrikSpeichern(e, id);
    await laden();
    zurueck();
  }
  /** Aus dem Reiter «Kacheln»: speichert und lädt neu, bleibt in den Einstellungen */
  async function kachelSpeichern(e: RubrikEntwurf, id?: string): Promise<Rubrik> {
    const r = await rubrikSpeichern(e, id);
    await laden();
    return r;
  }
  async function kachelLoeschen(id: string) {
    await rubrikLoeschen(id);
    await laden();
  }
  async function rubrikWeg(id: string) {
    await rubrikLoeschen(id);
    await laden();
    zurueck();
  }
  async function ordnen(ids: string[]) {
    await rubrikenOrdnen(ids);
    await laden();
  }
  const leistePlaetze = $derived(plaetze(knoepfe, leisteGespeichert, rubriken.length === 0));
  async function setzeLeisteLayout(neu: number[]) {
    leisteGespeichert = kodiere(neu);
    await metaSchreiben(META_LEISTE_LAYOUT, leisteGespeichert);
  }
  async function setzeSucheUnten(unten: boolean) {
    sucheUnten = unten;
    await metaSchreiben(META_SUCHE_UNTEN, unten ? 1 : 0);
  }
  async function setzeLeisteOben(oben: boolean) {
    leisteOben = oben;
    await metaSchreiben(META_LEISTE_OBEN, oben ? 1 : 0);
  }
  async function setzeSpalten(n: 2 | 3) {
    spalten = n;
    await metaSchreiben(META_SPALTEN, n);
  }

  async function backupSpaeter() {
    spaeterBis = Date.now() + TAG_MS;
    await metaSchreiben(META_BACKUP_SPAETER, spaeterBis);
  }
  async function setzeBackupTage(t: number) {
    backupTage = t;
    await metaSchreiben(META_BACKUP_TAGE, t);
  }

  async function waehleThema(t: Thema) {
    thema = t;
    await metaSchreiben(META_THEMA, t);
  }
  async function waehleSchrift(g: Schrift) {
    schrift = begrenzeSchrift(g);
    await metaSchreiben(META_SCHRIFT, schrift);
  }
  async function waehleSortierung(m: Sortierung) {
    sortierung = m;
    await metaSchreiben(META_SORTIERUNG, m);
  }
  async function waehleAnsicht(a: KartenAnsicht) {
    kartenAnsicht = a;
    await metaSchreiben(META_ANSICHT, a);
  }
  async function schalteKnopf(id: KnopfId) {
    knoepfe = knopfSchalten(knoepfe, id);
    await metaSchreiben(META_KNOEPFE, knoepfe);
  }
  async function ordneKarten(ids: string[]) {
    await kartenOrdnen(ids);
    await laden();
  }
  // Öffnen merkt sich «zuletzt benutzt», ohne die Liste neu zu laden.
  async function oeffneKarte(id: string) {
    gehe({ art: 'detail', id });
    const t = await karteGeoeffnet(id);
    if (t !== undefined) roh = roh.map((k) => (k.id === id ? { ...k, zuletzt: t, aufrufe: (k.aufrufe ?? 0) + 1 } : k));
  }

  async function zurueckholen(id: string) {
    await karteZurueckholen(id);
    await laden();
  }
  async function loeschen(id: string) {
    await karteLoeschen(id);
    await laden();
    zurueck();
  }
</script>

<Tresordialog />

{#if TESTVERSION}<div class="testband" role="note">TESTVERSION · eigene Daten</div>{/if}

<main class="seite" class:mitband={TESTVERSION} class:start={RUBRIKEN_SICHTBAR && (ansicht.art === 'liste' || ansicht.art === 'einstellungen')}>
  {#if ladefehler}
    <p class="fehlerbox" role="alert">{ladefehler}</p>
  {:else if !geladen}
    <p class="laden">Lädt …</p>
  {:else if ansicht.art === 'neu'}
    <Kartenformular
      onSpeichern={neuSpeichern}
      onAbbrechen={zurueck}
      rubriken={RUBRIKEN_SICHTBAR ? rubriken : []}
      rubrikId={ansicht.rubrikId && rubrikIds.has(ansicht.rubrikId) ? ansicht.rubrikId : undefined}
    />
  {:else if (ansicht.art === 'bearbeiten' || ansicht.art === 'detail') && aktuelle && !anzeige}
    <header class="kopf"><button class="knopf" onclick={zurueck} aria-label="Zurück">‹ Zurück</button></header>
    <h1>{aktuelle.name}</h1>
    <p class="laden" data-gesperrt>🔒 Gesperrte Karte. {entsperrFehler || 'Zum Anzeigen den Tresor entsperren.'}</p>
  {:else if ansicht.art === 'bearbeiten' && anzeige}
    {@const id = anzeige.id}
    {#key id}
      <Kartenformular karte={anzeige} onSpeichern={(e) => aendern(id, e)} onAbbrechen={zurueck} rubriken={RUBRIKEN_SICHTBAR ? rubriken : []} />
    {/key}
  {:else if ansicht.art === 'detail' && anzeige}
    {@const id = anzeige.id}
    <Kartendetail karte={anzeige} onBearbeiten={() => gehe({ art: 'bearbeiten', id })} onLoeschen={() => loeschen(id)} onZurueck={zurueck} />
  {:else if ansicht.art === 'info'}
    <Info anzahl={karten.length} {letztesBackup} onSicherung={() => gehe({ art: 'sicherung' })} onZurueck={zurueck} />
  {:else if ansicht.art === 'sicherung' && BACKUP_SICHTBAR}
    <Sicherung anzahl={karten.length} {letztesBackup} abschnitt={ansicht.abschnitt} onAktualisiert={laden} onZurueck={zurueck} />
  {:else if RUBRIKEN_SICHTBAR && ansicht.art === 'rubrikNeu'}
    <Rubrikformular meineFarben={farbenListe} onMerken={farbeBehalten} onVergessen={farbeEntfernen} onSpeichern={rubrikNeuSpeichern} onAbbrechen={zurueck} />
  {:else if RUBRIKEN_SICHTBAR && ansicht.art === 'rubrikBearbeiten' && aktuelleRubrik}
    {@const rid = aktuelleRubrik.id}
    {#key rid}
      <Rubrikformular meineFarben={farbenListe} onMerken={farbeBehalten} onVergessen={farbeEntfernen} rubrik={aktuelleRubrik} anzahlKarten={zahlen[rid] ?? 0} onSpeichern={(e) => rubrikAendern(rid, e)} onLoeschen={() => rubrikWeg(rid)} onAbbrechen={zurueck} />
    {/key}
  {:else if RUBRIKEN_SICHTBAR && ansicht.art === 'alle'}
    <Rubrikansicht
      {sucheUnten}
      {sucheAus}
      {rubrikLeiste}
      onRubrikLeiste={setzeRubrikLeiste}
      titel="Alle Karten"
      {karten}
      {knoepfe}
      {sortierung}
      ansicht={kartenAnsicht}
      {thema}
      schrift={schriftAnzeige}
      {spalten}
      onZurueck={zurueck}
      onEinstellungen={() => {
        reiter = 'allgemein';
        gehe({ art: 'einstellungen' });
      }}
      onOeffne={oeffneKarte}
      onNeu={() => gehe({ art: 'neu' })}
      onOrdnen={() => undefined}
      onThema={() => waehleThema(naechste(THEMEN, thema).id as Thema)}
      onSortieren={() => waehleSortierung(naechste(SORTIERUNGEN, sortierung).id as Sortierung)}
      onAnsicht={() => waehleAnsicht(naechste(ANSICHTEN, kartenAnsicht).id as KartenAnsicht)}
      onSchrift={schrittSchrift}
      onSpalten={() => setzeSpalten(spalten === 2 ? 3 : 2)}
      onHaus={() => gehe({ art: 'liste' })}
    />
  {:else if RUBRIKEN_SICHTBAR && ansicht.art === 'rubrik' && aktuelleRubrik}
    {@const rid = aktuelleRubrik.id}
    <Rubrikansicht
      {sucheUnten}
      {sucheAus}
      {rubrikLeiste}
      onRubrikLeiste={setzeRubrikLeiste}
      titel={sortierung === SORT_ALLE_RUBRIKEN ? `${aktuelleRubrik.name} · alle Rubriken` : aktuelleRubrik.name}
      karten={sortierung === SORT_ALLE_RUBRIKEN ? karten : karten.filter((k) => rubrikVon(k) === rid)}
      {knoepfe}
      {sortierung}
      ansicht={kartenAnsicht}
      {thema}
      schrift={schriftAnzeige}
      {spalten}
      onZurueck={zurueck}
      onEinstellungen={() => {
        reiter = 'kacheln';
        gehe({ art: 'einstellungen' });
      }}
      onOeffne={oeffneKarte}
      onNeu={() => gehe({ art: 'neu', rubrikId: rid })}
      onOrdnen={ordneKarten}
      onThema={() => waehleThema(naechste(THEMEN, thema).id as Thema)}
      onSortieren={() => waehleSortierung(naechste(SORTIERUNGEN, sortierung).id as Sortierung)}
      onAnsicht={() => waehleAnsicht(naechste(ANSICHTEN, kartenAnsicht).id as KartenAnsicht)}
      onSchrift={schrittSchrift}
      onSpalten={() => setzeSpalten(spalten === 2 ? 3 : 2)}
      onHaus={() => gehe({ art: 'liste' })}
    />
  {:else if RUBRIKEN_SICHTBAR}
    <Startseite
      {kopfName}
      rubriken={KACHELREITER_SICHTBAR ? rubriken.filter((r) => !r.versteckt) : rubriken}
      {karten}
      {zahlen}
      ohneRubrik={zahlen[OHNE_RUBRIK] ?? 0}
      {spalten}
      {knoepfe}
      {leistePlaetze}
      {leisteOben}
      {sucheUnten}
      {sucheAus}
      onLeisteLayout={setzeLeisteLayout}
      {sortierung}
      ansicht={kartenAnsicht}
      {thema}
      schrift={schriftAnzeige}
      {offen}
      {hinweis}
      {tageSeit}
      onSpaeter={backupSpaeter}
      onOeffneRubrik={(id) => gehe({ art: 'rubrik', id })}
      onOeffneKarte={oeffneKarte}
      onNeueKarte={() => gehe({ art: 'neu' })}
      onBearbeiteRubrik={(id) => gehe({ art: 'rubrikBearbeiten', id })}
      onOrdnen={ordnen}
      onEinstellungen={() => gehe({ art: 'einstellungen' })}
      onThema={() => waehleThema(naechste(THEMEN, thema).id as Thema)}
      onSchrift={schrittSchrift}
      onSpalten={() => setzeSpalten(spalten === 2 ? 3 : 2)}
      onSicherung={() => gehe({ art: 'sicherung' })}
    />
    {#if ansicht.art === 'einstellungen'}
      <Einstellungen
        {reiter}
        {knoepfe}
        {sortierung}
        ansicht={kartenAnsicht}
        {thema}
        {schrift}
        {spalten}
        {rubriken}
        {offen}
        {letztesBackup}
        {backupTage}
        onTresorGeaendert={laden}
        {letzter}
        onBackupTage={setzeBackupTage}
        onWiederherstellen={() => gehe({ art: 'sicherung', abschnitt: 'einlesen' })}
        geloescht={roh.filter((k) => k.geloescht !== null)}
        onZurueckholen={zurueckholen}
        onReiter={(id) => (reiter = id)}
        onThema={waehleThema}
        onSchrift={waehleSchrift}
        {schriftTyp}
        onSchriftTyp={waehleSchriftTyp}
        onSortierung={waehleSortierung}
        onAnsicht={waehleAnsicht}
        onSpalten={setzeSpalten}
        onKnopf={schalteKnopf}
        {leisteOben}
        belegt={leistePlaetze.filter((x) => x !== 0).length}
        onLeisteOben={setzeLeisteOben}
        {sucheUnten}
        {sucheAus}
        onSucheAus={setzeSucheAus}
        onSucheUnten={setzeSucheUnten}
        name={kopfName}
        onName={setzeName}
        start={startOption}
        onStart={setzeStart}
        {rahmen}
        onRahmen={setzeRahmen}
        {rueckmeldung}
        onRueckmeldung={setzeRueckmeldungWahl}
        {zahlen}
        meineFarben={farbenListe}
        onMerken={farbeBehalten}
        onVergessen={farbeEntfernen}
        onKachelSpeichern={kachelSpeichern}
        onKachelLoeschen={kachelLoeschen}
        onRubrik={(id) => gehe({ art: 'rubrikBearbeiten', id })}
        onNeueRubrik={() => gehe({ art: 'rubrikNeu' })}
        onSicherung={() => gehe({ art: 'sicherung' })}
        onInfo={() => gehe({ art: 'info' })}
        onSchliessen={zurueck}
      />
    {/if}
  {:else}
    <Kartenliste
      {karten}
      {offen}
      nieGesichert={letztesBackup === undefined}
      onOeffne={(id) => gehe({ art: 'detail', id })}
      onNeu={() => gehe({ art: 'neu' })}
      onInfo={() => gehe({ art: 'info' })}
      onSicherung={() => gehe({ art: 'sicherung' })}
    />
  {/if}
</main>

<style>
  .testband {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 10;
    padding: 3px 8px;
    background: var(--test);
    color: #fff;
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-align: center;
  }
  /* Die Startseite scrollt nie: Die Leiste ist fest, darunter braucht es keinen Platz */
  .start {
    padding-bottom: 0;
  }
  .mitband {
    padding-top: 28px;
  }
  .laden {
    text-align: center;
    color: var(--text-leise);
    padding: 40px 0;
  }
  .fehlerbox {
    margin: 24px 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--fehler-bg);
    color: var(--fehler);
  }
</style>
