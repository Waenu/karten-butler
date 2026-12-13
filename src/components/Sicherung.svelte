<script lang="ts">
  import { BackupFehler, MIN_PASSWORT, backupDateiname, entschluessle, plane, planeRubriken, pruefePasswort, verschluessle, type Plan, type RubrikPlan } from '../lib/backup';
  import { META_LETZTES_BACKUP, alleKartenRoh, alleRubrikenRoh, kartenSchreiben, metaSchreiben, rubrikenSchreiben } from '../lib/db';

  let {
    anzahl,
    letztesBackup,
    onAktualisiert,
    onZurueck,
  }: { anzahl: number; letztesBackup: number | undefined; onAktualisiert: () => Promise<void>; onZurueck: () => void } = $props();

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
  let pw1 = $state('');
  let pw2 = $state('');
  let zeigen = $state(false);
  let sichereLaeuft = $state(false);
  let sichereFehler = $state('');
  let sichereOk = $state('');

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
      const text = await verschluessle(roh, pw1, undefined, undefined, await alleRubrikenRoh());
      const name = backupDateiname();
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
          await navigator.share({ files: [new File([text], name, { type: 'application/octet-stream' })], title: 'Karten Butler Backup' });
        } catch (e) {
          if (e instanceof DOMException && e.name === 'AbortError') {
            sichereFehler = 'Teilen abgebrochen. Es wurde kein Backup vermerkt.';
            return;
          }
          throw e;
        }
      }
      await metaSchreiben(META_LETZTES_BACKUP, Date.now());
      pw1 = '';
      pw2 = '';
      sichereOk = `Backup mit ${roh.filter((k) => k.geloescht === null).length} Karten erstellt: ${name}. Leg die Datei an einen sicheren Ort, zum Beispiel in deinen Tresor.`;
      await onAktualisiert();
    } catch (e) {
      sichereFehler = e instanceof BackupFehler ? e.message : 'Das Backup konnte nicht erstellt werden: ' + (e instanceof Error ? e.message : String(e));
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
  // $state.raw: Der Plan geht unverändert in die Datenbank. Ein Svelte-Proxy liesse sich dort nicht speichern (DataCloneError).
  let plan = $state.raw<Plan | null>(null);
  let rplan = $state.raw<RubrikPlan | null>(null);
  let backupVom = $state(0);

  const MAX_BYTES = 20 * 1024 * 1024;

  async function pruefen() {
    leseFehler = '';
    leseOk = '';
    plan = null;
    rplan = null;
    if (!datei) {
      leseFehler = 'Bitte zuerst eine Backup-Datei wählen.';
      return;
    }
    if (datei.size > MAX_BYTES) {
      leseFehler = 'Die Datei ist zu gross für ein Backup von Karten Butler.';
      return;
    }
    if (!pwI) {
      leseFehler = 'Bitte das Passwort eingeben.';
      return;
    }
    liestLaeuft = true;
    try {
      const inhalt = await entschluessle(await datei.text(), pwI);
      plan = plane(await alleKartenRoh(), inhalt.karten);
      rplan = planeRubriken(await alleRubrikenRoh(), inhalt.rubriken);
      backupVom = inhalt.exportiertAm;
    } catch (e) {
      leseFehler = e instanceof BackupFehler ? e.message : 'Die Datei konnte nicht gelesen werden: ' + (e instanceof Error ? e.message : String(e));
    } finally {
      liestLaeuft = false;
    }
  }

  async function uebernehmen() {
    if (!plan) return;
    liestLaeuft = true;
    leseFehler = '';
    try {
      await kartenSchreiben(plan.schreiben);
      if (rplan) await rubrikenSchreiben(rplan.schreiben);
      leseOk = `Übernommen: ${plan.neu.length} neu, ${plan.aktualisiert.length} geändert, ${plan.geloescht.length} gelöscht.` + (rplan && rplan.schreiben.length > 0 ? ` Rubriken: ${rplan.neu.length} neu, ${rplan.geaendert.length} geändert.` : '');
      plan = null;
      rplan = null;
      pwI = '';
      datei = null;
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

<h1>Backup und Abgleich</h1>

<p class="stand">
  {anzahl} {anzahl === 1 ? 'Karte' : 'Karten'} auf diesem Gerät. Letztes Backup: <strong>{letztesBackup ? zeit(letztesBackup) : 'noch nie'}</strong>.
</p>

<section>
  <h2>1. Backup erstellen</h2>
  <p class="klein">
    Die Datei wird mit deinem Passwort verschlüsselt (AES-256). <strong>Das Passwort kann nicht wiederhergestellt werden.</strong> Ohne
    Passwort ist die Datei wertlos. Lege sie nicht auf GitHub ab.
  </p>
  <form onsubmit={(e) => { e.preventDefault(); void sichern('datei'); }}>
    <label>
      <span>Passwort (mindestens {MIN_PASSWORT} Zeichen)</span>
      <input type={zeigen ? 'text' : 'password'} bind:value={pw1} autocomplete="new-password" autocapitalize="off" spellcheck="false" />
    </label>
    <label>
      <span>Passwort wiederholen</span>
      <input type={zeigen ? 'text' : 'password'} bind:value={pw2} autocomplete="new-password" autocapitalize="off" spellcheck="false" />
    </label>
    <label class="reihe"><input type="checkbox" bind:checked={zeigen} /> <span>Passwort anzeigen</span></label>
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

<section>
  <h2>2. Backup einlesen (Abgleich)</h2>
  <p class="klein">
    Gleicht die Karten dieses Geräts mit der Datei ab: Pro Karte gilt die neuere Änderung, Löschungen werden mitübernommen. Vor dem
    Übernehmen siehst du, was sich ändert. Die Uhren beider Geräte sollten stimmen.
  </p>
  <label>
    <span>Backup-Datei</span>
    <input
      type="file"
      bind:this={eingabe}
      onchange={(e) => {
        datei = e.currentTarget.files?.[0] ?? null;
        plan = null;
        rplan = null;
        leseOk = '';
      }}
    />
  </label>
  <label>
    <span>Passwort der Datei</span>
    <input type="password" bind:value={pwI} autocomplete="off" autocapitalize="off" spellcheck="false" />
  </label>
  <div class="aktionen">
    <button class="knopf haupt" type="button" disabled={liestLaeuft} onclick={pruefen}>{liestLaeuft && !plan ? 'Entschlüsselt …' : 'Prüfen'}</button>
  </div>
  {#if leseFehler}<p class="fehler" role="alert">{leseFehler}</p>{/if}
  {#if leseOk}<p class="ok" role="status">{leseOk}</p>{/if}

  {#if plan}
    <div class="plan" role="status">
      <p><strong>Backup vom {zeit(backupVom)}</strong></p>
      <ul>
        <li><strong>{plan.neu.length}</strong> neue Karte(n){plan.neu.length ? ': ' + namen(plan.neu) : ''}</li>
        <li><strong>{plan.aktualisiert.length}</strong> geänderte Karte(n){plan.aktualisiert.length ? ': ' + namen(plan.aktualisiert) : ''}</li>
        <li><strong>{plan.geloescht.length}</strong> gelöschte Karte(n){plan.geloescht.length ? ': ' + namen(plan.geloescht) : ''}</li>
        {#if rplan && rplan.schreiben.length > 0}
          <li><strong>{rplan.neu.length}</strong> neue, <strong>{rplan.geaendert.length}</strong> geänderte Rubrik(en){rplan.neu.length + rplan.geaendert.length ? ': ' + namen([...rplan.neu, ...rplan.geaendert]) : ''}</li>
        {/if}
        <li>{plan.unveraendert} unverändert</li>
      </ul>
      {#if keineAenderung}
        <p>Dein Stand ist schon gleich oder neuer. Es gibt nichts zu übernehmen.</p>
      {:else}
        <div class="aktionen">
          <button class="knopf haupt" type="button" disabled={liestLaeuft} onclick={uebernehmen}>Übernehmen</button>
          <button class="knopf" type="button" onclick={() => { plan = null; rplan = null; }}>Verwerfen</button>
        </div>
      {/if}
    </div>
  {/if}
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
    border-radius: 14px;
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
  input[type='password'],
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
