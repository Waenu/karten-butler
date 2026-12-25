<script lang="ts">
  import type { Snippet } from 'svelte';
  let { titel, children }: { titel: string; children: Snippet } = $props();
  let offen = $state(false);
</script>

<span class="info">
  <button class="i" type="button" aria-label={'Erklärung: ' + titel} aria-expanded={offen} onclick={() => (offen = !offen)} data-info>i</button>
  {#if offen}
    <span class="box" role="note" data-infobox>
      <strong>{titel}</strong>
      {@render children()}
    </span>
  {/if}
</span>

<style>
  .info {
    display: inline;
  }
  .i {
    width: 28px;
    height: 28px;
    margin-left: 6px;
    border-radius: 50%;
    border: 1.5px solid var(--gold);
    background: transparent;
    color: var(--text);
    font-weight: 700;
    font-style: italic;
    font-family: serif;
    cursor: pointer;
    vertical-align: middle;
  }
  .box {
    display: grid;
    gap: 6px;
    margin: 8px 0;
    padding: 10px 12px;
    border: 1px solid var(--linie);
    border-radius: 12px;
    background: var(--bg);
    font-size: 0.9rem;
    font-weight: 400;
    color: var(--text);
  }
</style>
