<script lang="ts">
  import type { Snippet } from 'svelte';
  import Symbol from './Symbol.svelte';

  let { titel, onSchliessen, children }: { titel: string; onSchliessen: () => void; children: Snippet } = $props();

  function taste(e: KeyboardEvent) {
    if (e.key === 'Escape') onSchliessen();
  }
</script>

<svelte:window onkeydown={taste} />

<div class="grund" role="presentation" onclick={onSchliessen}></div>
<div class="blatt" role="dialog" aria-modal="true" aria-label={titel}>
  <div class="kopf">
    <h2>{titel}</h2>
    <button class="iconknopf" onclick={onSchliessen} aria-label="Schliessen"><Symbol name="schliessen" /></button>
  </div>
  <div class="inhalt">{@render children()}</div>
</div>

<style>
  .grund {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: rgb(0 0 0 / 0.45);
  }
  .blatt {
    position: fixed;
    z-index: 41;
    left: 50%;
    bottom: 0;
    transform: translateX(-50%);
    width: 100%;
    max-width: 440px;
    max-height: 88dvh;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    border-radius: 20px 20px 0 0;
    border: 1px solid var(--linie);
    border-bottom: 0;
    box-shadow: 0 -8px 30px rgb(0 0 0 / 0.3);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .kopf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 12px 0 20px;
  }
  h2 {
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
    color: var(--akzent);
  }
  .inhalt {
    overflow-y: auto;
    padding: 0 16px 16px;
  }
</style>
