import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import './app.css';
import './maxstil.css';
import { MAXSTIL } from './lib/variante';
import App from './App.svelte';

if (MAXSTIL) document.documentElement.dataset.stil = 'max';

const ziel = document.getElementById('app');
if (!ziel) throw new Error('Element #app fehlt');
mount(App, { target: ziel });

// Neue Versionen werden im Hintergrund geladen und beim nächsten Start der App aktiv.
registerSW({ immediate: true });
