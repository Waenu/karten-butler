/**
 * Kartennamen in den Kacheln nie mitten im Wort trennen (0.36.1.0):
 * Passt das längste Wort nicht in die Breite, wird die Schrift dieser Kachel kleiner (bis 60 %).
 * Erst wenn auch das nicht reicht, darf mitten im Wort umgebrochen werden (CSS `overflow-wrap: anywhere`).
 * Die Schrift wird über die Variable `--wf` verkleinert; das CSS rechnet sie in die Schriftgrösse ein.
 */
const MIN_FAKTOR = 0.6;
const elemente = new Set<HTMLElement>();
let beobachter: MutationObserver | undefined;
let geplant = 0;

export function passeEinzeln(el: HTMLElement): number {
  el.style.removeProperty('--wf');
  if (el.clientWidth === 0) return 1;
  const alt = el.style.overflowWrap;
  el.style.overflowWrap = 'normal';
  let faktor = 1;
  for (let i = 0; i < 6 && el.scrollWidth > el.clientWidth + 0.5 && faktor > MIN_FAKTOR; i++) {
    faktor = Math.max(MIN_FAKTOR, Math.floor(faktor * (el.clientWidth / el.scrollWidth) * 100 - 1) / 100);
    el.style.setProperty('--wf', String(faktor));
  }
  el.style.overflowWrap = alt;
  return faktor;
}

function alleNeu() {
  if (geplant) return;
  geplant = requestAnimationFrame(() => {
    geplant = 0;
    for (const el of elemente) if (el.isConnected) passeEinzeln(el);
  });
}

export function passeWort(el: HTMLElement, _name?: string) {
  elemente.add(el);
  if (!beobachter && typeof MutationObserver !== 'undefined') {
    beobachter = new MutationObserver(alleNeu);
    beobachter.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-st', 'class', 'data-stil'] });
    window.addEventListener('resize', alleNeu);
  }
  alleNeu();
  void document.fonts?.ready.then(alleNeu);
  return {
    update() {
      alleNeu();
    },
    destroy() {
      elemente.delete(el);
    },
  };
}
