/**
 * Zurück-Wache (0.37.0.0): Die Zurück-Taste schliesst zuerst das oberste offene Fenster (Scanner, Kamera, Foto-Editor,
 * Tresor-Dialog) und fragt bei einem angefangenen Formular nach, statt alles zu verwerfen.
 * Jedes offene Fenster legt einen zusätzlichen Eintrag in den Browser-Verlauf. Die App fragt bei jedem «popstate» zuerst
 * hier nach (`popstate()`), und räumt die Einträge weg (`abbauen()`), bevor sie selbst die Ansicht wechselt.
 */
export interface Verlauf {
  readonly state: unknown;
  pushState(zustand: unknown, titel: string): void;
  go(schritte: number): void;
}

export function erzeugeWache(verlauf: () => Verlauf, hoechstensMs = 600) {
  let stapel: { zurueck: () => void }[] = [];
  /** Einträge, die von hier im Verlauf liegen */
  let tiefe = 0;
  /** Schritte, die noch auf ihr «popstate» warten */
  let laufend = 0;
  let kette: Promise<void> = Promise.resolve();
  let erwartet: (() => void) | null = null;

  /** Der Reihe nach: ein neuer Eintrag darf nicht vor einem noch laufenden «zurück» entstehen. */
  function einreihen(schritt: () => Promise<void> | void): Promise<void> {
    let ergebnis: Promise<void> | void;
    if (laufend === 0) {
      ergebnis = schritt();
      if (!ergebnis) return Promise.resolve();
    } else {
      ergebnis = kette.then(schritt);
    }
    laufend++;
    kette = ergebnis.then(() => {
      laufend--;
    });
    return kette;
  }

  function lege() {
    tiefe++;
    const z = verlauf().state;
    verlauf().pushState(z && typeof z === 'object' ? z : {}, '');
  }

  function geheZurueck(schritte: number): Promise<void> {
    return new Promise((fertig) => {
      const ende = () => {
        clearTimeout(uhr);
        erwartet = null;
        fertig();
      };
      const uhr = setTimeout(ende, hoechstensMs);
      erwartet = ende;
      verlauf().go(-schritte);
    });
  }

  return {
    /**
     * Ein Fenster anmelden. `zurueck` läuft, wenn die Zurück-Taste es trifft. `unten`: kommt erst nach allen anderen an die Reihe.
     * Gibt die Abmeldung zurück (für das Schliessen über einen Knopf).
     */
    anmelden(zurueck: () => void, unten = false): () => void {
      const eintrag = { zurueck };
      if (unten) stapel.unshift(eintrag);
      else stapel.push(eintrag);
      void einreihen(lege);
      return () => {
        const i = stapel.indexOf(eintrag);
        if (i < 0) return;
        stapel.splice(i, 1);
        void einreihen(() => {
          if (tiefe === 0) return;
          tiefe--;
          return geheZurueck(1);
        });
      };
    },
    /** `true`: Das «popstate» gehörte der Wache, die App wechselt die Ansicht nicht. */
    popstate(): boolean {
      if (erwartet) {
        erwartet();
        return true;
      }
      const oben = stapel.pop();
      if (!oben) return false;
      if (tiefe > 0) tiefe--;
      oben.zurueck();
      return true;
    },
    /** Liegen noch Einträge oder Schritte vor, die vor einem Ansichtswechsel weg müssen? */
    aktiv(): boolean {
      return tiefe > 0 || laufend > 0;
    },
    /** Alle Fenster abmelden und ihre Einträge aus dem Verlauf nehmen. */
    abbauen(): Promise<void> {
      stapel = [];
      return einreihen(() => {
        if (tiefe === 0) return;
        const n = tiefe;
        tiefe = 0;
        return geheZurueck(n);
      });
    },
  };
}

export const wache = erzeugeWache(() => history);
