<script lang="ts" module>
  import { istKachelSymbol, type KachelSymbolName } from '../lib/kachelSymbole';
  export type { KachelSymbolName };

  /** Das Symbol der Kachel: von Hand gewählt oder passend zum Namen */
  export function symbolDerRubrik(r: { name: string; symbol?: string }): KachelSymbolName {
    return istKachelSymbol(r.symbol) ? r.symbol : symbolFuerRubrik(r.name);
  }

  /** Passendes Symbol zum Rubriknamen (0.32.0.0). Unbekannte Namen bekommen den Kartenstapel. */
  export function symbolFuerRubrik(name: string): KachelSymbolName {
    const n = name.toLowerCase();
    const hat = (re: RegExp) => re.test(n);
    if (hat(/kranken|versicher|gesundheit|arzt|apotheke|spital/)) return 'krankenkasse';
    if (hat(/kredit|debit|bank|zahl|visa|master|twint|postfinance/)) return 'kreditkarte';
    if (hat(/\bid\b|ausweis|identit|führer|fuehrer|fahrausweis/)) return 'ausweis';
    if (hat(/\bpass\b|reisepass/)) return 'pass';
    if (hat(/reise|ferien|flug|hotel|bahn|sbb/)) return 'koffer';
    if (hat(/tank|benzin|auto|garage|velo/)) return 'tanken';
    if (hat(/einkauf|shop|laden|migros|coop|supermarkt|kunden|bonus|punkte/)) return 'warenkorb';
    if (hat(/mitglied|abo|verein|ticket|kino|event|club/)) return 'ticket';
    if (hat(/geschenk|gutschein/)) return 'geschenk';
    if (hat(/versich|schutz|sicher/)) return 'schild';
    if (hat(/divers|sonstig|andere|rest/)) return 'raster';
    return 'karten';
  }
</script>

<script lang="ts">
  let { name }: { name: KachelSymbolName } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ksym">
  {#if name === 'warenkorb'}
    <path d="M2.5 4h3l2.2 11h10.6l2-8H6.3" /><circle cx="9.5" cy="19.5" r="1.5" /><circle cx="17" cy="19.5" r="1.5" />
  {:else if name === 'kreditkarte'}
    <rect x="2" y="5" width="20" height="14" rx="3" /><path d="M2 10h20M6 15h4" />
  {:else if name === 'ausweis'}
    <rect x="2" y="5" width="20" height="14" rx="3" /><circle cx="8.5" cy="11" r="2" /><path d="M5.5 16c.6-1.8 2-2.5 3-2.5s2.4.7 3 2.5M14 10h5M14 14h4" />
  {:else if name === 'pass'}
    <rect x="5" y="3" width="14" height="18" rx="2" /><circle cx="12" cy="10" r="3" /><path d="M9 16.5h6M12 7v6M9 10h6" />
  {:else if name === 'krankenkasse'}
    <rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8M8 12h8" />
  {:else if name === 'tanken'}
    <rect x="5" y="3" width="9" height="18" rx="1.5" /><path d="M3 21h13M7 7h5v4H7zM14 8h2.5a1.5 1.5 0 011.5 1.5V16a1.5 1.5 0 003 0V8l-2.5-2.5" />
  {:else if name === 'koffer'}
    <path d="M5 8h14v11H5zM9 8V5h6v3M5 13h14" />
  {:else if name === 'ticket'}
    <path d="M4 7h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4z" /><path d="M14 7v10" stroke-dasharray="2 2" />
  {:else if name === 'geschenk'}
    <rect x="3" y="9" width="18" height="4" rx="1" /><path d="M5 13v8h14v-8M12 9v12M12 9C10 9 8 8 8 6s3-2.5 4 3c1-5.5 4-5 4-3s-2 3-4 3" />
  {:else if name === 'schild'}
    <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" />
  {:else if name === 'raster'}
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  {:else}
    <rect x="3" y="7" width="14" height="11" rx="2" /><path d="M7 7V6a2 2 0 012-2h10a2 2 0 012 2v9a2 2 0 01-2 2h-2" />
  {/if}
</svg>

<style>
  .ksym {
    width: 1.9rem;
    height: 1.9rem;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
