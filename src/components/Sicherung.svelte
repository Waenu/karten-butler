<script lang="ts">
  import { BackupFehler, MIN_PASSWORT, backupDateiname, entschluessle, fotosBehalten, plane, planeRubriken, pruefePasswort, pruefeVorUebernahme, leseHinweis, MAX_HINWEIS, verschluessle, type Plan, type RubrikPlan, type Warnung } from '../lib/backup';
  import { onMount } from 'svelte';
  import { META_LETZTES_BACKUP, alleKartenRoh, alleRubrikenRoh, farbenZusammenfuehren, kartenSchreiben, meineFarben, metaSchreiben, rubrikenSchreiben, schnappschussLesen, schnappschussSpeichern, schnappschussZurueck, tresorLesen, tresorSchreiben } from '../lib/db';
  import { entscheideTresor, istGesperrt, type TresorDaten } from '../lib/tresor';
  import { tresor as tresorSitzung } from '../lib/tresorSitzung.svelte';

  let {
    anzahl,
    letztesBackup,
    abschnitt,
    onAktualisiert,
    onZurueck,
  }: { anzahl: number; letztesBackup: number | undefined; abschnitt?: 'einlesen'; onAktualisiert: () => Promise<void>; onZurueck: () => void } = $props();

  const zeit = (ms: number) => new Date(ms).toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' });

  // Teilen (z. B. an Nearby Share oder eine andere App) gibt es nicht auf jedem Gerät.
  const kannTeilen = (() => {
    try {
      const test = new File(['x'], 'x.kbk', { type: 'application/octet-stream' });
      return typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [test] });
    } catch {
      return false;
    }
  })();

  // ---- Backup erstellen ----
  import PasswortFeld from './PasswortFeld.svelte';
  import { ladePwHinweis, speicherePwHinweis } from '../lib/geraet';
  let hinweisEin = $state(ladePwHinweis());
  let pw1 = $state('');
  let pw2 = $state('');
  let zeigen = $state(false);
  let sichereLaeuft = $state(false);
  let sichereFehler = $state('');
  let sichereOk = $state('');
  /** Freier Text im Dateinamen, damit sich mehrere Sicherungen unterscheiden lassen */
  let sicherungsText = $state('');

  // Das Drive-Hub ist entfernt (0.18.0.0). Adresse und Schlüssel von früher werden vom Gerät gelöscht.
  try {
    localStorage.removeItem('kb-hub');
    localStorage.removeItem('kb-hub-test');
  } catch {
    /* nur Komfort */
  }

  async function sichern(modus: 'datei' | 'teilen') {
    sichereFehler = '';
    sichereOk = '';
    const f = pruefePasswort(pw1);
    if (f) {
      sichereFehler = f;
      return;
    }
    if (pw1 !== pw2) {
      sichereFehler = 'Die beiden Passwörter sind nicht gleich.';
      return;
    }
    sichereLaeuft = true;
    try {
      const roh = await alleKartenRoh();
      const text = await verschluessle(roh, pw1, undefined, undefined, await alleRubrikenRoh(), await meineFarben(), hinweisEin, await tresorLesen());
      speicherePwHinweis(hinweisEin);
      const name = backupDateiname(new Date(), sicherungsText);
      if (modus === 'datei') {
        const blob = new Blob([text], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      } else {
        try {
          await navigator.share({ files: [new File([text], name, { type: 'application/octet-stream' })], title: 'Karten Butler Sicherung' });
        } catch (e) {
          if (e instanceof DOMException && e.name === 'AbortError') {
            sichereFehler = 'Teilen abgebrochen. Es wurde keine Sicherung vermerkt.';
            return;
          }
          throw e;
        }
      }
      await metaSchreiben(META_LETZTES_BACKUP, Date.now());
      pw1 = '';
      pw2 = '';
      sichereOk = `Gesichert: ${roh.filter((k) => k.geloescht === null).length} Karten in ${name}. Leg die Datei an einen sicheren Ort, zum Beispiel in deinen Tresor.`;
      await onAktualisiert();
    } catch (e) {
      sichereFehler = e instanceof BackupFehler ? e.message : 'Das Sichern ist fehlgeschlagen: ' + (e instanceof Error ? e.message : String(e));
    } finally {
      sichereLaeuft = false;
    }
  }

  // ---- Backup einlesen ----
  let datei = $state<File | null>(null);
  let pwI = $state('');
  let eingabe = $state<HTMLInputElement>();
  let liestLaeuft = $state(false);
  let leseFehler = $state('');
  let leseOk = $state('');
  let dateiHinweis = $state('');
  // $state.raw: Der Plan geht unverändert in die Datenbank. Ein Svelte-Proxy liesse sich dort nicht speichern (DataCloneError).
  let plan = $state.raw<Plan | null>(null);
  let fremdeFarben: string[] = [];
  let fremderTresor: TresorDaten | null = null;
  let tresorUebernehmen = false;
  let rplan = $state.raw<RubrikPlan | null>(null);
  let backupVom = $state(0);
  let warnungen = $state.raw<Warnung[]>([]);
  let bestaetigt = $state(false);
  let einlesenEl = $state<HTMLElement>();
  const brauchtBestaetigung = $derived(warnungen.some((w) => w.bestaetigen));

  // Der Stand vor dem letzten Abgleich (zum Zurückholen)
  let letzter = $state<{ erstellt: number; grund: string; karten: number } | null>(null);
  let zurueckSicher = $state(false);
  let zurueckMeldung = $state('');
  async function ladeLetzten() {
    const sn = await schnappschussLesen();
    letzter = sn ? { erstellt: sn.erstellt, grund: sn.grund, karten: sn.karten.filter((k) => k.geloescht === null).length } : null;
  }
  async function zurueckholen() {
    zurueckMeldung = '';
    try {
      const ok = await schnappschussZurueck();
      zurueckSicher = false;
      zurueckMeldung = ok ? 'Der gespeicherte Stand ist zurück. Der Stand davor ist jetzt als «letzter Stand» abgelegt.' : 'Es gibt keinen gespeicherten Stand.';
      await ladeLetzten();
      await onAktualisiert();
    } catch (e) {
      zurueckMeldung = 'Zurückholen fehlgeschlagen: ' + (e instanceof Error ? e.message : String(e));
    }
  }
  onMount(() => {
    void ladeLetzten();
    if (abschnitt === 'einlesen') setTimeout(() => einlesenEl?.scrollIntoView?.({ block: 'start' }), 50);
  });

  const MAX_BYTES = 300 * 1024 * 1024;

  async function pruefen() {
    leseFehler = '';
    leseOk = '';
    plan = null;
    rplan = null;
    if (!datei) {
      leseFehler = 'Bitte zuerst eine Sicherungsdatei wählen.';
      return;
    }
    if (datei.size > MAX_BYTES) {
      leseFehler = 'Die Datei ist zu gross für eine Sicherung von Karten Butler.';
      return;
    }
    if (!pwI) {
      leseFehler = 'Bitte das Passwort eingeben.';
      return;
    }
    liestLaeuft = true;
    try {
      const inhalt = await entschluessle(await datei.text(), pwI);
      const lokal = await alleKartenRoh();
      const entscheid = entscheideTresor(
        await tresorLesen(),
        inhalt.tresor,
        lokal.filter((k) => k.geloescht === null && istGesperrt(k)).length,
        inhalt.karten.filter((k) => k.geloescht === null && istGesperrt(k)).length,
      );
      if (entscheid.art === 'fehler') {
        leseFehler = entscheid.meldung ?? 'Der Tresor lässt sich nicht abgleichen.';
        return;
      }
      fremderTresor = inhalt.tresor;
      tresorUebernehmen = entscheid.art === 'uebernehmen';
      plan = plane(lokal, inhalt.karten);
      warnungen = pruefeVorUebernahme(lokal, inhalt.karten, plan);
      bestaetigt = false;
      rplan = planeRubriken(await alleRubrikenRoh(), inhalt.rubriken);
      fremdeFarben = inhalt.farben;
      backupVom = inhalt.exportiertAm;
    } catch (e) {
      leseFehler = e instanceof BackupFehler ? e.message : 'Die Datei konnte nicht gelesen werden: ' + (e instanceof Error ? e.message : String(e));
    } finally {
      liestLaeuft = false;
    }
  }

  async function uebernehmen() {
    if (!plan) return;
    if (brauchtBestaetigung && !bestaetigt) return;
    liestLaeuft = true;
    leseFehler = '';
    try {
      // Vorher den jetzigen Stand ablegen, damit sich ein falscher Abgleich zurücknehmen lässt.
      const abgelegt = await schnappschussSpeichern('vor dem Abgleich');
      if (tresorUebernehmen && fremderTresor) {
        await tresorSchreiben(fremderTresor);
        await tresorSitzung.zuruecksetzen();
      }
      await kartenSchreiben(fotosBehalten(plan.schreiben, await alleKartenRoh()));
      if (rplan) await rubrikenSchreiben(rplan.schreiben);
      await farbenZusammenfuehren(fremdeFarben);
      leseOk = `Übernommen: ${plan.neu.length} neu, ${plan.aktualisiert.length} geändert, ${plan.geloescht.length} gelöscht.` + (rplan && rplan.schreiben.length > 0 ? ` Rubriken: ${rplan.neu.length} neu, ${rplan.geaendert.length} geändert.` : '');
      if (abgelegt) leseOk += ' Der Stand davor ist abgelegt: unter «3. Zurückholen» kannst du ihn wiederherstellen.';
      plan = null;
      rplan = null;
      warnungen = [];
      pwI = '';
      datei = null;
      await ladeLetzten();
      if (eingabe) eingabe.value = '';
      await onAktualisiert();
    } catch (e) {
      leseFehler = 'Das Übernehmen ist fehlgeschlagen: ' + (e instanceof Error ? e.message : String(e));
    } finally {
      liestLaeuft = false;
    }
  }

  const keineAenderung = $derived(plan !== null && plan.schreiben.length === 0 && (rplan?.schreiben.length ?? 0) === 0);
  const namen = (karten: { name: string }[]) => karten.slice(0, 8).map((k) => k.name).join(', ') + (karten.length > 8 ? ' …' : '');
</script>

<header class="kopf">
  <button class="knopf" onclick={onZurueck} aria-label="Zurück">‹ Zurück</button>
</header>

<h1>Sicherung und Abgleich</h1>

<p class="stand">
  {anzahl} {anzahl === 1 ? 'Karte' : 'Karten'} auf diesem Gerät. Letzte Sicherung: <strong>{letztesBackup ? zeit(letztesBackup) : 'noch nie'}</strong>.
</p>

<section>
  <h2>1. Sichern</h2>
  <p class="klein">
    Die Datei wird mit deinem Passwort verschlüsselt (AES-256). <strong>Das Passwort kann nicht wiederhergestellt werden.</strong> Ohne
    Passwort ist die Datei wertlos. Lege sie nicht auf GitHub ab.
  </p>
  <form onsubmit={(e) => { e.preventDefault(); void sichern('datei'); }}>
    <label>
      <span>Passwort (mindestens {MIN_PASSWORT} Zeichen)</span>
      <PasswortFeld bind:wert={pw1} bind:zeigen beschriftung="Passwort (mindestens 10 Zeichen)" />
    </label>
    <label>
      <span>Passwort wiederholen</span>
      <PasswortFeld bind:wert={pw2} bind:zeigen beschriftung="Passwort wiederholen" />
    </label>
    <label>
      <span>Name der Sicherung (freiwillig, kommt in den Dateinamen)</span>
      <input type="text" bind:value={sicherungsText} maxlength="60" autocomplete="off" placeholder="z. B. vor Ferien" />
    </label>
    <label>
      <span>Passwort-Hinweis (freiwillig)</span>
      <input type="text" bind:value={hinweisEin} maxlength={MAX_HINWEIS} autocomplete="off" data-pwhinweis placeholder="z. B. Strasse der Kindheit plus Jahr" />
    </label>
    <p class="klein" data-pwhinweis-info>Der Hinweis steht <strong>lesbar</strong> im Kopf der Sicherungsdatei und wird auf diesem Gerät gemerkt, nicht in der Sicherung. Schreib nie das Passwort selbst oder Teile davon hinein, nur eine Erinnerungshilfe.</p>
    <div class="aktionen">
      <button class="knopf haupt" type="submit" disabled={sichereLaeuft}>{sichereLaeuft ? 'Verschlüsselt …' : 'Als Datei speichern'}</button>
      {#if kannTeilen}
        <button class="knopf" type="button" disabled={sichereLaeuft} onclick={() => sichern('teilen')}>Teilen</button>
      {/if}
    </div>
  </form>
  {#if sichereFehler}<p class="fehler" role="alert">{sichereFehler}</p>{/if}
  {#if sichereOk}<p class="ok" role="status">{sichereOk}</p>{/if}
</section>

<section bind:this={einlesenEl} id="einlesen">
  <h2>2. Sicherung einlesen (Wiederherstellen und Abgleich)</h2>
  <p class="klein">
    Gleicht die Karten dieses Geräts mit der Datei ab: Pro Karte gilt die neuere Änderung, Löschungen werden mitübernommen. Auf einem
    leeren Gerät werden einfach alle Karten aus der Datei übernommen (Wiederherstellen). Karten, die in der Datei fehlen, bleiben
    hier erhalten, nur ausdrücklich gelöschte werden gelöscht. Vor dem Übernehmen siehst du, was sich ändert. Die Uhren beider
    Geräte sollten stimmen.
  </p>
  <label>
    <span>Sicherungsdatei</span>
    <input
      type="file"
      bind:this={eingabe}
      onchange={(e) => {
        datei = e.currentTarget.files?.[0] ?? null;
        dateiHinweis = '';
        if (datei && datei.size <= MAX_BYTES) void datei.text().then((t) => (dateiHinweis = t ? leseHinweis(t) : '')).catch(() => (dateiHinweis = ''));
        plan = null;
        rplan = null;
        leseOk = '';
      }}
    />
  </label>
  {#if dateiHinweis || ladePwHinweis()}
    <p class="hinweisbox" data-hinweisanzeige>Passwort-Hinweis: <strong>{dateiHinweis || ladePwHinweis()}</strong>{dateiHinweis ? ' (aus der Datei)' : ' (von diesem Gerät)'}</p>
  {/if}
  <label>
    <span>Passwort der Datei</span>
    <PasswortFeld bind:wert={pwI} bind:zeigen beschriftung="Passwort der Datei" />
  </label>
  <div class="aktionen">
    <button class="knopf haupt" type="button" disabled={liestLaeuft} onclick={pruefen}>{liestLaeuft && !plan ? 'Entschlüsselt …' : 'Prüfen'}</button>
  </div>
  {#if leseFehler}<p class="fehler" role="alert">{leseFehler}</p>{/if}
  {#if leseOk}<p class="ok" role="status">{leseOk}</p>{/if}

  {#if plan}
    <div class="plan" role="status">
      <p><strong>Sicherung vom {zeit(backupVom)}</strong></p>
      <ul>
        <li><strong>{plan.neu.length}</strong> neue Karte(n){plan.neu.length ? ': ' + namen(plan.neu) : ''}</li>
        <li><strong>{plan.aktualisiert.length}</strong> geänderte Karte(n){plan.aktualisiert.length ? ': ' + namen(plan.aktualisiert) : ''}</li>
        <li><strong>{plan.geloescht.length}</strong> gelöschte Karte(n){plan.geloescht.length ? ': ' + namen(plan.geloescht) : ''}</li>
        {#if rplan && rplan.schreiben.length > 0}
          <li><strong>{rplan.neu.length}</strong> neue, <strong>{rplan.geaendert.length}</strong> geänderte Rubrik(en){rplan.neu.length + rplan.geaendert.length ? ': ' + namen([...rplan.neu, ...rplan.geaendert]) : ''}</li>
        {/if}
        <li>{plan.unveraendert} unverändert</li>
      </ul>
      {#each warnungen as w (w.art)}
        <p class={w.bestaetigen ? 'fehler' : 'hinweisbox'} role={w.bestaetigen ? 'alert' : 'status'}>{w.text}</p>
      {/each}
      {#if keineAenderung}
        <p>Dein Stand ist schon gleich oder neuer. Es gibt nichts zu übernehmen.</p>
      {:else}
        {#if brauchtBestaetigung}
          <label class="reihe"><input type="checkbox" bind:checked={bestaetigt} /> <span>Ich habe die Warnung gelesen und will trotzdem übernehmen.</span></label>
        {/if}
        <div class="aktionen">
          <button class="knopf haupt" type="button" disabled={liestLaeuft || (brauchtBestaetigung && !bestaetigt)} onclick={uebernehmen}>{brauchtBestaetigung ? 'Trotzdem übernehmen' : 'Übernehmen'}</button>
          <button class="knopf" type="button" onclick={() => { plan = null; rplan = null; }}>Verwerfen</button>
        </div>
      {/if}
    </div>
  {/if}
</section>

<section>
  <h2>3. Zurückholen</h2>
  <p class="klein">
    Vor jedem Abgleich legt die App den bisherigen Stand in diesem Browser ab. Falls ein Abgleich nicht gewollt war, holst du ihn
    hier zurück. Das Zurückholen lässt sich selbst wieder rückgängig machen. Dieser abgelegte Stand ist <strong>kein Ersatz für ein
    Sicherung</strong>: Er geht verloren, wenn die Browserdaten gelöscht werden.
  </p>
  {#if letzter}
    <p class="stand">Abgelegt: <strong>{zeit(letzter.erstellt)}</strong> ({letzter.grund}), {letzter.karten} {letzter.karten === 1 ? 'Karte' : 'Karten'}.</p>
    {#if zurueckSicher}
      <p class="fehler" role="alert">Dieser Stand ersetzt alle Karten auf diesem Gerät. Der jetzige Stand wird dafür abgelegt.</p>
      <div class="aktionen">
        <button class="knopf haupt" type="button" onclick={zurueckholen}>Ja, zurückholen</button>
        <button class="knopf" type="button" onclick={() => (zurueckSicher = false)}>Abbrechen</button>
      </div>
    {:else}
      <div class="aktionen"><button class="knopf" type="button" onclick={() => (zurueckSicher = true)}>Diesen Stand zurückholen</button></div>
    {/if}
  {:else}
    <p class="stand">Noch kein Stand abgelegt.</p>
  {/if}
  {#if zurueckMeldung}<p class="ok" role="status">{zurueckMeldung}</p>{/if}
</section>

<style>
  .kopf {
    padding: 14px 0 6px;
  }
  h1 {
    margin: 8px 0 8px;
    font-size: 1.5rem;
  }
  h2 {
    margin: 0 0 6px;
    font-size: 1.1rem;
  }
  section {
    margin: 18px 0;
    padding: 14px;
    border: 1px solid var(--linie);
    border-radius: var(--radius);
    background: var(--flaeche);
    display: grid;
    gap: 10px;
  }
  .stand {
    margin: 0;
    color: var(--text-leise);
  }
  .klein {
    margin: 0;
    font-size: 0.92rem;
    color: var(--text-leise);
  }
  form {
    display: grid;
    gap: 10px;
  }
  label {
    display: grid;
    gap: 4px;
  }
  label > span {
    font-size: 0.9rem;
    color: var(--text-leise);
  }
  label.reihe {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  label.reihe input {
    width: 22px;
    height: 22px;
  }
  input[type='text'],
  input[type='file'] {
    width: 100%;
    min-height: 48px;
    padding: 10px 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--bg);
  }
  .aktionen {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .fehler {
    margin: 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--fehler-bg);
    color: var(--fehler);
  }
  .ok {
    margin: 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--ok-bg);
    color: var(--ok);
  }
  .hinweisbox {
    margin: 0 0 8px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--warn-bg);
    color: var(--warn);
  }
  .plan .fehler {
    margin-bottom: 8px;
  }
  .plan {
    padding: 12px;
    border-radius: 12px;
    background: var(--bg);
    border: 1px solid var(--linie);
  }
  .plan p {
    margin: 0 0 6px;
  }
  .plan ul {
    margin: 0 0 10px;
    padding-left: 20px;
    overflow-wrap: anywhere;
  }
</style>
