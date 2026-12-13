<script lang="ts">
  import { onMount } from 'svelte';
  import {
    META_LETZTES_BACKUP,
    META_SPALTEN,
    OHNE_RUBRIK,
    alleKartenRoh,
    alleRubrikenRoh,
    karteLoeschen,
    karteSpeichern,
    metaLesen,
    metaSchreiben,
    rubrikLoeschen,
    rubrikSpeichern,
    rubrikenOrdnen,
    sortiereRubriken,
    standardRubrikenAnlegen,
    ungesichert,
    type Entwurf,
    type Karte,
    type Rubrik,
    type RubrikEntwurf,
  } from './lib/db';
  import { BACKUP_SICHTBAR, RUBRIKEN_SICHTBAR, TESTVERSION } from './lib/variante';
  import Kartenliste from './components/Kartenliste.svelte';
  import Startseite from './components/Startseite.svelte';
  import Rubrikformular from './components/Rubrikformular.svelte';
  import Kartendetail from './components/Kartendetail.svelte';
  import Kartenformular from './components/Kartenformular.svelte';
  import Info from './components/Info.svelte';
  import Sicherung from './components/Sicherung.svelte';

  type Ansicht =
    | { art: 'liste' }
    | { art: 'rubrik'; id: string }
    | { art: 'rubrikNeu' }
    | { art: 'rubrikBearbeiten'; id: string }
    | { art: 'detail'; id: string }
    | { art: 'neu'; rubrikId?: string }
    | { art: 'bearbeiten'; id: string }
    | { art: 'info' }
    | { art: 'sicherung' };

  let ansicht = $state<Ansicht>({ art: 'liste' });
  // Alle Karten inklusive der zum Schein gelöschten (für Backup und Abgleich), angezeigt werden nur die nicht gelöschten.
  let roh = $state<Karte[]>([]);
  let rubrikenRoh = $state<Rubrik[]>([]);
  let spalten = $state<2 | 3>(2);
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
  const startAnsicht: Ansicht = { art: 'liste' };

  function karteZu(a: Ansicht): Karte | undefined {
    return a.art === 'detail' || a.art === 'bearbeiten' ? karten.find((k) => k.id === a.id) : undefined;
  }
  const aktuelle = $derived(karteZu(ansicht));
  const aktuelleRubrik = $derived.by((): Rubrik | undefined => {
    if (ansicht.art !== 'rubrik' && ansicht.art !== 'rubrikBearbeiten') return undefined;
    const id = ansicht.id;
    const echte = rubriken.find((r) => r.id === id);
    if (echte) return echte;
    return ansicht.art === 'rubrik' && id === OHNE_RUBRIK ? { id: OHNE_RUBRIK, name: 'Ohne Rubrik', farbe: '#6B7280', position: 0, erstellt: 0, geaendert: 0, geloescht: null } : undefined;
  });

  async function laden() {
    if (RUBRIKEN_SICHTBAR) await standardRubrikenAnlegen();
    roh = await alleKartenRoh();
    rubrikenRoh = await alleRubrikenRoh();
    spalten = (await metaLesen(META_SPALTEN)) === 3 ? 3 : 2;
    letztesBackup = await metaLesen(META_LETZTES_BACKUP);
  }

  // Der Zurück-Knopf von Android soll in der App zurückgehen und nicht die App schliessen: jede Ansicht ist ein Verlaufseintrag.
  function gehe(a: Ansicht) {
    history.pushState($state.snapshot(a), '');
    ansicht = a;
    window.scrollTo(0, 0);
  }
  function ersetze(a: Ansicht) {
    history.replaceState($state.snapshot(a), '');
    ansicht = a;
    window.scrollTo(0, 0);
  }
  function zurueck() {
    if (history.length > 1) history.back();
    else ersetze(startAnsicht);
  }

  onMount(() => {
    const s = history.state as Ansicht | null;
    if (s && typeof s === 'object' && 'art' in s) ansicht = s;
    else history.replaceState(startAnsicht, '');

    const beiZurueck = (e: PopStateEvent) => {
      const z = e.state as Ansicht | null;
      ansicht = z && typeof z === 'object' && 'art' in z ? z : startAnsicht;
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', beiZurueck);

    laden()
      .catch((e: unknown) => {
        ladefehler = 'Die Karten konnten nicht geladen werden: ' + (e instanceof Error ? e.message : String(e));
      })
      .finally(() => (geladen = true));

    return () => window.removeEventListener('popstate', beiZurueck);
  });

  async function neuSpeichern(e: Entwurf) {
    const k = await karteSpeichern(e);
    // Den Browser bitten, den Speicher nicht von sich aus zu löschen (nicht jeder Browser sagt ja).
    void navigator.storage?.persist?.();
    await laden();
    ersetze({ art: 'detail', id: k.id });
  }

  async function aendern(id: string, e: Entwurf) {
    await karteSpeichern(e, id);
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
  async function rubrikWeg(id: string) {
    await rubrikLoeschen(id);
    await laden();
    zurueck();
  }
  async function ordnen(ids: string[]) {
    await rubrikenOrdnen(ids);
    await laden();
  }
  async function setzeSpalten(n: 2 | 3) {
    spalten = n;
    await metaSchreiben(META_SPALTEN, n);
  }

  async function loeschen(id: string) {
    await karteLoeschen(id);
    await laden();
    zurueck();
  }
</script>

{#if TESTVERSION}<div class="testband" role="note">TESTVERSION · eigene Daten</div>{/if}

<main class="seite" class:mitband={TESTVERSION}>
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
  {:else if ansicht.art === 'bearbeiten' && aktuelle}
    {@const id = aktuelle.id}
    {#key id}
      <Kartenformular karte={aktuelle} onSpeichern={(e) => aendern(id, e)} onAbbrechen={zurueck} rubriken={RUBRIKEN_SICHTBAR ? rubriken : []} />
    {/key}
  {:else if ansicht.art === 'detail' && aktuelle}
    {@const id = aktuelle.id}
    <Kartendetail karte={aktuelle} onBearbeiten={() => gehe({ art: 'bearbeiten', id })} onLoeschen={() => loeschen(id)} onZurueck={zurueck} />
  {:else if ansicht.art === 'info'}
    <Info anzahl={karten.length} {letztesBackup} onSicherung={() => gehe({ art: 'sicherung' })} onZurueck={zurueck} />
  {:else if ansicht.art === 'sicherung' && BACKUP_SICHTBAR}
    <Sicherung anzahl={karten.length} {letztesBackup} onAktualisiert={laden} onZurueck={zurueck} />
  {:else if RUBRIKEN_SICHTBAR && ansicht.art === 'rubrikNeu'}
    <Rubrikformular onSpeichern={rubrikNeuSpeichern} onAbbrechen={zurueck} />
  {:else if RUBRIKEN_SICHTBAR && ansicht.art === 'rubrikBearbeiten' && aktuelleRubrik}
    {@const rid = aktuelleRubrik.id}
    {#key rid}
      <Rubrikformular rubrik={aktuelleRubrik} anzahlKarten={zahlen[rid] ?? 0} onSpeichern={(e) => rubrikAendern(rid, e)} onLoeschen={() => rubrikWeg(rid)} onAbbrechen={zurueck} />
    {/key}
  {:else if RUBRIKEN_SICHTBAR && ansicht.art === 'rubrik' && aktuelleRubrik}
    {@const rid = aktuelleRubrik.id}
    <Kartenliste
      karten={karten.filter((k) => rubrikVon(k) === rid)}
      offen={0}
      nieGesichert={false}
      titel={aktuelleRubrik.name}
      onZurueck={zurueck}
      onRubrikBearbeiten={rid === OHNE_RUBRIK ? undefined : () => gehe({ art: 'rubrikBearbeiten', id: rid })}
      onOeffne={(id) => gehe({ art: 'detail', id })}
      onNeu={() => gehe({ art: 'neu', rubrikId: rid })}
      onInfo={() => gehe({ art: 'info' })}
      onSicherung={() => gehe({ art: 'sicherung' })}
    />
  {:else if RUBRIKEN_SICHTBAR}
    <Startseite
      {rubriken}
      {karten}
      {zahlen}
      ohneRubrik={zahlen[OHNE_RUBRIK] ?? 0}
      {spalten}
      {offen}
      nieGesichert={letztesBackup === undefined}
      onOeffneRubrik={(id) => gehe({ art: 'rubrik', id })}
      onOeffneKarte={(id) => gehe({ art: 'detail', id })}
      onNeueKarte={() => gehe({ art: 'neu' })}
      onNeueRubrik={() => gehe({ art: 'rubrikNeu' })}
      onBearbeiteRubrik={(id) => gehe({ art: 'rubrikBearbeiten', id })}
      onOrdnen={ordnen}
      onSpalten={setzeSpalten}
      onInfo={() => gehe({ art: 'info' })}
      onSicherung={() => gehe({ art: 'sicherung' })}
    />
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
