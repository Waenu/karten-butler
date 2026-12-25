<script lang="ts">
  import { alleKartenRoh, kartenSchreiben } from '../lib/db';
  import { erneuereVorschauBilder } from '../lib/tresor';
  import { tresor } from '../lib/tresorSitzung.svelte';
  import { VORSCHAU_STUFEN, ladeKomfortSofort, ladeVorschauStufe, speichereKomfortSofort, speichereVorschauStufe } from '../lib/sicherheitEinst';

  let { onAktualisiert }: { onAktualisiert: () => void | Promise<void> } = $props();

  let stufe = $state(ladeVorschauStufe());
  let sofort = $state(ladeKomfortSofort());
  let meldung = $state('');
  let laeuft = $state(false);

  function naechsteStufe() {
    stufe = (stufe + 1) % VORSCHAU_STUFEN.length;
    speichereVorschauStufe(stufe);
    meldung = 'Gilt für Karten, die du ab jetzt sperrst. Für schon gesperrte Karten: «Vorschaubilder neu erzeugen».';
  }
  function umschalten() {
    sofort = !sofort;
    speichereKomfortSofort(sofort);
  }
  async function neuErzeugen() {
    if (laeuft) return;
    laeuft = true;
    meldung = '';
    try {
      const s = await tresor.holeSchluessel();
      if (!s) {
        meldung = 'Abgebrochen. Der Tresor blieb zu.';
        return;
      }
      const r = await erneuereVorschauBilder(await alleKartenRoh(), s.key, s.id, stufe);
      if (r.karten.length > 0) await kartenSchreiben(r.karten);
      meldung = `${r.karten.length} ${r.karten.length === 1 ? 'Vorschaubild' : 'Vorschaubilder'} neu erzeugt${r.fehler > 0 ? `, ${r.fehler} Karten liessen sich nicht öffnen` : ''}.`;
      await onAktualisiert();
    } catch (e) {
      meldung = e instanceof Error ? e.message : 'Das Erzeugen ist fehlgeschlagen.';
    } finally {
      laeuft = false;
    }
  }
</script>

<div class="zeile">
  <div class="text"><strong>Handy-Sperre zuerst anbieten</strong><span>Beim Öffnen einer gesperrten Karte fragt die App sofort nach Fingerabdruck, Gesicht oder PIN. Aus: Du tippst selbst auf «Mit Handy-Sperre entsperren».</span></div>
  <button class="wertknopf" type="button" data-komfort-sofort role="switch" aria-checked={sofort} onclick={umschalten}>{sofort ? 'Ein' : 'Aus'}</button>
</div>
<div class="zeile">
  <div class="text"><strong>Vorschau gesperrter Karten</strong><span>Wie gut man eine gesperrte Karte noch erkennt (Farbe, Logo). Lesbar wird nie etwas: Schrift und Zahlen verschwinden auf jeder Stufe.</span></div>
  <button class="wertknopf" type="button" data-vorschaustufe onclick={naechsteStufe}>{VORSCHAU_STUFEN[stufe]?.name}</button>
</div>
<button class="knopf voll" type="button" data-vorschau-neu disabled={laeuft} onclick={() => void neuErzeugen()}>{laeuft ? 'Erzeugt …' : 'Vorschaubilder neu erzeugen'}</button>
{#if meldung}<p class="hilfe" role="status" data-vorschaumeldung>{meldung}</p>{/if}

<style>
  .zeile {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 0;
    border-bottom: 1px solid var(--linie);
  }
  .text {
    display: grid;
    gap: 2px;
  }
  .text span,
  .hilfe {
    font-size: 0.85rem;
    color: var(--text-leise);
  }
  .hilfe {
    margin: 8px 0 0;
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
  .voll {
    width: 100%;
    margin-top: 10px;
  }
</style>
