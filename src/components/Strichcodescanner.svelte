<script lang="ts">
  import { vibriere } from '../lib/rueckmeldung';
  import { onMount } from 'svelte';
  import { typInfo } from '../lib/codes';
  import { erzeugeLeser, type Leser, type Treffer } from '../lib/scan';

  let {
    onGefunden,
    onAbbrechen,
  }: {
    onGefunden: (t: Treffer) => void;
    onAbbrechen: () => void;
  } = $props();

  let video = $state<HTMLVideoElement>();
  let strom: MediaStream | null = null;
  let fehler = $state('');
  let status = $state('Kamera wird geöffnet …');
  let art = $state<'nativ' | 'zxing' | ''>('');
  let treffer = $state<Treffer | null>(null);
  let taschenlampe = $state<boolean | null>(null);
  let bildLiest = $state(false);

  onMount(() => {
    let aktiv = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void (async () => {
      let lesen: Leser;
      try {
        const l = await erzeugeLeser();
        lesen = l.lies;
        art = l.art;
      } catch {
        fehler = 'Der Leser für Strichcodes konnte nicht geladen werden. Beim ersten Mal braucht die App dafür kurz Internet.';
        return;
      }
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('keine');
        strom = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!aktiv) {
          strom.getTracks().forEach((t) => t.stop());
          return;
        }
        const spur = strom.getVideoTracks()[0];
        const faehig = (spur?.getCapabilities?.() ?? {}) as { torch?: boolean };
        taschenlampe = faehig.torch ? false : null;
        if (video) {
          video.srcObject = strom;
          await video.play().catch(() => {});
        }
        status = 'Strichcode ins Bild halten. Er wird von selbst erkannt.';
      } catch (e) {
        const name = e instanceof DOMException ? e.name : '';
        fehler =
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'Der Browser hat den Zugriff auf die Kamera nicht erlaubt. Erlaube die Kamera für diese Seite (Schloss neben der Adresse) oder lies ein Foto des Codes.'
            : 'Die Kamera lässt sich hier nicht öffnen. Du kannst ein Foto des Codes lesen lassen oder die Nummer tippen.';
        return;
      }
      const leinwand = document.createElement('canvas');
      const z = leinwand.getContext('2d', { willReadFrequently: true });
      const schritt = async () => {
        if (!aktiv) return;
        if (video && z && video.videoWidth > 0 && !treffer) {
          const f = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
          leinwand.width = Math.round(video.videoWidth * f);
          leinwand.height = Math.round(video.videoHeight * f);
          z.drawImage(video, 0, 0, leinwand.width, leinwand.height);
          try {
            const t = await lesen(z.getImageData(0, 0, leinwand.width, leinwand.height));
            if (t && aktiv) {
              gefunden(t);
              return;
            }
          } catch {
            // dieses Bild ging nicht, das nächste
          }
        }
        timer = setTimeout(() => void schritt(), 160);
      };
      void schritt();
    })();
    return () => {
      aktiv = false;
      clearTimeout(timer);
      strom?.getTracks().forEach((t) => t.stop());
    };
  });

  function gefunden(t: Treffer) {
    treffer = t;
    status = 'Gefunden.';
    try {
      vibriere(60);
    } catch {
      // ohne Vibration
    }
  }

  async function lampe() {
    const spur = strom?.getVideoTracks()[0];
    if (!spur || taschenlampe === null) return;
    try {
      await spur.applyConstraints({ advanced: [{ torch: !taschenlampe } as MediaTrackConstraintSet] });
      taschenlampe = !taschenlampe;
    } catch {
      taschenlampe = null;
    }
  }

  /** Ausweg: ein Foto des Codes (Galerie oder Kamera-App) lesen */
  async function ausBild(e: Event) {
    const datei = (e.currentTarget as HTMLInputElement).files?.[0];
    (e.currentTarget as HTMLInputElement).value = '';
    if (!datei) return;
    bildLiest = true;
    fehler = '';
    try {
      const l = await erzeugeLeser();
      const bmp = await createImageBitmap(datei);
      for (const f of [1, 0.6, 0.35]) {
        const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)) * f;
        const c = document.createElement('canvas');
        c.width = Math.max(32, Math.round(bmp.width * k));
        c.height = Math.max(32, Math.round(bmp.height * k));
        const x = c.getContext('2d', { willReadFrequently: true });
        if (!x) break;
        x.drawImage(bmp, 0, 0, c.width, c.height);
        const t = await l.lies(x.getImageData(0, 0, c.width, c.height));
        if (t) {
          gefunden(t);
          return;
        }
      }
      status = 'Im Foto wurde kein Strichcode erkannt. Näher ran, gerade halten, gutes Licht.';
    } catch {
      status = 'Das Foto liess sich nicht lesen.';
    } finally {
      bildLiest = false;
    }
  }

  function taste(ev: KeyboardEvent) {
    if (ev.key === 'Escape') onAbbrechen();
  }
</script>

<svelte:window onkeydown={taste} />

<div class="scanner" role="dialog" aria-modal="true" aria-label="Strichcode scannen">
  <!-- svelte-ignore a11y_media_has_caption -->
  <video bind:this={video} playsinline muted></video>
  <div class="ziel" aria-hidden="true"></div>
  <div class="unten">
    {#if treffer}
      <p class="gefunden" data-scan-treffer role="status"><strong>{treffer.nummer}</strong><span>{typInfo(treffer.typ).name}</span></p>
      <div class="knoepfe">
        <button class="knopf haupt" type="button" data-scan-uebernehmen onclick={() => treffer && onGefunden(treffer)}>Übernehmen</button>
        <button class="knopf" type="button" data-scan-nochmal onclick={() => ((treffer = null), (status = 'Strichcode ins Bild halten. Er wird von selbst erkannt.'))}>Nochmal</button>
      </div>
    {:else}
      {#if fehler}<p class="meldung" role="alert">{fehler}</p>{/if}
      <p class="status" data-scan-status role="status">{status}{art ? ` (${art === 'nativ' ? 'Leser des Browsers' : 'Leser der App'})` : ''}</p>
      <div class="knoepfe">
        <label class="knopf" aria-busy={bildLiest}>
          {bildLiest ? 'Liest …' : 'Foto lesen'}
          <input type="file" accept="image/*" data-scan-datei onchange={ausBild} hidden />
        </label>
        {#if taschenlampe !== null}
          <button class="knopf" type="button" aria-pressed={taschenlampe} onclick={lampe}>Licht {taschenlampe ? 'aus' : 'an'}</button>
        {/if}
        <button class="knopf" type="button" data-scan-abbrechen onclick={onAbbrechen}>Abbrechen</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .scanner {
    position: fixed;
    inset: 0;
    z-index: 70;
    background: #000;
    display: grid;
    grid-template-rows: 1fr auto;
  }
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    min-height: 0;
  }
  .ziel {
    position: absolute;
    left: 8%;
    right: 8%;
    top: 22%;
    height: 28%;
    border: 2px dashed rgb(255 255 255 / 0.85);
    border-radius: 12px;
    pointer-events: none;
  }
  .unten {
    padding: 12px 14px calc(14px + env(safe-area-inset-bottom));
    background: var(--bg);
    display: grid;
    gap: 10px;
  }
  .status,
  .meldung {
    margin: 0;
    font-size: 0.92rem;
    color: var(--text-leise);
  }
  .meldung {
    color: var(--fehler, #b3261e);
  }
  .gefunden {
    margin: 0;
    display: grid;
    gap: 2px;
  }
  .gefunden strong {
    font-size: 1.4rem;
    word-break: break-all;
  }
  .gefunden span {
    color: var(--text-leise);
  }
  .knoepfe {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
</style>
