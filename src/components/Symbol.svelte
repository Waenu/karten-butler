<script lang="ts">
  export type SymbolName = 'suche' | 'sonne' | 'mond' | 'auto' | 'sortieren' | 'liste' | 'karten' | 'schrift' | 'haus' | 'regler' | 'schliessen' | 'links' | 'rechts' | 'spalten2' | 'spalten3' | 'plus' | 'auge' | 'augezu' | 'haken' | 'schrift3' | 'vogel' | 'stern' | 'stapel' | 'az' | 'kacheln';
  let { name }: { name: SymbolName } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  {#if name === 'haken'}
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  {:else if name === 'schrift3'}
    <path d="M1.5 19l2.2-5.5L5.9 19M2.4 17h2.6" /><path d="M8 19l3-8 3 8M9.2 16h3.6" /><path d="M15.5 19l3.7-11 3.8 11M16.9 15.5h4.6" />
  {:else if name === 'vogel'}
    <path d="M3 8.5l3.3 1.1C7.4 6.9 10 5.5 12.5 5.5c3.3 0 5.7 2.3 5.9 5.4l2.6 3.1-3.6.2c-1.2 3.2-3.8 5-7.2 5-4 0-6.7-2.6-6.9-6.2z" /><circle cx="15.4" cy="9.6" r=".6" fill="currentColor" /><path d="M10 20.2L8.6 22M13 20.3l.4 1.7" />
  {:else if name === 'stern'}
    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.8 6.7 19.6l1.1-5.8L3.5 9.7l5.9-.8z" />
  {:else if name === 'stapel'}
    <rect x="3" y="10" width="14" height="9.5" rx="2" /><path d="M6 10V8.2c0-1.1.9-2 2-2h11c1.1 0 2 .9 2 2v6.1c0 1.1-.9 2-2 2h-2" /><path d="M9.5 6.2V5.5c0-1 .8-1.8 1.8-1.8H21" />
  {:else if name === 'az'}
    <path d="M3 11l3-7 3 7M4.2 8.5h3.6" /><path d="M3 14.5h6l-6 6.5h6" /><path d="M17 4v16M17 20l-3-3M17 20l3-3" />
  {:else if name === 'auge'}
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
  {:else if name === 'augezu'}
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 4l16 16" />
  {:else if name === 'suche'}
    <circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" />
  {:else if name === 'sonne'}
    <circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
  {:else if name === 'mond'}
    <path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />
  {:else if name === 'auto'}
    <circle cx="12" cy="12" r="8" /><path d="M12 4v16" /><path d="M12 4a8 8 0 010 16z" fill="currentColor" stroke="none" />
  {:else if name === 'sortieren'}
    <path d="M8 4v16M8 20l-3.5-3.5M8 20l3.5-3.5M16 20V4M16 4l-3.5 3.5M16 4l3.5 3.5" />
  {:else if name === 'liste'}
    <path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" />
  {:else if name === 'karten'}
    <rect x="3.5" y="4" width="17" height="7" rx="2" /><rect x="3.5" y="13" width="17" height="7" rx="2" />
  {:else if name === 'kacheln'}
    <rect x="3.5" y="4" width="7.5" height="7" rx="2" /><rect x="13" y="4" width="7.5" height="7" rx="2" /><rect x="3.5" y="13" width="7.5" height="7" rx="2" /><rect x="13" y="13" width="7.5" height="7" rx="2" />
  {:else if name === 'schrift'}
    <path d="M3 19l4.5-11L12 19M4.7 15h5.6" /><path d="M14 19l3.5-8.5L21 19M15.3 16h4.4" />
  {:else if name === 'haus'}
    <path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6" />
  {:else if name === 'regler'}
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" />
  {:else if name === 'schliessen'}
    <path d="M6 6l12 12M18 6L6 18" />
  {:else if name === 'spalten2'}
    <rect x="4" y="4" width="6.5" height="16" rx="2" /><rect x="13.5" y="4" width="6.5" height="16" rx="2" />
  {:else if name === 'spalten3'}
    <rect x="2.5" y="4" width="5" height="16" rx="1.8" /><rect x="9.5" y="4" width="5" height="16" rx="1.8" /><rect x="16.5" y="4" width="5" height="16" rx="1.8" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'links'}
    <path d="M15 5l-7 7 7 7" />
  {:else if name === 'rechts'}
    <path d="M9 5l7 7-7 7" />
  {/if}
</svg>
