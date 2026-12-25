<script lang="ts">
  import { onMount } from 'svelte';
  import { FOTO_MAX, FOTO_QUALITAET, KARTE_VERHAELTNIS, verkleinere, zielGroesse } from '../lib/foto';

  let {
    onFertig,
    onAbbrechen,
    onSystemkamera,
  }: {
    /** Alle aufgenommenen Bilder, schon verkleinert (JPEG als Daten-Adresse) */
    onFertig: (bilder: string[]) => void;
    onAbbrechen: () => void;
    /** Ausweg, wenn die App die Kamera nicht selbst öffnen darf: die Kamera-App des Handys (ein Bild pro Aufruf) */
    onSystemkamera: () => void;
  } = $props();

  let video = $state<HTMLVideoElement>();
  let strom: MediaStream | null = null;
  let bilder = $state<string[]>([]);
  let fehler = $state('');
  let bereit = $state(false);
  let blitz = $state(false);

  onMount(() => {
    let aktiv = true;
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('keine');
        strom = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 4096 }, height: { ideal: 2730 }, aspectRatio: { ideal: 1.5 }, advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] },
          audio: false,
        });
        if (!aktiv) {
          strom.getTracks().forEach((t) => t.stop());
          return;
        }
        if (video) {
          video.srcObject = strom;
          await video.play().catch(() => {});
        }
        bereit = true;
      } catch (e) {
        const name = e instanceof DOMException ? e.name : '';
        fehler =
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'Der Browser hat den Zugriff auf die Kamera nicht erlaubt. Erlaube die Kamera für diese Seite (Schloss neben der Adresse) oder nimm die Kamera-App des Handys.'
            : 'Die Kamera lässt sich hier nicht öffnen. Du kannst die Kamera-App des Handys nehmen.';
      }
    })();
    return () => {
      aktiv = false;
      strom?.getTracks().forEach((t) => t.stop());
    };
  });

  let aufnahmeLaeuft = false;
  /** Foto in voller Sensorauflösung mit Autofokus (ImageCapture), wo der Browser es kann. Sonst ein Bild aus dem Videostrom. */
  async function aufnehmen() {
    if (!video || !bereit || video.videoWidth === 0 || aufnahmeLaeuft) return;
    aufnahmeLaeuft = true;
    try {
      const spur = strom?.getVideoTracks()[0];
      const IC = (window as unknown as { ImageCapture?: new (t: MediaStreamTrack) => { takePhoto: () => Promise<Blob> } }).ImageCapture;
      if (spur && IC) {
        try {
          const blob = await new IC(spur).takePhoto();
          bilder.push(await verkleinere(blob));
          blitz = true;
          setTimeout(() => (blitz = false), 120);
          return;
        } catch {
          // weiter mit dem Bild aus dem Videostrom
        }
      }
      aufnehmenAusVideo();
    } finally {
      aufnahmeLaeuft = false;
    }
  }

  function aufnehmenAusVideo() {
    if (!video || video.videoWidth === 0) return;
    const { breite, hoehe } = zielGroesse(video.videoWidth, video.videoHeight, FOTO_MAX);
    const leinwand = document.createElement('canvas');
    leinwand.width = breite;
    leinwand.height = hoehe;
    const z = leinwand.getContext('2d');
    if (!z) return;
    z.drawImage(video, 0, 0, breite, hoehe);
    bilder.push(leinwand.toDataURL('image/jpeg', FOTO_QUALITAET));
    blitz = true;
    setTimeout(() => (blitz = false), 120);
  }

  function taste(e: KeyboardEvent) {
    if (e.key === 'Escape') onAbbrechen();
  }
</script>

<svelte:window onkeydown={taste} />

<div class="kamera" role="dialog" aria-modal="true" aria-label="Kamera">
  {#if fehler}
    <div class="fehlerfeld">
      <p role="alert">{fehler}</p>
      <button class="knopf haupt" type="button" onclick={onSystemkamera}>Kamera-App des Handys nehmen</button>
      <button class="knopf" type="button" onclick={onAbbrechen}>Abbrechen</button>
    </div>
  {:else}
    <!-- svelte-ignore a11y_media_has_caption -->
    <div class="buehne">
    <video bind:this={video} playsinline muted autoplay class:blitz aria-label="Vorschau der Kamera"></video>
    <div class="hilfsrahmen" style:aspect-ratio={KARTE_VERHAELTNIS} aria-hidden="true"></div>
    </div>
    <p class="hinweis">Karte quer in den Rahmen legen. 3:2 passt am besten zur Bankkarte.</p>
    {#if !bereit}<p class="warten">Kamera wird geöffnet …</p>{/if}
    <div class="leiste">
      <button class="knopf" type="button" onclick={onAbbrechen}>Abbrechen</button>
      <button class="ausloeser" type="button" onclick={aufnehmen} disabled={!bereit} aria-label="Foto aufnehmen"><span></span></button>
      <button class="knopf haupt" type="button" onclick={() => onFertig($state.snapshot(bilder))} disabled={bilder.length === 0} data-fertig>
        Fertig{bilder.length > 0 ? ` (${bilder.length})` : ''}
      </button>
    </div>
    {#if bilder.length > 0}
      <div class="streifen" aria-label="Aufgenommene Bilder">
        {#each bilder as b, i (i)}<img src={b} alt={'Aufnahme ' + (i + 1)} />{/each}
      </div>
    {/if}
  {/if}
</div>

<style>
  .kamera {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: flex;
    flex-direction: column;
    background: #000;
  }
  .buehne {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
  }
  .hilfsrahmen {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 88%;
    max-height: 90%;
    transform: translate(-50%, -50%);
    border: 2px dashed rgb(255 255 255 / 0.85);
    border-radius: 3.5%;
    box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.25);
    pointer-events: none;
  }
  .hinweis {
    margin: 0;
    padding: 6px 12px;
    background: #111;
    color: #ddd;
    font-size: 0.85rem;
    text-align: center;
  }
  video {
    flex: 1;
    min-height: 0;
    width: 100%;
    object-fit: contain;
    background: #000;
  }
  video.blitz {
    opacity: 0.4;
  }
  .warten {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: #fff;
    pointer-events: none;
  }
  .leiste {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 10px;
    padding: 12px 12px calc(12px + env(safe-area-inset-bottom));
    background: #111;
  }
  .ausloeser {
    width: 76px;
    height: 76px;
    padding: 0;
    border: 4px solid #fff;
    border-radius: 50%;
    background: transparent;
  }
  .ausloeser span {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: #fff;
    transform: scale(0.82);
  }
  .ausloeser:disabled {
    opacity: 0.4;
  }
  .ausloeser:active span {
    transform: scale(0.7);
  }
  .streifen {
    position: absolute;
    left: 0;
    right: 0;
    top: 12px;
    display: flex;
    gap: 6px;
    padding: 0 12px;
    overflow-x: auto;
  }
  .streifen img {
    height: 56px;
    border-radius: 8px;
    border: 2px solid #fff;
  }
  .fehlerfeld {
    margin: auto;
    padding: 24px;
    display: grid;
    gap: 12px;
    max-width: 420px;
    color: #fff;
  }
</style>
