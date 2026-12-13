<script lang="ts">
  import { pruefe, zeichne, type CodeTyp } from '../lib/codes';

  let { typ, nummer, gross = false }: { typ: CodeTyp; nummer: string; gross?: boolean } = $props();

  const fehler = $derived(pruefe(typ, nummer));
  const svg = $derived(fehler ? '' : zeichne(typ, nummer));
</script>

{#if fehler}
  <p class="hinweis" role="status">{fehler}</p>
{:else}
  <!-- Die Zeichnung stammt aus bwip-js und enthält nur Formen, keinen Benutzertext. -->
  <div class="code" class:gross aria-label="Strichcode">{@html svg}</div>
{/if}

<style>
  .code {
    background: #fff;
    border-radius: 12px;
    padding: 6px;
    line-height: 0;
  }
  .code :global(svg) {
    display: block;
    width: 100%;
    height: auto;
    max-height: 46vh;
  }
  .gross :global(svg) {
    max-height: 56vh;
  }
  .hinweis {
    margin: 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--fehler-bg);
    color: var(--fehler);
    font-size: 0.95rem;
  }
</style>
