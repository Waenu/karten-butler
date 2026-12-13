<script lang="ts">
  import { onMount } from 'svelte';
  import { META_LETZTES_BACKUP, alleKartenRoh, karteLoeschen, karteSpeichern, metaLesen, ungesichert, type Entwurf, type Karte } from './lib/db';
  import { BACKUP_SICHTBAR, TESTVERSION } from './lib/variante';
  import Kartenliste from './components/Kartenliste.svelte';
  import Kartendetail from './components/Kartendetail.svelte';
  import Kartenformular from './components/Kartenformular.svelte';
  import Info from './components/Info.svelte';
  import Sicherung from './components/Sicherung.svelte';

  type Ansicht =
    | { art: 'liste' }
    | { art: 'detail'; id: string }
    | { art: 'neu' }
    | { art: 'bearbeiten'; id: string }
    | { art: 'info' }
    | { art: 'sicherung' };

  let ansicht = $state<Ansicht>({ art: 'liste' });
  // Alle Karten inklusive der zum Schein gelöschten (für Backup und Abgleich), angezeigt werden nur die nicht gelöschten.
  let roh = $state<Karte[]>([]);
  let letztesBackup = $state<number | undefined>(undefined);
  let geladen = $state(false);
  let ladefehler = $state('');

  const karten = $derived(roh.filter((k) => k.geloescht === null));
  const offen = $derived(BACKUP_SICHTBAR ? ungesichert(roh, letztesBackup) : 0);

  function karteZu(a: Ansicht): Karte | undefined {
    return a.art === 'detail' || a.art === 'bearbeiten' ? karten.find((k) => k.id === a.id) : undefined;
  }
  const aktuelle = $derived(karteZu(ansicht));

  async function laden() {
    roh = await alleKartenRoh();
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
    else ersetze({ art: 'liste' });
  }

  onMount(() => {
    const s = history.state as Ansicht | null;
    if (s && typeof s === 'object' && 'art' in s) ansicht = s;
    else history.replaceState({ art: 'liste' }, '');

    const beiZurueck = (e: PopStateEvent) => {
      const z = e.state as Ansicht | null;
      ansicht = z && typeof z === 'object' && 'art' in z ? z : { art: 'liste' };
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
    <Kartenformular onSpeichern={neuSpeichern} onAbbrechen={zurueck} />
  {:else if ansicht.art === 'bearbeiten' && aktuelle}
    {@const id = aktuelle.id}
    {#key id}
      <Kartenformular karte={aktuelle} onSpeichern={(e) => aendern(id, e)} onAbbrechen={zurueck} />
    {/key}
  {:else if ansicht.art === 'detail' && aktuelle}
    {@const id = aktuelle.id}
    <Kartendetail karte={aktuelle} onBearbeiten={() => gehe({ art: 'bearbeiten', id })} onLoeschen={() => loeschen(id)} onZurueck={zurueck} />
  {:else if ansicht.art === 'info'}
    <Info anzahl={karten.length} {letztesBackup} onSicherung={() => gehe({ art: 'sicherung' })} onZurueck={zurueck} />
  {:else if ansicht.art === 'sicherung' && BACKUP_SICHTBAR}
    <Sicherung anzahl={karten.length} {letztesBackup} onAktualisiert={laden} onZurueck={zurueck} />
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
