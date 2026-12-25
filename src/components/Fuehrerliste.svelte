<script lang="ts">
  import { FUEHRER_KATEGORIEN } from '../lib/arten';
  let { markiert = [] }: { markiert?: string[] } = $props();
</script>

<ul class="liste" data-fuehrerliste>
  {#each FUEHRER_KATEGORIEN as k (k.id)}
    <li class:mein={markiert.includes(k.id)}><strong>{k.id}</strong> <span>{k.stichwort}</span></li>
  {/each}
</ul>
<em class="hinweis">Kurze Stichworte, ohne Gewähr. Verbindlich ist dein Ausweis und das Strassenverkehrsamt.</em>

<style>
  .liste {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 4px;
  }
  li {
    display: flex;
    gap: 8px;
    padding: 2px 6px;
    border-radius: 8px;
  }
  li strong {
    min-width: 2.6em;
  }
  li.mein {
    background: color-mix(in srgb, var(--gold) 22%, transparent);
  }
  .hinweis {
    font-size: 0.8rem;
    color: var(--text-leise);
  }
</style>
