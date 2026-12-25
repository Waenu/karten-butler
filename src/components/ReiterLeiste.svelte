<script lang="ts">
  import Symbol from './Symbol.svelte';

  let {
    reiter,
    aktiv,
    onWaehle,
    kompakt = false,
    rahmen = '',
  }: { reiter: { id: string; name: string }[]; aktiv: string; onWaehle: (id: string) => void; kompakt?: boolean; rahmen?: string } = $props();

  let leiste: HTMLElement | undefined = $state();
  let links = $state(false);
  let rechts = $state(false);

  function pruefe() {
    if (!leiste) return;
    links = leiste.scrollLeft > 2;
    rechts = leiste.scrollLeft + leiste.clientWidth < leiste.scrollWidth - 2;
  }
  function schiebe(r: number) {
    leiste?.scrollBy({ left: r * Math.max(120, (leiste?.clientWidth ?? 240) * 0.6), behavior: 'smooth' });
  }
  // Der gewählte Reiter rückt in die Mitte.
  $effect(() => {
    void aktiv;
    const el = leiste?.querySelector<HTMLElement>('[aria-selected="true"]');
    el?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
  $effect(() => {
    void reiter;
    pruefe();
  });
</script>

<div class="zeile" class:kompakt style:--rahmen={rahmen || undefined}>
  <button class="pfeil" onclick={() => schiebe(-1)} disabled={!links} aria-label="Reiter nach links schieben"><Symbol name="links" /></button>
  <div class="leiste" role="tablist" aria-label="Einstellungen" bind:this={leiste} onscroll={pruefe}>
    {#each reiter as r (r.id)}
      <button role="tab" class="reiter" class:an={r.id === aktiv} aria-selected={r.id === aktiv} onclick={() => onWaehle(r.id)}>{r.name}</button>
    {/each}
  </div>
  <button class="pfeil" onclick={() => schiebe(1)} disabled={!rechts} aria-label="Reiter nach rechts schieben"><Symbol name="rechts" /></button>
</div>

<style>
  .zeile {
    display: flex;
    align-items: center;
    gap: 2px;
    margin: 8px 0 12px;
  }
  .leiste {
    flex: 1;
    min-width: 0;
    display: flex;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    scroll-snap-type: x proximity;
    overscroll-behavior-x: contain;
  }
  .leiste::-webkit-scrollbar {
    display: none;
  }
  .reiter {
    flex: 0 0 auto;
    height: 44px;
    padding: 0 16px;
    border: 0;
    border-radius: var(--radius);
    background: var(--knopf);
    font-weight: 600;
    scroll-snap-align: center;
    white-space: nowrap;
  }
  .reiter.an {
    background: var(--akzent);
    color: var(--akzent-text);
  }
  /* Kompakt (0.30.0.0): niedriger, der gewählte Reiter hat einen Rahmen in wählbarer Farbe statt einer Füllung */
  .kompakt .leiste {
    gap: 4px;
  }
  .kompakt .reiter {
    height: 36px;
    padding: 0 12px;
    font-size: 0.9rem;
    border: 2px solid transparent;
  }
  .kompakt .reiter.an {
    background: transparent;
    color: var(--text);
    border-color: var(--rahmen, var(--gold));
  }
  .kompakt .pfeil {
    height: 36px;
  }
  .pfeil {
    flex: 0 0 32px;
    width: 32px;
    height: 44px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text);
  }
  .pfeil:disabled {
    opacity: 0.25;
  }
  .pfeil :global(svg) {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
