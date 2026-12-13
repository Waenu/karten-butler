import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

// Auf GitHub Pages läuft die App unter /<Repo-Name>/. Der Workflow setzt BASE entsprechend.
const base = process.env.BASE ?? '/';
// Testversion: eigene Adresse (z. B. /karten-butler/test/), eigene Daten, rotes Band, neue Funktionen zuerst nur hier.
const test = process.env.VITE_TEST === '1';

export default defineConfig({
  base,
  plugins: [
    {
      // Symbol für iPhone/Browser-Tab der Testversion
      name: 'test-symbol',
      transformIndexHtml: (html: string) => (test ? html.replace('/icons/apple-touch-icon.png', '/icons/test-apple-touch-icon.png') : html),
    },
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: test ? 'Karten Butler Test' : 'Karten Butler',
        short_name: test ? 'KB Test' : 'Karten',
        description: 'Kundenkarten offline auf dem Handy',
        lang: 'de-CH',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        theme_color: '#1E2432',
        background_color: '#F6F7F4',
        // Die Testversion hat ein rotes «TEST»-Band im Symbol, damit man sie auf dem Home-Screen von der normalen App unterscheidet.
        icons: test
          ? [
              { src: 'icons/test-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icons/test-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icons/test-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ]
          : [
              { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: `${base}index.html`,
        // Die normale App darf die Seiten der Testversion (/test/) nicht mit ihrer eigenen Startseite beantworten.
        navigateFallbackDenylist: test || base === '/' ? [] : [new RegExp(`^${base}test/`)],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
