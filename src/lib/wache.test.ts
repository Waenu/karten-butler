import { describe, expect, it } from 'vitest';
import { erzeugeWache } from './wache';

/** Nachbau des Browser-Verlaufs: `go` meldet sich wie im Browser erst später mit «popstate». */
function aufbau() {
  const eintraege: unknown[] = [{ art: 'liste' }, { art: 'neu' }];
  let platz = 1;
  const gemeldet: boolean[] = [];
  const wache = erzeugeWache(() => ({
    get state() {
      return eintraege[platz];
    },
    pushState(z: unknown) {
      eintraege.splice(++platz);
      eintraege.push(z);
    },
    go(n: number) {
      setTimeout(() => {
        platz += n;
        gemeldet.push(wache.popstate());
      }, 0);
    },
  }));
  const tasteZurueck = () => {
    platz--;
    return wache.popstate();
  };
  const warte = () => new Promise((r) => setTimeout(r, 5));
  return { wache, tasteZurueck, warte, platz: () => platz, gemeldet };
}

describe('Zurück-Wache', () => {
  it('ohne Fenster bleibt die Zurück-Taste bei der App', () => {
    const a = aufbau();
    expect(a.wache.popstate()).toBe(false);
  });
  it('schliesst das oberste Fenster zuerst, das angefangene Formular zuletzt', () => {
    const a = aufbau();
    const zu: string[] = [];
    a.wache.anmelden(() => zu.push('scanner'));
    a.wache.anmelden(() => zu.push('formular'), true);
    expect(a.tasteZurueck()).toBe(true);
    expect(a.tasteZurueck()).toBe(true);
    expect(zu).toEqual(['scanner', 'formular']);
    expect(a.platz()).toBe(1);
    expect(a.wache.aktiv()).toBe(false);
  });
  it('Schliessen über den Knopf nimmt den Eintrag wieder weg, ohne die Ansicht zu wechseln', async () => {
    const a = aufbau();
    const ab = a.wache.anmelden(() => {});
    expect(a.platz()).toBe(2);
    ab();
    await a.warte();
    expect(a.platz()).toBe(1);
    expect(a.gemeldet).toEqual([true]);
    ab(); // zweites Abmelden tut nichts
    await a.warte();
    expect(a.platz()).toBe(1);
  });
  it('abbauen räumt alle Einträge auf einmal weg', async () => {
    const a = aufbau();
    a.wache.anmelden(() => {});
    a.wache.anmelden(() => {});
    await a.wache.abbauen();
    expect(a.platz()).toBe(1);
    expect(a.wache.aktiv()).toBe(false);
  });
  it('ein neues Fenster wartet, bis das alte aus dem Verlauf ist', async () => {
    const a = aufbau();
    const ab = a.wache.anmelden(() => {});
    ab();
    a.wache.anmelden(() => {});
    await a.warte();
    expect(a.platz()).toBe(2);
    expect(a.tasteZurueck()).toBe(true);
    expect(a.platz()).toBe(1);
  });
});
