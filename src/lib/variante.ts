/**
 * Die Testversion läuft unter einer eigenen Adresse (/test/) mit eigener Datenbank.
 * Sie zeigt neue Funktionen, bevor sie in der normalen App sichtbar werden. Gebaut wird sie mit VITE_TEST=1.
 */
export const TESTVERSION: boolean = import.meta.env?.VITE_TEST === '1';

/**
 * Funktionen in der Erprobung: zuerst nur in der Testversion sichtbar (`TESTVERSION`), nach Wänus «übernehmen» hier auf `true`.
 * Verschlüsseltes Backup und Abgleich mit dem Laptop (0.2.0.0).
 */
export const BACKUP_SICHTBAR: boolean = true; // übernommen 2026-12-24 (Wänu: «baue alles und übernimm»)

/**
 * Rubriken und Kachel-Startseite (0.3.0.0): zuerst nur in der Testversion.
 * Ohne diesen Schalter bleibt die Startseite eine einfache Liste aller Karten.
 */
export const RUBRIKEN_SICHTBAR: boolean = true; // übernommen 2026-12-24

/** Fotos von Vorder- und Rückseite einer Karte (0.10.0.0): zuerst nur in der Testversion. */
export const FOTOS_SICHTBAR: boolean = true; // übernommen 2026-12-24

/** Sperre pro Karte mit Tresor (0.16.0.0): zuerst nur in der Testversion, bis Wänu «übernehmen» sagt. */
export const TRESOR_SICHTBAR: boolean = true; // übernommen 2026-12-25 (Wänu: «übernimm»)

/** Fotos in echter Grösse (0.17.0.0): zuerst nur in der Testversion, bis Wänu «übernehmen» sagt. */
export const ECHT_SICHTBAR: boolean = true; // übernommen 2026-12-25 (Wänu: «echte Grösse übernehmen»)

/** Kartenarten Bankkarte und Führerausweis (0.19.0.0): zuerst nur in der Testversion, bis Wänu «übernehmen» sagt. */
export const ARTEN_SICHTBAR: boolean = true; // übernommen 2026-12-25 (Wänu: «übernimm»)
/** Verschieben des Kartenfotos mit Pfeilknöpfen (0.19.0.0): zuerst nur in der Testversion. */
export const VERSCHIEBEN_SICHTBAR: boolean = true; // übernommen 2026-12-25 (Wänu: «übernimm»)

/** Komfort-Entsperren des Tresors mit der Handy-Sperre (0.20.0.0): zuerst nur in der Testversion. */
export const KOMFORT_SICHTBAR: boolean = true; // übernommen 2026-12-25 (Wänu: «übernimm»)

/** Sortierung «Häufig» mit Aufrufzähler (0.22.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const HAEUFIG_SICHTBAR: boolean = false; // «Häufig» weggelassen (Wänu 2026-12-26: «häufig weglassen», «übernimm alles in die normale App»)

/** Miniatur-Ansicht der Karten mit Foto und Titel (0.23.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const MINIATUR_SICHTBAR: boolean = true; // übernommen 2026-12-25 (Wänu: «8 ja»)

/** Sortierung «Alle Rubriken» und Vorschaubild gesperrter Karten (0.24.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const ALLE_RUBRIKEN_SICHTBAR: boolean = !TESTVERSION; // in der normalen App übernommen 2026-12-25 (Wänu: «8 ja»); 0.37.0.0: in der Testversion aus dem Sortierknopf genommen (Wänu 2026-12-28 «alles bauen»)

/** Suchfeld wahlweise unten (0.25.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const SUCHE_UNTEN_SICHTBAR: boolean = true; // übernommen 2026-12-25 (Wänu: «8 ja»)

/** Handy-Sperre automatisch anbieten und beim Öffnen sofort fragen (0.27.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const KOMFORT_AUTO_SICHTBAR: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Schalter «Rückmeldung beim Antippen» (Aus, Vibration, Ton, beides) (0.28.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const RUECKMELDUNG_SICHTBAR: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Reiter «Kacheln» wie Zeit Butler mit Auswahl, Farbe inline und «Auf der Startseite: Sichtbar» (0.29.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const KACHELREITER_SICHTBAR: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Reiter «Sicherheit», kompakte Reiterleiste mit Rahmen und wählbarer Rahmenfarbe (0.30.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const SICHERHEIT_SICHTBAR: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Vorschau-Schärfe gesperrter Karten und «Handy-Sperre sofort anbieten» als Option (0.31.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const SICHERHEIT_OPTIONEN_SICHTBAR: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Neue Karte aus einer Rubrik heraus: keine Rubrik-Auswahl im Formular (0.31.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const RUBRIKWAHL_VERSTECKEN: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Kategorien im Führerausweis-Formular zugeklappt: nur die gewählten, Rest auf Tippen (0.31.0.0): nur Testversion */
export const KATEGORIEN_KOMPAKT: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Oberfläche im Max-Butler-Stil (0.32.0.0): Schriften, Kacheln mit Symbol, Einstellungen als Fenster von unten, Akzentfarbe frei wählbar: nur Testversion, bis Wänu «übernehmen» sagt */
export const MAXSTIL: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Schrift pro Texttyp mit drei Stufen und Schriftarten, Sortier-Symbole ohne Text (0.34.0.0): nur Testversion, bis Wänu «übernehmen» sagt */
export const SCHRIFTTYPEN_SICHTBAR: boolean = true; // übernommen 2026-12-26 (Wänu: «übernimm alles in die normale App»)

/** Ansicht «Miniaturen» (Name ausserhalb der Karte): weggelassen (Wänu 2026-12-26: «Diese Ansicht brauch ich nicht»). Der Knopf wechselt nur noch zwischen Liste und Karten (Name in der Kachel). */
export const MINIATUR_NAME_AUSSEN_SICHTBAR: boolean = true; // wieder eingeschaltet 0.36.2.0 (Wänu 2026-12-26)

/** Papierkorb (0.37.0.0): gelöschte Karten unter Einstellungen → Sicherung zurückholen. Zuerst nur in der Testversion. */
export const PAPIERKORB_SICHTBAR: boolean = TESTVERSION;
