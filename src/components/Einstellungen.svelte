<script lang="ts">
  import type { Rubrik } from '../lib/db';
  import { ANSICHTEN, KNOEPFE, LEISTE_REIHENFOLGE, SCHRIFTEN, SORTIERUNGEN, THEMEN, knopfAn, naechste, type KnopfId, type KartenAnsicht, type Schrift, type Sortierung, type Thema } from '../lib/einstellungen';
  import { BACKUP_TAGE_WAHL } from '../lib/einstellungen';
  import { BACKUP_SICHTBAR } from '../lib/variante';
  import { VERSION } from '../lib/version';
  import ReiterLeiste from './ReiterLeiste.svelte';
  import Sheet from './Sheet.svelte';

  let {
    reiter,
    knoepfe,
    leisteOben,
    onLeisteOben,
    sortierung,
    ansicht,
    thema,
    schrift,
    spalten,
    rubriken,
    offen,
    letztesBackup,
    backupTage,
    letzter,
    onBackupTage,
    onWiederherstellen,
    onReiter,
    onThema,
    onSchrift,
    onSortierung,
    onAnsicht,
    onSpalten,
    onKnopf,
    onRubrik,
    onNeueRubrik,
    onSicherung,
    onInfo,
    onSchliessen,
  }: {
    reiter: string;
    knoepfe: number;
    leisteOben: boolean;
    onLeisteOben: (oben: boolean) => void;
    sortierung: Sortierung;
    ansicht: KartenAnsicht;
    thema: Thema;
    schrift: Schrift;
    spalten: 2 | 3;
    rubriken: Rubrik[];
    offen: number;
    letztesBackup: number | undefined;
    backupTage: number;
    /** Abgelegter Stand vor dem letzten Abgleich */
    letzter: { erstellt: number; karten: number } | null;
    onBackupTage: (t: number) => void;
    onWiederherstellen: () => void;
    onReiter: (id: string) => void;
    onThema: (t: Thema) => void;
    onSchrift: (s: Schrift) => void;
    onSortierung: (s: Sortierung) => void;
    onAnsicht: (a: KartenAnsicht) => void;
    onSpalten: (n: 2 | 3) => void;
    onKnopf: (id: KnopfId) => void;
    onRubrik: (id: string) => void;
    onNeueRubrik: () => void;
    onSicherung: () => void;
    onInfo: () => void;
    onSchliessen: () => void;
  } = $props();

  const alleReiter = $derived([
    { id: 'allgemein', name: 'Allgemein' },
    { id: 'kacheln', name: 'Kacheln' },
    { id: 'knoepfe', name: 'Knöpfe' },
    ...(BACKUP_SICHTBAR ? [{ id: 'backup', name: 'Sicherung' }] : []),
    { id: 'info', name: 'Info' },
  ]);
  const aktiv = $derived(alleReiter.some((r) => r.id === reiter) ? reiter : 'allgemein');

  const weiter = (liste: readonly { id: number }[], id: number): number => naechste(liste, id).id;
  const datum = (t: number) => new Date(t).toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' });
</script>

<Sheet titel="Einstellungen" {onSchliessen}>
  <ReiterLeiste reiter={alleReiter} {aktiv} onWaehle={onReiter} />

  {#if aktiv === 'allgemein'}
    <div class="zeile">
      <div class="text"><strong>Darstellung</strong><span>Hell, Dunkel oder wie das Handy.</span></div>
      <button class="wertknopf" onclick={() => onThema(weiter(THEMEN, thema) as Thema)}>{THEMEN[thema].name}</button>
    </div>
    <div class="zeile">
      <div class="text"><strong>Schriftgrösse</strong><span>Gilt für die ganze App.</span></div>
      <button class="wertknopf" onclick={() => onSchrift(weiter(SCHRIFTEN, schrift) as Schrift)}>{SCHRIFTEN[schrift].name}</button>
    </div>
    <div class="zeile">
      <div class="text"><strong>Sortierung</strong><span>Reihenfolge der Karten in einer Rubrik. «Frei»: Karte 1 Sekunde halten und verschieben.</span></div>
      <button class="wertknopf" onclick={() => onSortierung(weiter(SORTIERUNGEN, sortierung) as Sortierung)}>{SORTIERUNGEN[sortierung].name}</button>
    </div>
    <div class="zeile">
      <div class="text"><strong>Ansicht</strong><span>Karten als Liste oder als kleine Karten.</span></div>
      <button class="wertknopf" onclick={() => onAnsicht(weiter(ANSICHTEN, ansicht) as KartenAnsicht)}>{ANSICHTEN[ansicht].name}</button>
    </div>
    <div class="zeile">
      <div class="text"><strong>Spalten</strong><span>Für Kacheln und kleine Karten.</span></div>
      <button class="wertknopf" onclick={() => onSpalten(spalten === 2 ? 3 : 2)}>{spalten} Spalten</button>
    </div>
  {:else if aktiv === 'kacheln'}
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
  {:else if aktiv === 'knoepfe'}
    <p class="hilfe">Auf der Startseite hat die Leiste acht Plätze in zwei Reihen. Einen Knopf 1 Sekunde halten und auf einen anderen Platz oder in eine Lücke ziehen. «Neue Karte» ist immer da. Der Knopf «Einstellungen» ist nur auf Wunsch in der Leiste (unten). Sonst öffnest du die Einstellungen in einer Rubrik oben rechts. In den Rubriken liegen höchstens vier Knöpfe unten, in dieser Reihenfolge: Haus, Suche, Sortieren, Ansicht, Schrift, Hell/Dunkel, Spalten.</p>
    <div class="zeile">
      <div class="text"><strong>Leiste auf der Startseite</strong><span>Unten fest oder oben unter dem Kopf.</span></div>
      <button class="wertknopf" onclick={() => onLeisteOben(!leisteOben)}>{leisteOben ? 'Oben' : 'Unten'}</button>
    </div>
    {#each [...KNOEPFE].sort((a, b) => LEISTE_REIHENFOLGE.indexOf(a.id) - LEISTE_REIHENFOLGE.indexOf(b.id)) as k (k.id)}
      <div class="zeile">
        <div class="text"><strong>{k.name}</strong><span>{k.info}</span></div>
        <button class="wertknopf" role="switch" aria-checked={knopfAn(knoepfe, k.id)} onclick={() => onKnopf(k.id)}>{knopfAn(knoepfe, k.id) ? 'Ein' : 'Aus'}</button>
      </div>
    {/each}
  {:else if aktiv === 'backup'}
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
  {:else}
    <p class="hilfe">Karten Butler {VERSION}. Alle Daten bleiben nur auf diesem Handy.</p>
    <button class="knopf haupt voll" onclick={onInfo}>Kurzanleitung und Info</button>
  {/if}
</Sheet>

<style>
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
