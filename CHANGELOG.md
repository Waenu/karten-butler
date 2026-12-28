# Änderungsverlauf

Neueste Version oben.

## 0.37.0.0 (2026-12-28): Zurück-Taste, ID und Pass mit Nummer, Kartentyp folgt der Rubrik, Papierkorb (Testversion)

Art: neue Funktion und Fehlerbehebung (Wänu 2026-12-28: «willst du mal den Ablauf auf logische Mängel prüfen?», dann «alles bauen»)

In der normalen App:

- **Zurück-Taste** schliesst zuerst nur das oberste Fenster (Strichcode-Scanner, Kamera, Foto-Editor, Tresor-Dialog). Bei einem geänderten Formular fragt die App «Eingaben verwerfen?», auch beim Knopf «Abbrechen». Neue Datei `src/lib/wache.ts`.
- **ID und Pass, Ausweise:** wieder gewöhnliche Karte mit Nummer und Scanner. Der Führerausweis lässt sich dort wählen. Die Führerausweis-Felder kommen von selbst nur, wenn die Rubrik «Führerausweis» oder «Fahrausweis» heisst. Vorhandene Karten bleiben, wie sie sind.
- **Kartentyp folgt der Rubrik** auch beim Umschalten der Rubrik im Formular (Knopf «+» der Startseite, «Alle Karten»), bis man den Typ selbst wählt. Vorher blieb eine Karte für «Kreditkarten» eine gewöhnliche Karte mit unverschlüsselter Nummer.
- **Karten nur mit Fotos** melden nicht mehr «keine Nummer und keinen Strichcode».

Nur in der Testversion (Übernehmen wartet auf Wänus Ja):

- **Papierkorb** unter Einstellungen → Sicherung: gelöschte Karten zurückholen.
- **«Alle Rubriken»** ist aus dem Sortierknopf genommen. Die Suche auf der Startseite findet alle Karten.

Geprüft: Typprüfung, Unit-Tests (neu: Zurück-Wache, Zurückholen), Browser-Suiten (neu: neu37).

Nicht geprüft: auf dem Handy, vor allem die Zurück-Taste/Wischgeste in Samsung Internet.

## 0.36.3.0 (2026-12-27): AAA wirkt wieder bei langen Namen und bei 3 Spalten

Art: Fehlerbehebung (Wänu: «AAA bewirkt nichts»)

- **Lange Namen** (seit 0.36.1.0): Die Verkleinerung gegen das Trennen mitten im Wort glich jede AAA-Stufe wieder aus. Jetzt wird bei der grössten Stufe gemessen und derselbe Faktor auf alle drei Stufen angewendet. Die Stufen bleiben so verschieden gross.
- **3 Spalten:** Der Name in der Kachel hatte eine feste Grösse, AAA änderte nichts. Jetzt rechnet er die gewählte Grösse ein.

Geprüft: Typprüfung, Unit-Tests, Browser-Suiten (neu: aaa, misst die Schriftgrösse je Stufe bei 2 und 3 Spalten).

Nicht geprüft: auf dem Handy.

## 0.36.2.0 (2026-12-26): Ansicht mit dem Namen ausserhalb wieder eingeschaltet

Art: funktionelle Änderung (Wänu: «Ansicht mit Namen ausserhalb wieder einschalten, ich kann ja Trennung erzwingen …»)

- Der Ansicht-Knopf läuft wieder durch drei Ansichten: Liste → Kacheln (Name in der Kachel) → Karten mit Name darüber → Liste. Sein Symbol zeigt immer die nächste Ansicht (Liste: vier Kacheln, Kacheln: zwei Karten, Karten: Liste).
- Die Verkleinerung langer Wörter aus 0.36.1.0 bleibt. Wer eine Trennung will, setzt im Namen ein Leerzeichen («Raiffeisen bank»).

Geprüft: Typprüfung, Unit-Tests, Browser-Suiten inklusive der wieder aktiven Miniaturen-Suiten.

Nicht geprüft: auf dem Handy.

## 0.36.1.0 (2026-12-26): Namen nicht mehr mitten im Wort trennen, Ansicht-Knopf zeigt das Ziel, Ansicht «Miniaturen» weggelassen

Art: funktionelle Änderung (Wänu: «der Name wird falsch getrennt», «der button unten rechts soll das anzeigen was oben gerade nicht ist. Liste bei Miniatur Ansicht und umgekehrt», «Diese Ansicht brauch ich nicht»)

- **Namen in den Kacheln** («Karten»-Ansicht, Name in der Kachel): Ein langes Wort wie «Raiffeisenbank» wird nicht mehr als «RAIFFEISENBA / NK» getrennt. Die Schrift dieser einen Kachel wird kleiner (bis 60 %), bis das Wort passt. Nur wenn auch das nicht reicht, wird noch getrennt. Neue Datei `src/lib/passeWort.ts`.
- **Ansicht-Knopf:** zeigt das Symbol der Ansicht, zu der er wechselt: in der Liste vier Kacheln, in der Kachel-Ansicht die Liste. Er wechselt nur noch zwischen Liste und Karten (Name in der Kachel).
- **Ansicht «Miniaturen»** (Name ausserhalb der Karte) ist weggelassen, nicht gelöscht: Schalter `MINIATUR_NAME_AUSSEN_SICHTBAR` in `variante.ts` (aus). Eine gespeicherte Wahl «Miniaturen» springt auf «Karten». Neue Geräte starten mit «Karten».

Geprüft: Typprüfung, Unit-Tests, Browser-Suiten (siehe unten).

Nicht geprüft: auf dem Handy, sehr lange Wörter in der 3-Spalten-Ansicht bei der grössten Schrift.

## 0.36.0.0 (2026-12-26): Alles aus der Testversion in die normale App übernommen

Art: neue Funktion (Wänu 2026-12-26: «übernimm alles in die normale App»)

- Übernommen sind alle bisherigen Testfunktionen: Handy-Sperre automatisch (0.27), Tasten-Rückmeldung (0.28), Reiter «Kacheln» (0.29), Reiter «Sicherheit» mit Akzentfarbe (0.30), Vorschau-Stufen und Rubrikwahl-Verhalten (0.31), Max-Butler-Stil (0.32), Kartenart nach Rubrik (0.33), Querformat und Kachelnamen ohne Umbruch (0.33.1/2), Schrift pro Texttyp mit drei Stufen, Sortier-Symbole, Knöpfe-Seite (0.34), verschiebbare Rubrik-Leiste, Suchfeld «Aus», Reiter-Reihenfolge, Kachel-Symbol von Hand (0.35).
- «Häufig» ist weggelassen (Wänu: «häufig weglassen»), auch in der normalen App. Eine gespeicherte Sortierung «Häufig» springt auf Alphabet zurück.
- Die normale App behält ihre Daten und ihre eigenen Geräteeinstellungen (Schlüssel ohne «-test»). Neue Einstellungen (Schrift, Akzentfarbe, Reiter-Reihenfolge) beginnen mit den Vorgaben.
- Die Testversion hat weiter ihre eigenen Daten.

Geprüft: Typprüfung, Unit-Tests, alle Browser-Suiten gegen die Testversion und die normale App.

Nicht geprüft: auf dem Handy, Update der installierten PWA (Seite einmal neu laden oder die App schliessen und neu öffnen), Sicherung mit eigenem Symbol über zwei Installationen.

## 0.35.0.0 (2026-12-26): Knopfleiste in Rubriken verschiebbar, Suchfeld «Aus», Reiter-Reihenfolge, Kachel-Symbol von Hand

Art: neue Funktion (Wänu: «langes drücken eines knopfs soll diesen umplatzieren können … zweite zeile», «suchfeld ein aus oder lupe», «M machen», «N … bitte alles übernehmen»)

- **Knopfleiste in den Rubriken** wie auf der Startseite: Knopf etwa 1 Sekunde halten, dann auf einen anderen Platz oder in eine Lücke ziehen. Bis zu 8 Knöpfe, ab dem 5. erscheint die zweite Reihe von selbst. Das Layout liegt nur auf diesem Gerät. «Neue Karte» rutscht über die zweite Reihe.
- **Suchfeld «Aus»:** Der Suchknopf in Einstellungen → Startseite hat eine fünfte Möglichkeit «Aus» (kein Feld, keine Lupe).
- **Reihenfolge der Einstellungen:** In Einstellungen → Allgemein ordnen ▲ und ▼ die Reiter. Nur auf diesem Gerät.
- **Kachel-Symbol von Hand:** Im Reiter Kacheln unter «Symbol»: Auto (passend zum Namen) oder eines von zwölf. Sicherung Format 9, nur wenn eine Kachel ein eigenes Symbol hat. Ältere Stände bleiben lesbar. Ein ungültiges Symbol in einer Datei wird verworfen.

Geprüft: Typprüfung, 215 Unit-Tests (neu: Format 9, Reiterordnung), Browser (neue Suiten rubrikleiste und neu35, alle anderen Suiten).

Nicht geprüft: auf dem Handy (Halten und Ziehen mit dem Finger, nur mit der Maus im emulierten Handy), Sicherung mit eigenem Symbol über zwei Installationen, Schriftarten auf allen Ansichten.

## 0.34.0.0 (2026-12-26): Schrift pro Texttyp mit drei Stufen, Sortier-Symbole, Knöpfe-Seite

Art: neue Funktion (Wänu: «ich will migros cumulus anklicken können … für das erste A das zweite etc.», Sortier-Symbole, Reiter, Knöpfe-Seite)

- **Drei Schriftstufen (AAA):** Der Schriftknopf zeigt drei A und springt durch die Stufen 1, 2, 3. Jede Stufe hat eigene Grössen für **Kartenname**, **Kartennummer** und **Beispieltext/Nebentext** (Vorgabe 85 / 100 / 115 %, je 50 bis 200 % in 1-%-Schritten mit − / + und Regler). In Einstellungen → Allgemein tippt man einen Text an (Rahmen), dann erscheint die Steuerung. Die Schriftart (Standard, Fraunces, Roboto Slab, Space Mono, Atkinson Hyperlegible, Caveat, Bebas Neue) gilt pro Texttyp für alle Stufen. Kacheln, Knöpfe und Menüs bleiben fest. Nur auf diesem Gerät gespeichert, nicht in der Sicherung.
- **Sortier-Symbole ohne Text:** A–Z (Buchstaben mit Pfeil), Zuletzt = Stern, Frei = Vogel, Alle Rubriken = Karten hintereinander. «Häufig» ist in der Testversion weggelassen (normale App unverändert).
- **Reiter:** «Startseite» steht direkt nach «Allgemein».
- **Seite «Startseite»:** Jeder Knopf mit Symbol, Name und Ein/Aus-Schalter.
- **Layout:** «Neue Kachel hinzufügen» nur mit Rahmen. Das Namensfeld hat dieselbe Schrift wie alle Knöpfe.

Geprüft: Typprüfung, 210 Unit-Tests, Browser (neue Suite schrifttyp, alle anderen Suiten, angepasst: Sortier-Symbole, Reiterfolge, ohne Häufig).

Nicht geprüft: auf dem Handy. Schriftarten nur in der Vorschau angesehen, nicht auf allen Kartenansichten. Noch offen aus Wänus Liste: Knopfleiste in Rubriken verschiebbar mit zweiter Zeile, Suchfeld «Aus», Reihenfolge der Reiter (▲▼), Kachel-Symbol von Hand.

## 0.33.2.0 (2026-12-26): Kachelnamen ohne Umbruch

Art: Layout (Wänu: «wenn 3er Spalte stimmt es mit den Grössen der Kacheln nicht mehr. die Schrift müsste automatisch klein genug sein damit es keinen Umbruch gibt»)

- Die Namen der Kacheln stehen immer in einer Zeile. Die App misst den längsten Namen und macht die Schrift aller Kacheln gemeinsam gerade so klein, dass er passt (nicht kleiner als 55 %). So bleiben alle Kacheln gleich hoch und gleich beschriftet. Gilt für 2 und 3 Spalten und im Querformat, und neu bei Schriftgrösse, Drehen und Umbenennen.
- Gilt nur im Max-Butler-Stil der Testversion für das Layout, die Schrift passt sich auch im alten Stil an.

Geprüft: Typprüfung, Unit-Tests, Browser (3 Spalten, Kacheln gleich hoch, kein Umbruch), alle Suiten.

Nicht geprüft: auf dem Handy, sehr lange Namen (über 25 Zeichen werden mit «…» gekürzt), 3 Spalten mit Schriftgrösse 150 %.

## 0.33.1.0 (2026-12-26): Querformat, «Haus» heisst «Home»

Art: Layout und Text (Wänu: «Querformat geht nicht. Haus soll Home heissen»)

- **Querformat** (Testversion, Max-Butler-Stil): Die Startseite zeigt in niedrigem Querformat drei kleinere Kacheln je Reihe statt zwei grosser, die unter der Knopfleiste verschwanden. Die Einstellungen nehmen fast die ganze Höhe, «Alle Bereiche» und die Versionszeile entfallen dort, damit der Inhalt Platz hat.
- **«Haus» heisst «Home»:** Name des Knopfs in den Einstellungen (Reiter Startseite) und im Hilfetext. Das Symbol bleibt das Haus. Die unsichtbare Beschriftung des Symbols in der Rubrik bleibt «Zur Startseite».

Geprüft: Typprüfung, Unit-Tests, Browser Querformat (Bildschirmfotos angesehen), alle Suiten.

Nicht geprüft: auf dem Handy. Rubrik- und Kartenansicht im Querformat habe ich nur angesehen, nicht verändert.

## 0.33.0.0 (2026-12-25): Kartenart folgt der Rubrik

Art: neue Funktion (nur Testversion, Schalter `RUBRIKWAHL_VERSTECKEN` in `variante.ts`; Wänu: «Art an Rubrik binden, ja»)

- Neue Karte aus einer Rubrik: **keine Rubrik-Auswahl und keine Art-Knöpfe**. Die Art ergibt sich aus dem Namen der Rubrik: Kredit, Bank, Debit, Zahl, Visa, Master, Twint, Postfinance ergibt Bankkarte. Führerausweis, Ausweis, ID, Pass ergibt Führerausweis (die einzige Ausweisart bisher). Alles andere ist eine gewöhnliche Karte.
- Reiter «Kacheln» wie in Max Butler (Bild von Wänu): Kacheln als Reihe kleiner Quadrate mit Symbol, die gewählte mit hellem Rand, Knopf «Neue Kachel hinzufügen», Zwischentitel in Grossbuchstaben.
- Von der Startseite (Knopf «Neue Karte») bleiben Rubrik- und Art-Auswahl, dort steht keine Rubrik fest.
- Bestehende Karten ändern sich nicht. Beim Bearbeiten bleibt die Art wählbar.
- Folge: In einer Rubrik wie «Einkaufen» lässt sich keine Bankkarte anlegen. Dafür den Weg über die Startseite oder eine passend benannte Rubrik nehmen.

Geprüft: Typprüfung, Unit-Tests (neu: Zuordnung Rubrikname zu Art), Browser (siehe Antwort an Wänu).

Nicht geprüft: auf dem Handy. Die Namenszuordnung ist eine Vermutung, solange es keine eigene Einstellung «Art pro Rubrik» gibt.

## 0.32.0.0 (2026-12-25): Oberfläche im Max-Butler-Stil

Art: neue Funktion und Layout (nur Testversion, Schalter `MAXSTIL` in `variante.ts`; Wänu: «Max-Butler-Stil bauen, Reiter gold gefüllt muss jede Farbe sein können», Vorlage `Waenu/max-butler`, `docs/einstellungen-vorlage`)

- **Schriften** Manrope (Text) und Fraunces (Titel), als Datei mitgeliefert, also offline.
- **Farben** hell und dunkel wie in Max Butler. **Akzentfarbe frei wählbar** (Einstellungen → Allgemein, ersetzt die Rahmenfarbe aus 0.30.0.0): sie färbt gewählten Reiter, Knöpfe, Symbole und die Schalter «Ein».
- **Startseite:** Kacheln mit Radius 22, Symbol oben links, Name und Anzahl unten links, Kantenlänge 90 Prozent. Die Symbole passen zur Rubrik nach ihrem Namen (Einkaufen: Warenkorb, Kreditkarten: Kreditkarte, ID und Pass: Ausweis, Krankenkasse: Kreuz, Tanken: Zapfsäule, Reisen: Koffer, Mitglied/Abo: Ticket, sonst Kartenstapel; Diverses: Raster).
- **Einstellungen:** Fenster von unten (höchstens 440 breit, 90 Prozent hoch, oben Radius 22, Hintergrund abgedunkelt), Titel «Einstellungen» in Fraunces, Häkchen statt Haus zum Schliessen, Reiterband mit gefülltem gewähltem Reiter, Knöpfe mit 2 px Rand.
- Funktionen, Reiter und Daten bleiben wie sie waren. Die normale App bleibt unverändert.

Geprüft: Typprüfung, Unit-Tests, Browser (Bildschirmfotos dunkel angesehen), alle bisherigen Suiten (angepasst: Titel «Einstellungen», Reiterfarbe).

Nicht geprüft: auf dem Handy, helles Thema, 3 Spalten mit Symbol, Akzentfarben mit sehr heller oder sehr dunkler Farbe auf dem Handy, Kachel-Symbol von Hand wählen (gibt es noch nicht, die Symbole kommen aus dem Namen).

## 0.31.0.0 (2026-12-25): Vorschau erkennbar, Handy-Sperre zuerst, Rubrik fest, Kategorien zugeklappt

Art: neue Funktion und Layout (nur Testversion, Schalter `SICHERHEIT_OPTIONEN_SICHTBAR`, `RUBRIKWAHL_VERSTECKEN`, `KATEGORIEN_KOMPAKT` in `variante.ts`)

- **Vorschau gesperrter Karten** (Sicherheit): drei Stufen «Sehr undeutlich» (24 x 15), «Undeutlich» (48 x 30, Vorgabe) und «Erkennbar» (72 x 45). Die Karte bleibt an Farbe und Logo erkennbar, Schrift und Zahlen sind nicht lesbar. Weichzeichnung in der Anzeige schwächer. Knopf «Vorschaubilder neu erzeugen» für schon gesperrte Karten (braucht offenen Tresor). Die Vorschau bleibt unter 4000 Zeichen (Grenze der Sicherung), sonst sinkt die Qualität oder die Stufe.
- **Handy-Sperre zuerst anbieten** (Sicherheit): Ein/Aus. Aus: Der Dialog wartet mit Passwortfeld, die Handy-Sperre startet erst auf «Mit Handy-Sperre entsperren».
- **Neue Karte aus einer Rubrik**: keine Rubrik-Auswahl mehr, die Rubrik steht fest (von der Startseite aus bleibt die Auswahl).
- **Führerausweis-Kategorien** zugeklappt: nur die gewählten, «Wählen …/Ändern …» zeigt alle.
- Reiterleiste in den Einstellungen noch kleiner: Höhe 32, Schrift 0.8 rem (Testversion).
- Noch nicht umgesetzt: einzelne Felder unlesbar machen (kommt mit den Kartenvorlagen und «Schloss pro Feld»).

Geprüft: Typprüfung, Unit-Tests, Browser (siehe Antwort an Wänu).

Nicht geprüft: auf dem Handy, echte Handy-Sperre (nur virtueller Authenticator).

## 0.30.0.0 (2026-12-25): Reiter «Sicherheit», kompakte Reiterleiste, Rahmenfarbe

Art: neue Funktion und Layout (nur Testversion, Schalter `SICHERHEIT_SICHTBAR` in `variante.ts`; Wänu: «für Fingerprint den Reiter Sicherheit benutzen und nicht Info», «die Menüliste kleiner, gewählt hat Rahmen, Rahmenfarbe wählbar»)

- Neuer Reiter **Sicherheit** (nach «Sicherung»): Tresor-Status, Jetzt sperren, Passwort ändern, Fingerabdruck-Test und **Mit Handy-Sperre entsperren**. Unter «Info» steht der Tresor in der Testversion nicht mehr, dort bleiben Kurzanleitung und Version.
- Reiterleiste kompakter: Höhe 36 statt 44, kleinere Schrift. Der gewählte Reiter hat einen **Rahmen** statt einer Füllung.
- **Rahmenfarbe** (Allgemein): Gold (Standard), die acht Kachelfarben oder frei gemischt. Gilt sofort, nur auf diesem Handy gespeichert. Sie färbt zurzeit nur den Rahmen des gewählten Reiters.
- Beschreibung der Tasten-Rückmeldung ergänzt: «Der Ton folgt der Medienlautstärke».
- Die normale App behält bis zu deinem «übernehmen» den Tresor unter Info und die alte Leiste.

Geprüft: Typprüfung, Unit-Tests (neu: Rahmenfarbe), Browser: Reiterliste inklusive «Sicherheit», Höhe 36, Rahmen in Gold und ohne Füllung, Rot gilt sofort und bleibt nach dem Neuladen, Standard stellt Gold her, Tresorbereich unter Sicherheit und nicht mehr unter Info, normale App unverändert; Bildschirmfotos angesehen; alle bisherigen Suiten (die Suiten für Handy-Sperre und Tresor wurden auf den neuen Reiter umgestellt; Rubriken-, Farben-, Leisten- und Abgleich-Suiten laufen jetzt gegen die normale App, weil dort der alte Weg über das Rubrikformular bleibt).

Nicht geprüft: auf deinem Handy, dunkles Thema mit gewählter Rahmenfarbe, sehr helle Rahmenfarben auf hellem Grund.

## 0.29.0.0 (2026-12-25): Reiter «Kacheln» wie Zeit Butler

Art: neue Funktion (nur Testversion, Schalter `KACHELREITER_SICHTBAR` in `variante.ts`; Wänu: «einen Reiter Kacheln mit Farbmischer», Bau bestätigt am 2026-12-25)

- Einstellungen → Reiter «Kacheln»: oben alle Kacheln als Raster (3 pro Zeile), die gewählte ist umrandet. Darunter **Name**, **Auf der Startseite: Sichtbar / Versteckt**, **Farbe** (acht Farben, Farbmischer mit Helligkeit, «Meine Farben», Farbe merken) und **Rubrik löschen**.
- Änderungen gelten sofort (Name beim Verlassen des Felds, Farbe beim Loslassen), ein Speichern-Knopf entfällt.
- **＋ Neue Rubrik** legt sofort eine Kachel «Neue Rubrik» an und wählt sie zum Umbenennen aus.
- Versteckte Kacheln fehlen auf der Startseite. Ihre Karten bleiben unter «Alle Karten» und «Alle Rubriken» erreichbar, die Kachel erscheint im Raster blass.
- Löschen geht nur bei leeren Rubriken, mit Rückfrage (wie bisher).
- Sicherung: Format 8, geschrieben nur wenn eine Rubrik versteckt ist (sonst weiter 7 oder 6). Ältere Dateien bleiben lesbar. Der Abgleich nimmt «versteckt» wie jede andere Änderung der Rubrik (neuere gewinnt).
- Die normale App behält den alten Reiter, bis du «übernehmen» sagst.

Geprüft: Typprüfung, 199 Unit-Tests (neu: Verstecken bleibt beim Umbenennen, Format 8), Browser mit erfundenen Daten: Raster, Auswahl, Umbenennen, Farbe, Verstecken und wieder zeigen (Startseite 2 beziehungsweise 3 Kacheln), Löschen gesperrt bei Karten, Neue Rubrik, Löschen mit Rückfrage, normale App unverändert; Bildschirmfoto angesehen; alle bisherigen Suiten.

Nicht geprüft: auf deinem Handy, Farbmischer per Finger im neuen Reiter, Sicherung mit versteckter Rubrik gegen eine zweite App-Installation.

## 0.28.0.0 (2026-12-25): Tasten-Rückmeldung

Art: neue Funktion (nur Testversion, Schalter `RUECKMELDUNG_SICHTBAR` in `variante.ts`; Wänu: «einen Schalter für Feedback bei Klick: Vibration, Geräusch, aus, beides»)

- Einstellungen → Allgemein → Zeile **Tasten-Rückmeldung**: ein Knopf, jedes Tippen wechselt: **Aus**, **Vibration**, **Ton**, **Vibration + Ton** (wie in Zeit Butler).
- Gilt für jedes Antippen eines Knopfs, Reiters, Schalters oder Links. Der Ton ist ein kurzer, leiser Klick (1200 Hz, 45 ms), die Vibration dauert 12 ms.
- Auch die bisherigen Vibrationen beim Halten zum Verschieben und beim Fund eines Strichcodes folgen jetzt dieser Einstellung (bei «Aus» und «Ton» vibriert nichts mehr).
- Vorgabe ist «Vibration» (Annahme von mir, wie bisher beim Verschieben). Nur auf diesem Handy gespeichert, nicht in der Sicherung.

Geprüft: Typprüfung, 197 Unit-Tests, Browser mit nachgebauter Vibration und nachgebautem Ton (gezählt): jede der vier Möglichkeiten gibt genau die erwartete Rückmeldung, Auswahl bleibt nach dem Neuladen, normale App ohne die Zeile.

Nicht geprüft: echte Vibration und echter Ton auf deinem Handy (Lautstärke des Klicks, ob Samsung Internet den Ton schon beim ersten Tippen freigibt, Vibration bei aktivem Spar- oder Nicht-stören-Modus).

## 0.27.0.0 (2026-12-25): Handy-Sperre automatisch

Art: neue Funktion (nur Testversion, Schalter `KOMFORT_AUTO_SICHTBAR` in `variante.ts`; Wänu: «einmalig ein PW eingeben, danach Fingerprint oder Gesicht, beim Anlegen wie beim Öffnen», Ja am 2026-12-25)

- Nach dem ersten Passwort (Tresor einrichten) und nach jedem Öffnen mit Passwort fragt die App einmal: «Mit der Handy-Sperre öffnen?» mit **Einschalten**, **Später**, **Nicht mehr fragen**. Danach ist das Passwort nur noch für Wiederherstellen, ein neues Handy, gelöschte Browserdaten und «Passwort ändern» nötig.
- Ist die Handy-Sperre an, fragt die App sofort beim Öffnen einer gesperrten Karte (und beim Anlegen einer gesperrten Karte, wenn der Tresor zu ist), ohne zusätzlichen Knopf. Klappt es nicht oder wird abgebrochen, steht das Passwortfeld darunter bereit.
- Wer die Handy-Sperre in Einstellungen → Info ausschaltet, wird nicht gleich wieder gefragt. Einschalten dort stellt die Frage wieder scharf.
- Technisch unverändert: Die Handy-Sperre ist eine Türsperre, das Passwort bleibt der echte Schlüssel (PRF fehlt auf deinem Handy).
- Fehler beim Bau gefunden und behoben: Das Öffnen des Tresors löste in `App.svelte` eine Bereinigung aus, die die neue Frage sofort wieder schloss.

Geprüft: Typprüfung, 193 Unit-Tests, Browser (virtueller Fingerabdruck-Leser): Frage nach dem ersten Passwort, Einschalten, sofortiges Entsperren ohne Knopf, nicht bestätigt mit Passwort als Ausweg, Später, Nicht mehr fragen, normale App ohne die Frage, keine Nummer im Seitentext vor dem Entsperren; alle bisherigen Suiten.

Nicht geprüft: auf deinem Handy mit Samsung Internet (ob die Handy-Sperre ohne Tippen von selbst aufgeht oder erst nach einem Tipp erlaubt wird; dann bleibt der bekannte Knopf).

## 0.26.0.0 (2026-12-25): Übernommen in die normale App

Art: Übernahme (Wänu 2026-12-25: «7 ja, 8 ja»)

- Aus der Testversion in die normale App übernommen: Sortierung «Häufig», Miniatur-Ansicht (jetzt die Vorgabe beim Öffnen einer Rubrik), Sortierung «Alle Rubriken», verwischtes Vorschaubild gesperrter Karten, Suchfeld wahlweise oben oder unten (Zeile «Suche» im Reiter «Startseite»).
- Die normale App liest und schreibt damit auch Sicherungen im Format 7 (nur wenn eine gesperrte Karte ein Vorschaubild hat, sonst weiter Format 6).
- Aufgeräumt: die ungenutzte Funktion `ohneFotos()` (gehörte zum gelöschten Hub) samt zwei Tests entfernt.

Geprüft: siehe unten (Typprüfung, Unit-Tests, Browser-Suiten gegen die normale App).

Nicht geprüft: auf deinem Handy; die normale App behält ihre eigene Datenbank, bestehende Karten bleiben unverändert.

## 0.25.0.0 (2026-12-25): Suchfeld wahlweise unten

Art: neue Funktion (nur Testversion, Schalter `SUCHE_UNTEN_SICHTBAR` in `variante.ts`; Wänu: «Karte suchen muss wahlweise auch unten verfügbar sein, als Lupe oder wie im Bild, gemäss Einstellung»)

- Einstellungen → Reiter «Startseite» → Zeile **Suche**: ein Knopf, jedes Tippen wechselt zur nächsten Möglichkeit (so wie in Zeit Butler): **Feld oben**, **Feld unten**, **Lupe, Feld oben**, **Lupe, Feld unten**.
- «Feld unten» legt das Suchfeld fest über die Knopfzeile, näher am Daumen. Das gilt auf der Startseite und in der Rubrik. «Neue Karte» rutscht darüber, damit nichts überdeckt wird.
- «Lupe» schaltet den Lupen-Knopf in der Knopfzeile ein (der Schalter «Suche» im selben Reiter bleibt gleichwertig). Das Feld erscheint dann erst nach Tippen, oben oder unten je nach Wahl.
- Vorgabe bleibt «Feld oben», wie bisher.

Geprüft: Typprüfung, 195 Unit-Tests, Browser mit erfundenen Karten: alle vier Möglichkeiten, Feld unten liegt über der Knopfzeile (Startseite und Rubrik), Suchen im unteren Feld filtert, «Neue Karte» überdeckt das Feld nicht, normale App ohne die Zeile, Bildschirmfotos angesehen.

Nicht geprüft: auf deinem Handy (Tastatur öffnet sich bei einem festen unteren Feld, ob das Feld dann sichtbar bleibt), bei Knopfzeile oben, Schrift auf 150 Prozent.

## 0.24.0.0 (2026-12-25): Verwischtes Vorschaubild gesperrter Karten, Sortierung «Alle Rubriken»

Art: neue Funktion (nur Testversion, Schalter `ALLE_RUBRIKEN_SICHTBAR` in `variante.ts`; Wänu: «Vorschaubild ja, Lupe und alle Rubriken bauen»)

- **Vorschaubild für gesperrte Karten:** Beim Sperren rechnet die App das Foto der Vorderseite auf **24 × 15 Punkte** herunter und legt dieses winzige Bild **unverschlüsselt** bei der Karte ab. Die Miniatur zeigt es stark verwischt: Man erkennt Farbe und grobe Flächen der Karte, aber keine Schrift und keine Zahl. Das echte Foto bleibt verschlüsselt. Die Karte braucht dafür ein Foto der Vorderseite, sonst bleibt die Fläche in der Kartenfarbe. Bereits gesperrte Karten bekommen das Vorschaubild erst, wenn du sie entsperrt änderst und wieder speicherst (beim Passwort-Ändern bleibt die vorhandene Vorschau erhalten).
- **Sortierung «Alle Rubriken»:** Der Sortierknopf läuft jetzt im Kreis Alphabet, Zuletzt, Frei, Häufig, Alle Rubriken. Bei «Alle Rubriken» zeigt die geöffnete Rubrik die Karten **aller** Rubriken zusammen, nach Alphabet. Der Titel heisst dann «Einkaufen · alle Rubriken».
- **Lupe:** gibt es schon. Einstellungen → Knöpfe → «Suche» einschalten (Haus-Symbol leuchtet), dann steht in der Rubrik unten ein Lupenknopf, und das Suchfeld erscheint erst nach Tippen. Ohne diesen Schalter bleibt das Feld immer sichtbar. In einer Rubrik liegen höchstens vier Knöpfe unten, ein fünfter verdrängt den letzten.
- **Sicherung:** Format 7 wird nur geschrieben, wenn mindestens eine Karte ein Vorschaubild trägt, sonst bleibt es Format 6. So bleiben Dateien ohne Vorschau für ältere Stände der App lesbar. Format 7 wird gelesen.

Geprüft: Typprüfung, 195 Unit-Tests (Vorschaubild erhalten oder verworfen, fremde oder zu grosse Vorschau abgelehnt, Format 6 oder 7, Format 7 wird gelesen), Browser mit erfundener Karte: Sperren mit Foto erzeugt eine Vorschau von 24 × 15 Punkten (1095 Zeichen), die Miniatur zeigt sie verwischt, im Seitentext steht keine Nummer, «Alle Rubriken» zeigt Karten aus beiden Rubriken, Bildschirmfoto angesehen.

Nicht geprüft: auf deinem Handy, mit echten Kartenfotos (wie viel von der Karte man in der Verwischung noch erkennt), Abgleich einer Datei mit Format 7 in der normalen App (die liest sie noch nicht).

## 0.23.1.0 (2026-12-25): Miniaturen als Vorgabe

Art: funktionelle Änderung (nur Testversion; Wänu: «nach Kachel direkt die Vorderansicht der Auswahl»)

- Tippst du eine Kachel (Rubrik) an, siehst du **sofort die Miniaturen** (Vorderseite mit Titel, zwei pro Zeile). Vorher war die Liste die Vorgabe.
- Hast du die Ansicht auf deinem Gerät schon einmal selbst umgestellt (Liste oder Karten), bleibt deine Wahl. Der Ansichtsknopf wechselt weiter im Kreis.
- In der normalen App ändert sich nichts, dort gibt es die Miniaturen noch nicht.

Geprüft: Typprüfung, Unit-Tests, Browser mit erfundenen Karten.

Nicht geprüft: auf deinem Handy.

## 0.23.0.1 (2026-12-25): Querformat erlaubt

Art: Fehlerkorrektur (Wänu: «Landscape geht nicht, obwohl im Handy auf on»)

- Die App-Beschreibung (Manifest) verlangte fest «Hochformat». Darum drehte sich die installierte App nicht, auch wenn die automatische Drehung am Handy an war. Jetzt steht dort «beliebig» (`orientation: 'any'`).
- **Wichtig:** Android übernimmt das Manifest einer schon installierten App nur verzögert. Falls sich die App nicht dreht, die App-Verknüpfung vom Startbildschirm entfernen und neu hinzufügen («Zum Startbildschirm hinzufügen»). Die Daten bleiben dabei erhalten, sie liegen im Browser und nicht in der Verknüpfung. Sicherheitshalber vorher sichern.

Geprüft: Typprüfung, Manifest im Bau enthält `"orientation":"any"` (normal und Testversion), Bildschirmfotos im Querformat (915 × 412): Startseite, Rubrik und Karte erscheinen als schmale, zentrierte Spalte und lassen sich scrollen. Ein eigenes Querformat-Layout gibt es noch nicht (kommt mit der Einzelansicht).

Nicht geprüft: Drehen auf deinem Handy, wie lange Samsung Internet das alte Manifest behält.

## 0.23.0.0 (2026-12-25): Miniatur-Ansicht der Karten

Art: neue Funktion (nur Testversion, Schalter `MINIATUR_SICHTBAR` in `variante.ts`; zweites Paket der Rubrik-Ansicht)

- Neue Ansicht **Miniaturen**: Der Ansichtsknopf in der Rubrik läuft jetzt im Kreis Liste, Karten, Miniaturen. Zwei Karten liegen nebeneinander, jede halb so breit wie der Bildschirm.
- **Titel über jeder Karte:** der Kartenname, bis zu drei Zeilen mit Umbruch, nie breiter als die Karte. Darunter das Foto der Vorderseite im Kartenformat.
- **Ohne Foto:** eine Fläche in der Kartenfarbe.
- **Gesperrte Karten:** eine unscharfe Fläche in der Kartenfarbe mit Schloss. Das ist kein verwischtes Foto, denn die Fotos gesperrter Karten sind verschlüsselt und werden hier gar nicht entschlüsselt. Antippen öffnet die Karte und fragt nach dem Entsperren (Handy-Sperre oder Passwort).
- Noch nicht in dieser Version: Lupe als Option, Sortierung «alle Rubriken», Einzelansicht mit Wischen, Seiten mit Titel.

Geprüft: Typprüfung, 191 Unit-Tests, Browser mit erfundenen Karten (Foto, ohne Foto, gesperrt, langer Name): zwei pro Zeile, Titel nie breiter als die Karte, Kartenformat, kein verschlüsselter Block im Seitentext, Antippen öffnet die Karte. Bildschirmfoto angesehen.

Nicht geprüft: auf deinem Handy, mit echten Kartenfotos, mit vielen Karten (Ladezeit der Bilder).

## 0.22.0.0 (2026-12-25): Sortierung «Häufig»

Art: neue Funktion (erstes Paket der Miniatur-Ansicht, siehe CLAUDE.md; nur Testversion, Schalter `HAEUFIG_SICHTBAR` in `variante.ts`). Der Zähler läuft in beiden Versionen mit, sichtbar ist «Häufig» nur in der Testversion.

- Neue Sortierung **Häufig**: Karten, die du am öftesten öffnest, stehen oben (bei Gleichstand die zuletzt benutzten, dann nach Name). Der Sortierknopf läuft jetzt im Kreis Alphabet, Zuletzt, Frei, Häufig.
- Die App zählt ab jetzt, wie oft eine Karte geöffnet wird (Feld `aufrufe`). Die Zählung beginnt bei null, alte Öffnungen sind nicht bekannt. Das Zählen ändert den Änderungszeitpunkt nicht, löst also keinen Backup-Hinweis aus. Der Zähler steht in der Sicherungsdatei (ältere Dateien ohne Zähler lassen sich weiter lesen).
- Rubriken umbenennen und umfärben (mit Mischer) ging schon: Einstellungen → Kacheln → Rubrik antippen.

Geprüft: Typprüfung, 191 Unit-Tests (Sortierung, Zählen, Zähler bleibt beim Bearbeiten), Browser: Sortierknopf bis «Häufig», Coop steht nach dem Öffnen oben, übrige Suiten ohne Fehler.

Nicht geprüft: auf deinem Handy.

## 0.21.0.1 (2026-12-25): Ungenutzten Hub-Code gelöscht

Art: Aufräumen (Wänu: «Hub-Code löschen, ja»)

- Der Ordner `src/lib/hub/` (Client, Einstellung, Sicherung, Tests) ist gelöscht. Er war seit 0.18.0.0 ungenutzt.
- Die Sicherungsseite löscht weiterhin alte Hub-Adresse und -Schlüssel (`kb-hub`, `kb-hub-test`) vom Gerät.
- Die Git-Historie enthält den Code weiterhin. Adresse und Schlüssel standen nie im Repo.

Geprüft: Typprüfung, Unit-Tests, Browser-Suiten Sicherung und normale App.

Nicht geprüft: das Löschen alter Hub-Daten auf deinem echten Handy.

## 0.21.0.0 (2026-12-25): Alles übernommen, schärfere Kartenfotos, Info-Knöpfe im Foto-Editor

Art: neue Funktion und Änderung (Wänu: «übernimm»)

- **In die normale App übernommen:** Sperre pro Karte mit Tresor (0.16.0.0), Entsperren mit der Handy-Sperre (0.20.0.0), Bankkarte und Führerausweis (0.19.0.0), Pfeilknöpfe im Foto-Editor (0.19.0.0). Die Schalter in `variante.ts` stehen auf `true`. Datenbank Version 7 und Sicherung Format 6 gelten damit auch in der normalen App, ältere Sicherungen lassen sich weiter lesen.
- **Schärfere Kartenfotos (Wänu: «man muss zu nahe an die Karte, wird unscharf»):** Die eigene Kamera nimmt jetzt wo möglich ein **Foto in voller Sensorauflösung mit Autofokus** auf (ImageCapture), sonst ein Bild aus dem Videostrom mit bis zu 4096 Punkten Breite (vorher 1920). Das Quellbild wird auf bis zu 2400 Punkte behalten (vorher 1200). So reicht ein Abstand von 20 bis 30 cm, die Auto-Einpassung schneidet die Karte aus und das fertige Kartenfoto (1011 × 638 Punkte) bleibt scharf.
- **Foto-Editor:** Die langen Erklärungen zum Rahmen und zum Trapez stehen nicht mehr dauernd da, nur noch ein **i-Knopf**, der sie bei Bedarf zeigt.
- Auto-Einpassung: Ich habe Testbilder mit kleiner Karte auf Holzmaserung geprüft, die bestehende Erkennung findet sie. Der Fehler lag also nicht in der Erkennung, sondern an der Auflösung. Falls sie bei dir trotzdem danebenliegt, brauche ich ein Beispielbild (mit abgedeckten Daten).

Geprüft: Typprüfung, 202 Unit-Tests (neu: kleine Karten auf Holz, Bildgrösse 2400), Browser-Suiten mit erfundenen Daten.

Nicht geprüft: die neue Kamera auf deinem Samsung (ob `takePhoto` mit Autofokus dort läuft, sonst gilt der Videostrom), Schärfe aus 20 bis 30 cm Abstand an der echten Karte, Samsung Internet allgemein.

## 0.20.0.0 (2026-12-25): Tresor mit der Handy-Sperre entsperren

Art: neue Funktion (nur Testversion, Schalter `KOMFORT_SICHTBAR` in `variante.ts`, bis Wänus «übernehmen»)

- Der Fingerabdruck-Test (0.16.0.0) zeigte auf Wänus Handy: Samsung Internet und Chrome liefern **keinen Schlüssel** aus der Handy-Sperre (PRF fehlt). Ein echter Fingerabdruck-Schlüssel ist dort nicht möglich.
- Darum **Komfort-Entsperren**: Einstellungen → Info → Tresor → «Mit Handy-Sperre entsperren» → Einschalten (der Tresor muss offen sein). Danach bietet der Entsperr-Dialog den Knopf **«Mit Handy-Sperre entsperren»**. Welche Sperre abgefragt wird (Fingerabdruck, Gesicht, PIN oder Muster), bestimmt dein Handy.
- Technik: Der Tresor-Schlüssel wird mit einem geräteeigenen, nicht auslesbaren Schlüssel verpackt und nur auf diesem Handy abgelegt (Datenbank Version 7). Die Handy-Sperre wird per WebAuthn mit Benutzerprüfung verlangt. Nie in der Sicherungsdatei. «Passwort ändern» verpackt den neuen Schlüssel von selbst neu, ein anderer Tresor (zum Beispiel nach einem Abgleich) schaltet das Komfort-Entsperren aus.
- **Schwäche, offen gesagt:** Das ist eine Türsperre der App. Wer den App-Speicher gezielt ausliest (Schadsoftware, Root), kommt am verpackten Schlüssel vorbei. Das Passwort bleibt der eigentliche Schutz (und der einzige für die Sicherungsdatei). Ausschalten jederzeit mit «Ausschalten».
- Der Tresor-Schlüssel ist im Arbeitsspeicher jetzt auslesbar (nötig zum Verpacken), er verlässt die App nie.

Geprüft: Typprüfung, 198 Unit-Tests, Browser mit virtuellem WebAuthn-Gerät: Einschalten, Entsperren ohne Passwort, «nicht bestätigt» lässt die Karte zu, Passwort geht weiter, nach «Passwort ändern» geht die Handy-Sperre weiter, Ausschalten.

Nicht geprüft: dein echtes Handy mit Samsung Internet (ob der Dialog dort mit Fingerabdruck, Gesicht oder PIN erscheint und der Schlüssel überlebt), Verhalten nach Browser-Updates oder Wechsel der Handy-Sperre (dann geht das Passwort).

## 0.19.0.0 (2026-12-25): Bankkarte, Führerausweis, Verschieben mit Pfeilen

Art: neue Funktion (nur Testversion: Schalter `ARTEN_SICHTBAR` und `VERSCHIEBEN_SICHTBAR` in `variante.ts`, bis Wänus «übernehmen»)

- **Kartenart im Formular:** «Karte» (wie bisher), «Bankkarte» oder «Führerausweis».
- **Bankkarte:** Kartennummer (12 bis 19 Ziffern, Anzeige in Vierergruppen), Name auf der Karte, Bank, Debit oder Kredit mit **i-Button** (Erklärung des Unterschieds), Ablaufdatum MM/JJ (abgelaufene Karten werden rot markiert), **CVC**, IBAN (mit Prüfsumme), Telefon Kartenservice (antippbar zum Anrufen). **Alles ist immer gesperrt**, also im Tresor verschlüsselt (die Sperre lässt sich bei Bankkarten nicht abschalten). Der CVC ist im Detail zuerst verdeckt und erscheint erst nach Tippen. In der Datenbank steht nichts davon im Klartext, nur die Kartenart.
- **CVC wird jetzt gespeichert (Entscheid Wänu, 2026-12-25, ändert den Entscheid vom 2026-12-13):** nur verschlüsselt im Tresor, nie im Klartext, nie im Repo. Er steht damit auch in der Sicherungsdatei (doppelt verschlüsselt).
- **Führerausweis:** Kategorien antippen (M, A1, A, B, BE, C1, C1E, C, CE, D1, D1E, D, DE, F, G). Im Detail erscheinen sie als Karten, der **i-Button** zeigt zu jeder Kategorie ein Stichwort, was man fahren darf (deine sind markiert). Die Stichworte sind kurz und ohne Gewähr, verbindlich ist der Ausweis. Der Führerausweis braucht keinen Tresor (die Kategorien sind kein Geheimnis), man kann ihn aber zusätzlich sperren. In den Listen stehen die Kategorien statt des Codetyps.
- **Foto-Editor:** Vier **Pfeilknöpfe** schieben das Bild links, rechts, oben und unten in 1-Prozent-Schritten (zusätzlich zum Ziehen mit dem Finger).
- Sicherung Format 6 (`BACKUP_SCHEMA = 6`): Kartenart und Kategorien kommen dazu, Formate 1 bis 5 werden weiter gelesen.
- Die Auto-Einpassung ist noch nicht verbessert: Dafür fehlt ein Beispielbild, wo sie danebenliegt.

Geprüft: Typprüfung, 198 Unit-Tests (IBAN-Prüfsumme, Kartennummer, Ablauf, Bankdaten verschlüsselt und zurück, kein Klartext in der Datenbank, Kategorien, Sicherung Format 6), Browser mit erfundenen Karten: Bankkarte komplett eingeben (falsches Datum und falsche IBAN werden gemeldet), Tresor einrichten, Detail, CVC verdeckt und nach Tippen sichtbar, kein Klartext in IndexedDB, Name in der Liste ohne Nummer, Führerausweis mit A, B, D1, BE, D1E, i-Button, Pfeile verschieben richtig.

Nicht geprüft: Samsung Internet, echte Karten, ob die Stichworte zu den Kategorien in allen Punkten dem aktuellen Recht entsprechen (aus meinem Wissen, nicht aus dem Gesetz abgeschrieben), Auto-Einpassung mit schwierigen Fotos.

## 0.18.0.0 (2026-12-25): Drive-Hub entfernt, echte Grösse übernommen

Art: funktionelle Änderung (Wänu: «Hub-Knopf ganz entfernen, echte Grösse übernehmen»)

- **Der Knopf «In Drive sichern» und der Abschnitt «Drive-Hub» sind aus der App entfernt** (Wänu verzichtet aus Sicherheitsgründen). Es gibt nur noch «Als Datei speichern» und «Teilen». Beim Öffnen der Sicherungsseite löscht die App die früher gespeicherte Hub-Adresse und den Schlüssel von diesem Gerät. Die Sicherungen, die schon im Drive liegen, bleiben dort (bitte selbst löschen).
- Der Code des Hub (`src/lib/hub/`) liegt noch im Repo, wird aber nirgends mehr benutzt. Entfernen nur auf Wänus Ja.
- **«Echte Grösse» für Kartenfotos ist in der normalen App** (Eichschieber, siehe 0.17.0.0).

Geprüft: Typprüfung, 190 Unit-Tests, Browser-Suiten (Sicherung, Abgleich, Fotos, Tresor, normale App).

Nicht geprüft: Samsung Internet, das Löschen der alten Hub-Daten auf deinem Handy (im Test nur mit einem erfundenen Eintrag).

## 0.17.0.0 (2026-12-25): Kartenfotos in echter Grösse

Art: neue Funktion (Wänu: «echte Grösse im Querformat»), nur Testversion (Schalter ECHT_SICHTBAR) bis zu deinem «übernehmen»

- In der Karte gibt es bei Fotos den Knopf **«Echte Grösse»**. Dann sind Vorder- und Rückseite genau 85,6 × 54 mm gross, hoch und quer. Passen beide nicht nebeneinander, steht die Rückseite darunter.
- **Eichen:** Jedes Handy rechnet Bildschirmpunkte anders um, die App kennt die wahre Grösse nicht. Darum erscheint beim Einschalten ein Schieber: Bankkarte auf den Bildschirm legen und den Schieber verstellen, bis das Foto gleich breit ist. Der Wert bleibt auf dem Gerät (nicht in der Sicherung).
- Ohne Eichen gilt 96 Punkte pro Zoll, das stimmt auf Handys fast nie.

Geprüft: Typprüfung, 190 Unit-Tests (Speichern und Begrenzen des Eichwerts), Browser: Schalter, Schieber ändert die Breite.

Nicht geprüft: die wahre Grösse auf deinem Handy (das ist deine Eichung mit der echten Karte), Samsung Internet.

## 0.16.0.0 (2026-12-25): Sperre pro Karte (Tresor)

Art: neue Funktion (nur in der Testversion, Schalter `TRESOR_SICHTBAR` in `variante.ts`; in die normale App erst nach Wänus «übernehmen»)

- Im Kartenformular gibt es den Schalter **«Karte sperren (verschlüsseln)»**. Gesperrt werden Nummer, Codetyp, Notiz und beide Fotos. **Name, Farbe und Rubrik bleiben lesbar**, damit die Karte in der Liste steht (dort mit «🔒 gesperrt»). Die Suche findet gesperrte Karten nur über den Namen.
- **Ein gemeinsames Tresor-Passwort** (mindestens 10 Zeichen, Auge, freiwilliger Hinweis wie bei der Sicherung). Es wird beim ersten Sperren eingerichtet und nirgends gespeichert. AES-256-GCM, Schlüssel per PBKDF2-SHA256 mit 600 000 Runden. Jeder Block ist an Tresor und Karte gebunden.
- Öffnest du eine gesperrte Karte, fragt die App das Passwort. Danach bleibt der Tresor offen, bis die App geschlossen wird oder **2 Minuten im Hintergrund** war. Entschlüsselt wird nur im Arbeitsspeicher, nie auf die Platte. «Abbrechen» führt zurück zur Liste.
- **Einstellungen → Info → Tresor:** Status (Anzahl gesperrter Karten, offen/zu), «Jetzt sperren», **Passwort ändern** (nur mit dem alten, alle gesperrten Karten werden neu verschlüsselt) und der **Fingerabdruck-Test** (WebAuthn mit PRF, speichert nichts, fragt zweimal nach dem Fingerabdruck und meldet, ob dein Handy einen stabilen geheimen Wert liefert). Ein Fingerabdruck-Entsperren selbst ist noch nicht gebaut, erst nach deinem Testergebnis.
- **Sicherung:** Format 5 (`BACKUP_SCHEMA = 5`). Salt, Prüftext und Hinweis des Tresors stehen in der Sicherungsdatei, gesperrte Karten bleiben dort verschlüsselt (doppelt geschützt: Tresor-Passwort und Sicherungs-Passwort). Formate 1 bis 4 werden weiter gelesen. Einlesen: Hat dieses Gerät keinen Tresor, wird der der Datei übernommen. Haben beide verschiedene Tresore mit gesperrten Karten, bricht die App mit einer klaren Meldung ab.
- **Hub:** Gesperrte Karten gehen als verschlüsselte Blöcke hin (Name und Rubrik lesbar, keine Nummer), die gesperrten Fotos wie alle Fotos nie.
- Datenbank Version 6 (Tabelle `tresor`), ältere Daten bleiben unverändert.
- **Vergisst du das Tresor-Passwort, sind die gesperrten Karten unwiederbringlich verloren, auch aus Sicherungen.** Notiere es getrennt vom Handy. Der CVC wird nie gespeichert.
- Fehler unterwegs gefunden und behoben: Der Entsperr-Dialog löste in der App eine Endlosschleife aus (Dialogzustand wurde im Effekt mitgelesen). Jetzt läuft der Aufruf ausserhalb der Beobachtung.

Geprüft: Typprüfung, 189 Unit-Tests (Verschlüsseln und Entschlüsseln, falsches Passwort, Bindung an Tresor und Karte, Passwort ändern, Tresorentscheid beim Einlesen, Sicherung Format 5 und 4, kein Klartext in Datei und Datenbank), Browser mit erfundenen Karten: Einrichten (zu kurz, ungleich, Hinweis), Entsperren (falsch, richtig, Hinweis sichtbar), Abbrechen, Name sichtbar und keine Nummer im Seitentext, kein Klartext in IndexedDB, Tresor offen und nach 3 Minuten Hintergrund wieder zu, Bearbeiten, Passwort ändern (altes falsch, neues geht, altes nicht mehr), «Jetzt sperren», Fingerabdruck-Test ohne Absturz (im Testbrowser «kein Fingerabdruck verfügbar»), normale App ohne Schalter; alle älteren Suiten.

Nicht geprüft: echter Fingerabdruck und PRF auf deinem Handy (das ist der Test, den du machst), Samsung Internet, echte Karten, Zeit des Schlüsselableitens auf deinem Handy (600 000 Runden, geschätzt unter 1 Sekunde, nicht gemessen), Abgleich zweier Geräte mit verschiedenen Tresoren am echten Gerät, Hub.

## 0.15.0.0 (2026-12-25): Strichcode mit der Kamera scannen

Art: neue Funktion (Wänu: «Strichcode mit der Kamera scannen. ja.», direkt in der normalen App)

- Im Kartenformular gibt es unter «Nummer» den Knopf «Strichcode mit der Kamera scannen». Er öffnet die Kamera mit einem Zielrahmen. Der Code wird von selbst erkannt, danach siehst du Nummer und Codetyp und bestätigst mit «Übernehmen» (oder «Nochmal»). Nummer und Codetyp stehen dann im Formular, der Typ lässt sich weiter ändern.
- Erkannt werden Code 128, EAN-13, EAN-8, UPC-A, Code 39, ITF, QR-Code, Data Matrix, PDF417 und Aztec.
- Licht-Knopf, wenn die Kamera eine Taschenlampe hat. «Foto lesen» liest stattdessen ein Foto des Codes aus Galerie oder Kamera-App (Ausweg, falls die Kamera hier nicht geht).
- Technik: Ist im Browser der eingebaute `BarcodeDetector` vorhanden, nutzt die App ihn. Sonst liest die Bibliothek ZXing (reines JavaScript, neue Abhängigkeit `@zxing/library`, wird erst beim ersten Scannen geladen und liegt für den Offlinebetrieb im Cache, etwa 410 KB).
- Gescannt wird nur lokal im Browser, es verlässt nichts das Gerät.

Geprüft: Typprüfung, 175 Unit-Tests, Browser mit simulierter Kamera: ein Testvideo mit einem erfundenen EAN-13 wird von selbst erkannt und samt Typ ins Formular übernommen, Fotos mit Code 128 und QR-Code werden gelesen, ein Foto ohne Code gibt eine ehrliche Meldung, Karte mit gescannter Nummer wird gespeichert; alle älteren Suiten.

Nicht geprüft: echte Strichcodes von echten Karten (glänzende Folie, Schrägen, schwaches Licht), Samsung Internet (ob dort der eingebaute `BarcodeDetector` vorhanden ist, weiss ich nicht, sonst läuft ZXing), Geschwindigkeit auf deinem Handy, Taschenlampe.

## 0.14.1.0 (2026-12-25): Passwortfeld mit Auge und kurzer Buchstabenanzeige

Art: funktionelle Änderung (direkt in der normalen App)

- Die Passwortfelder der Sicherung (Passwort, Wiederholung, Passwort der Datei) haben rechts ein **Auge**: Tippen macht das Passwort ganz sichtbar, nochmals Tippen verbirgt es. Das Auge gilt für alle drei Felder zugleich.
- Ist es verborgen, erscheint beim Tippen **jeder Buchstabe kurz** (etwa 1 Sekunde), danach wird er zum Punkt, wie bei Handy-Tastaturen. Löschen, Einfügen mitten im Text und Einfügen aus der Zwischenablage funktionieren.
- Das Feld ist ein Textfeld mit eigener Maskierung: Der Passwort-Manager des Browsers bietet dort nichts an, Autokorrektur und Grossschreiben sind aus.

Geprüft: Typprüfung, 173 Unit-Tests (Maskierung, Tippen, Löschen, Einfügen in der Mitte, Umlaute), Browser (Buchstabe kurz sichtbar, dann Punkt, Auge macht alles sichtbar, Löschen, alle älteren Suiten).

Nicht geprüft: echte Handy-Tastatur auf Samsung Internet (Android-Tastaturen mit Vorschlägen und Wortvervollständigung können die Eingabe anders melden als der Browser-Test), Bildschirmleser.

## 0.14.0.0 (2026-12-25): Passwort-Hinweis für die Sicherung

Art: neue Funktion (Wänu: «mache es», «pushe übernimm»: direkt in der normalen App)

- Beim Sichern gibt es das freiwillige Feld «Passwort-Hinweis» (höchstens 120 Zeichen). Er wird auf diesem Gerät gemerkt und steht **lesbar** im Kopf der Sicherungsdatei, die Karten bleiben verschlüsselt. Ans Backup-Hub geht er nicht.
- Enthält der Hinweis das Passwort selbst, verweigert die App das Sichern. Unter dem Feld steht eine Warnung, dass der Hinweis lesbar ist.
- Beim Wiederherstellen zeigt die App den Hinweis, sobald du die Datei wählst (aus der Datei, sonst von diesem Gerät), auch auf einem anderen Gerät.
- Dateiformat: nur ein optionales Feld `hinweis` im äusseren Dateikopf, ausserhalb der Prüfsumme. Der verschlüsselte Inhalt bleibt Schema 4, ältere Dateien und ältere App-Versionen lesen weiter (sie ignorieren den Hinweis).

Geprüft: Typprüfung, 166 Unit-Tests (Hinweis im Kopf, kein Feld ohne Hinweis, Bereinigung, Ablehnung bei Passwort im Hinweis, verfälschter Hinweis stört nicht), Browser (Sichern, Datei enthält Hinweis aber kein Passwort, Hinweis nach Neuladen, zweites Gerät zeigt ihn aus der Datei, Datei ohne Hinweis), alle älteren Suiten.

Nicht geprüft: Samsung Internet, Teilen-Knopf mit Hinweis, Fremde können den lesbaren Hinweis ändern (er ist nicht beglaubigt, schadet aber der Verschlüsselung nicht).

## 0.13.0.0 (2026-12-24): Schriftgrösse in Prozent, Reiter «Startseite», alles in die normale App übernommen

Art: neue Funktion und Übernahme (Wänu: «baue alles und übernimm»)

- Schriftgrösse in den Einstellungen (Allgemein): Knöpfe − und + in 5-%-Schritten von 70 bis 200 %, Anzeige der Prozentzahl, «100 %» setzt zurück. Darunter ein Vorschaubereich, der live mitwächst. Der Knopf auf der Startseite und in den Rubriken springt weiter durch die Stufen 92, 100, 115, 130 und 150 %. Alte Stufen (klein bis sehr gross) werden beim ersten Start in Prozent umgerechnet.
- Der Reiter «Knöpfe» heisst jetzt «Startseite» und sieht aus wie in Zeit Butler: «x von 8 Plätzen belegt», pro Funktion eine Zeile mit Haus-Schalter rechts (leuchtet = auf der Startseite, blass = nicht), dazu «Knopfzeile oben / unten».
- **Übernommen in die normale App:** Sicherung und Abgleich (0.2.0.0 und folgende), Rubriken und Kachel-Startseite, Einstellungen, Leiste, Fotos mit Editor, Name und Startoption, alle Schalter in `variante.ts` stehen auf `true`. Die normale App hat eine eigene Datenbank, getrennt von der Testversion: Karten aus der Testversion kommen per Sicherungsdatei hinüber.

Geprüft: Typprüfung, 161 Unit-Tests, alle Browser-Tests der Testversion, Rauchtest der normalen App.

Nicht geprüft: Samsung Internet, Aktualisierung einer schon vorhandenen alten Datenbank der normalen App (0.4.1.0) mit echten Karten, echter Hub.

## 0.12.1.0 (2026-12-24): Karte automatisch einpassen und Trapezkorrektur

Art: neue Funktion (zuerst nur in der Testversion)

- Der Foto-Editor sucht die Karte im Bild selbst (Rand gegen Hintergrund, ohne Fremdbibliothek), dreht sie gerade und füllt den Rahmen. Das geschieht beim Zuweisen eines neuen Fotos automatisch, danach per Knopf «Automatisch einpassen». Wird keine Karte sicher erkannt, steht ein Hinweis da und du passt von Hand an.
- Trapezkorrektur in ganzen Prozent-Schritten: «Trapez oben/unten» und «Trapez links/rechts» (je −40 bis +40, Knöpfe −1/+1 und Schieber) gleichen schräge Aufnahmen aus. Die Vorschau zeigt das entzerrte Ergebnis live, gespeichert wird entzerrt (1011 × 638).
- Übernehmen/Abbrechen bleiben im Editor unten sichtbar.

Geprüft: Typprüfung, 158 Unit-Tests (Erkennung bei 0 bis 90 ° Drehung, heller und dunkler Hintergrund, keine Karte, Quadrat, Einpass-Rechnung, Trapez-Geometrie und Entzerrung), Browser mit erfundenen Bildern (Karte um 14 ° gedreht wird erkannt und gerade eingepasst, Ecken füllen den Rahmen; Trapez +30 % füllt die vorher leeren oberen Ecken).

Nicht geprüft: echte Handyfotos (Reflexe, Muster, Tisch mit ähnlicher Farbe), Samsung Internet. Die Erkennung entzerrt nicht automatisch, das Trapez stellst du selbst ein.

## 0.12.0.0 (2026-12-24): Kartenfotos im Bankkartenformat mit Zoom und Drehung

Art: neue Funktion (zuerst nur in der Testversion)

- Vorder- und Rückseite haben jetzt das Format einer Bankkarte (ID-1, 85,6 × 54 mm, wie Mastercard und Ausweiskarten). Die gespeicherten Fotos sind 1011 × 638 Punkte gross (etwa 300 dpi).
- Bilder aus Kamera oder Galerie liegen zuerst in der Ablage. Von dort ziehst du ein Bild auf «Vorderseite» oder «Rückseite» (mit dem Finger oder der Maus; der Knopf «→» geht auch). Die Zielseite leuchtet auf.
- Danach öffnet der Foto-Editor mit einem Kartenrahmen: Bild mit einem Finger verschieben, mit zwei Fingern zoomen und drehen. Genau einstellen: Zoom in 1-%-Schritten (Knöpfe −1 % und +1 %, Schieber 20 bis 600 %), Drehung in 1-Grad-Schritten (−1 °, +1 °, Schieber −180 bis 180 °), dazu 90 ° links und rechts, «Zurücksetzen» und ein Hilfsgitter. «Übernehmen» speichert den Ausschnitt.
- Jede Seite hat «Anpassen» (das Foto nochmals ausrichten; Hinweis: weiter wird vom bereits gespeicherten Kartenfoto aus gearbeitet) und «Entfernen».
- Kamera: Hinweis zum Format (Karte quer, 3:2 passt am besten zur Bankkarte, 4:3 geht auch). Die eigene Kamera fordert 3:2 an und zeigt einen Hilfsrahmen im Kartenformat.
- Kartenansicht: die Fotos erscheinen im Kartenformat, quer gehalten nebeneinander so gross, wie die Höhe es erlaubt.

Geprüft: Typprüfung, 140 Unit-Tests (Kartenformat, Zoom und Drehung begrenzen, Umlauf der Drehung), Browser (Pixel-7-Fenster, erfundene Bilder, simulierte Kamera): Rahmenformat 1,586, Zoom ±1 %, Drehung ±1 °, 90 °, Schieber, Verschieben, Zurücksetzen, Abbrechen, Ziehen aus der Ablage mit Maus auf die Rückseite, Ersetzen belegter Seiten, Anpassen, Tauschen, beide Fotos 1011 × 638, Sicherung und zweites Gerät, dazu alle älteren Browser-Tests.

Nicht geprüft: Ziehen und Zwei-Finger-Zoom mit echten Fingern auf dem Samsung-Handy, Rückkamera in 3:2, Fotos mit EXIF-Drehung vom Handy, Anzeige in der Originalgrösse (siehe offene Frage).

## 0.11.1.0 (2026-12-24): Kamera mit mehreren Aufnahmen und Galerie

Art: funktionelle Änderung (zuerst nur in der Testversion)

- Fotos: wieder zwei Knöpfe, «Kamera» und «Galerie», beide für mehrere Bilder auf einmal.
- «Kamera» öffnet eine eigene Kameraansicht in der App (Rückkamera, Vorschau, grosser Auslöser). Du machst beliebig viele Aufnahmen hintereinander, oben sieht man die Streifen der bisherigen Bilder, «Fertig (n)» legt alle in die Ablage. Die Systemkamera von Android liefert nur ein Bild pro Aufruf, deshalb dieser Umweg.
- Verweigert der Browser die Kamera, steht ein Hinweis da und ein Knopf «Kamera-App des Handys nehmen» (ein Bild pro Aufruf, als Notlösung).
- «Galerie»: mehrere Bilder auf einmal wählen, wie bisher.
- Danach wie gehabt: Ablage, jedes Bild der Vorder- oder Rückseite zuordnen.

Geprüft: Typprüfung, Unit-Tests, Browser mit simulierter Kamera (Chromium, Testbild): Vorschau läuft, drei Aufnahmen nacheinander, «Fertig (3)», Bilder in der Ablage als JPEG, Abbrechen verwirft, Galerie mit Mehrfachauswahl, Zuordnen, dazu alle älteren Browser-Tests.

Nicht geprüft: echte Kamera auf dem Samsung-Handy (Rückkamera, Fokus, Hochformat, ob Samsung Internet die Kamera für die Seite erlaubt), Zurück-Taste von Android bei offener Kamera.

## 0.11.0.0 (2026-12-24): Name im Kopf und Startoption

Art: neue Funktion (zuerst nur in der Testversion)

- Einstellungen, Bereich «Allgemein»: Zeile «Name». Der Text steht klein über «Karten Butler» (bis 30 Zeichen, vorgegeben ist «Wänus'»). Leer lassen blendet die Zeile aus.
- Einstellungen, Bereich «Allgemein»: Zeile «Beim Öffnen zeigen». Jedes Tippen wechselt: Kacheln (Standard), Alle Karten, dann jede Rubrik. Die App öffnet danach gleich mit dieser Ansicht. Die Kacheln liegen darunter: «Zurück» (oder die Zurück-Taste von Android) führt zu ihnen.
- Neue Ansicht «Alle Karten» (alle Karten in einer Liste, mit Suche, Sortierung, Ansicht, Spalten und «Neu»). Beim Sortieren «Frei» lässt sie sich nicht verschieben (das geht pro Rubrik).
- Beide Einstellungen liegen nur auf diesem Gerät und kommen nicht in die Sicherung. Eine gelöschte Rubrik als Startoption fällt auf die Kacheln zurück.

Geprüft: Typprüfung, 135 Unit-Tests, Browser (Pixel-7-Fenster, erfundene Daten): Name ändern und leeren, Startoption durchschalten, Neustart mit «Alle Karten» und mit einer Rubrik, «Zurück» führt zu den Kacheln, gelöschte Rubrik fällt auf die Kacheln zurück, dazu alle älteren Browser-Tests.

Nicht geprüft: Samsung Internet auf dem Handy, Zurück-Taste von Android bei der Startoption (im Test nur der Browser-Verlauf).

## 0.10.1.0 (2026-12-24): Eine Rubrik-Taste, ein Foto-Knopf mit Ablage

Art: funktionelle Änderung (zuerst nur in der Testversion)

- Im Kartenformular stehen nicht mehr alle Rubriken nebeneinander, sondern ein einziger Knopf mit der gewählten Rubrik. Jedes Tippen wechselt zur nächsten (Einkaufen, Kreditkarten, ID und Pass, dann wieder von vorn). Vorgewählt ist die Rubrik, aus der du kommst.
- Fotos: nur noch ein Knopf «Fotos aufnehmen oder wählen» (Kamera oder Galerie, wie Android es anbietet). Du kannst mehrere Bilder auf einmal wählen. Für weitere Kamerabilder tippst du nochmals.
- Die gewählten Bilder liegen zuerst in einer Ablage. Dort schiebst du jedes mit «→ Vorderseite» oder «→ Rückseite» an seinen Platz oder wählst «Entfernen». Ist die Seite belegt, geht das alte Foto zurück in die Ablage. «Vorder- und Rückseite tauschen» vertauscht beide.
- Speichern geht erst, wenn die Ablage leer ist (damit kein Foto still verloren geht).

Geprüft: Typprüfung, Unit-Tests, Browser (Pixel-7-Fenster, erfundene Bilder): drei Bilder auf einmal, Zuordnen, Ersetzen, Tauschen, Entfernen, Hinweis bei voller Ablage, Rubrik-Knopf durch alle Rubriken und zurück, Rubrik vorgewählt aus der Kachel, dazu alle älteren Browser-Tests.

Nicht geprüft: echte Kamera und Mehrfachauswahl auf dem Samsung-Handy (ob die Kamera dort mehrere Bilder nacheinander liefert, weiss ich nicht).

## 0.10.0.0 (2026-12-24): Fotos von Vorder- und Rückseite

Art: neue Funktion (zuerst nur in der Testversion)

- Beim Anlegen und Ändern einer Karte gibt es «Fotos der Karte (freiwillig)»: Vorderseite und Rückseite, je mit «Foto aufnehmen» (Kamera) und «Aus Fotos wählen» (Galerie) und «Entfernen».
- Das Bild wird auf dem Handy verkleinert (längste Seite 1200 Punkte, JPEG) und in der Karte gespeichert. Es verlässt das Handy nur in der verschlüsselten Sicherungsdatei.
- «In Drive sichern» schickt die Karten ohne Fotos ans Hub (Entscheid Wänu: Fotos nur auf dem Handy und in der Sicherung).
- In der Kartenansicht erscheinen die Fotos unter dem Strichcode, Tippen zeigt sie gross.
- Sicherungsdatei: Schema 4, ältere Dateien (1 bis 3) bleiben lesbar. Beim Einlesen einer Datei ohne Fotos bleiben die eigenen Fotos erhalten.
- Die Grössengrenze beim Einlesen steigt von 20 auf 300 MB.

Geprüft: Typprüfung, 126 Unit-Tests (Fotos in der Sicherung, Grösse, Ablehnen fremder Daten, ohne Fotos fürs Hub, Fotos behalten), Browser (Pixel-7-Fenster, erfundene Bilder): Aufnehmen und Wählen, Verkleinerung 3600x2400 auf 1200x800 und Hochformat auf 771x1200, Speichern, Neuladen, Entfernen, Sicherung mit Text im Namen, Hub-Nutzlast deutlich kleiner, zweites Gerät liest die Fotos aus der Datei, keine Konsolenfehler.

Nicht geprüft: echte Kamera auf dem Samsung-Handy (im Test nur Dateiauswahl), Fotos vom Handy mit EXIF-Drehung, Dateigrösse mit 50 Karten und je zwei Fotos, Scannen des Strichcodes (folgt separat).

## 0.9.0.0 (2026-12-24): Einstellungen wie Zeit Butler

Art: neue Funktion (zuerst nur in der Testversion)

- Die Einstellungen sind keine Schublade mehr, sondern eine eigene Seite: oben links Haus (zur Startseite), in der Mitte der Bereich, rechts die Suche. Darunter die Reiter mit Pfeilen, dann die Zeilen «Bezeichnung links, Knopf rechts».
- Unten «‹ Alle Bereiche»: eine Übersicht mit einem Knopf pro Bereich (Allgemein, Kacheln, Knöpfe, Sicherung, Info).
- Suche über alle Einstellungen: tippst du ein Wort, bleiben nur die passenden Zeilen stehen. Ohne Treffer steht «Keine Einstellung gefunden».
- Unten steht die Version. «Standard speichern/Wiederherstellen» aus Zeit Butler habe ich bewusst nicht übernommen.
- Die Bereiche und ihr Inhalt sind unverändert, nur die Hülle ist neu.

Geprüft: Typprüfung, Unit-Tests, Browser (Pixel-7-Fenster): Seite füllt den Bildschirm, Titel, Reiter, Übersicht, Suche mit und ohne Treffer, Haus schliesst, keine Konsolenfehler, dazu alle älteren Browser-Tests.

Nicht geprüft: Samsung Internet auf dem Handy, Querformat, Schrift «Sehr gross» in der Übersicht.

## 0.8.1.0 (2026-12-24): «Sichern» und Dateiname mit Zeit und Text

Art: funktionelle Änderung und Text (zuerst nur in der Testversion)

- Der Dateiname einer Sicherung heisst jetzt `2026-12-05-12-33-Text.kbk`: Datum und Uhrzeit (Ortszeit) und ein freier Text. Das Feld «Name der Sicherung» (freiwillig) steht im Formular. Ohne Text fehlt der Teil. Zeichen, die Windows oder Android in Dateinamen nicht mögen, werden zu einem Bindestrich. So lassen sich beliebig viele Sicherungen unterscheiden.
- «Backup» heisst in der App jetzt «Sichern» und «Sicherung» (Knöpfe, Überschriften, Hinweis auf der Startseite, Einstellungen, Info, Fehlermeldungen). Das Hub bleibt «Drive-Hub» und «In Drive sichern». Das Dateiformat ändert sich nicht.
- Der Text im Dateinamen gilt für «Als Datei speichern» und «Teilen». Beim Drive-Hub bestimmt das Hub den Namen.

Geprüft: Typprüfung, Unit-Tests (Dateiname mit Text, Sonderzeichen, ohne Text), Browser: alle bisherigen Tests mit der neuen Wortwahl und dem neuen Dateinamen.

Nicht geprüft: Samsung Internet, Dateiname auf dem Handy nach dem Teilen.

## 0.8.0.0 (2026-12-24): Startseite wie Zeit Butler

Art: Funktion (zuerst nur in der Testversion)

Nach dem Bedienkonzept von Zeit Butler (`BEDIENKONZEPT.md`), aber für Karten Butler.

- Die Startseite scrollt nicht mehr senkrecht. Wie viele Reihen Kacheln auf eine Seite passen, wird nach der Bildschirmhöhe gemessen, der Rest kommt auf die nächste Seite (Wischen oder Punkte). Es gibt keinen Spruch unter den Kacheln und keinen Hinweistext mehr.
- Kachel «Neue Rubrik» und der schwebende Knopf «Neue Karte» sind von der Startseite weg. Neue Rubriken legst du unter Einstellungen → Kacheln an. «Neue Karte» ist ein Knopf in der Leiste.
- Leiste mit acht Plätzen in zwei Reihen zu vier (Höhe 56 bei einer Reihe, 44 bei zwei). Standard: Neue Karte, Hell/Dunkel, Schrift, Spalten. Einen Knopf 1 Sekunde halten und auf einen anderen Platz oder in eine Lücke ziehen (die zweite Reihe erscheint dann mit gestrichelten Plätzen). Das Layout bleibt gespeichert (Einstellungen → Knöpfe schalten Suche und Einstellungen dazu).
- Die Leiste steht unten (fest) oder oben unter dem Kopf: Einstellungen → Knöpfe → «Leiste auf der Startseite».
- Der Knopf «Einstellungen» ist in der Leiste nur auf Wunsch da (Einstellungen → Knöpfe). Er erscheint von selbst, solange es keine Rubrik gibt. Sonst öffnest du die Einstellungen in einer Rubrik oben rechts (dort stand «Rubrik bearbeiten»), gleich bei «Kacheln». Eine Rubrik ändern: dort antippen oder auf der Startseite die Kachel 1 Sekunde halten.
- In den Rubriken bleibt die Leiste mit höchstens vier Knöpfen wie bisher.

Geprüft: Typprüfung, 116 Unit-Tests (neu: Logik der Leiste), Browser (Handy-Ansicht): Standardleiste, kein Scrollen, Einstellungen aus der Rubrik, zwei Seiten bei 12 Rubriken, Punkte, Knopf halten und in die zweite Reihe ziehen, Layout bleibt nach Neuladen, Leiste oben, Einstellungen-Knopf auf Wunsch, keine Konsolenfehler; alle bisherigen Browser-Tests (angepasst an den neuen Weg zu den Einstellungen); Screenshots.

Nicht geprüft: Samsung Internet auf dem Handy (Halten und Ziehen mit dem Finger, Bildlauf der Seiten), Kacheln ziehen über die Seitengrenze (nur innerhalb einer Seite), Querformat, Schriftgrösse «Sehr gross» mit vielen Kacheln.

## 0.7.0.0 (2026-12-24): Meine Farben

Art: Funktion (zuerst nur in der Testversion)

Eigene Farben für Kacheln mischen, merken und wiederverwenden, wie in Zeit Butler.

- Rubrik anlegen oder ändern: unter dem Farbmischer steht «Meine Farben» (bis 12, die neuste vorn). «＋ Farbe merken» legt die gerade gemischte Farbe dort ab, antippen übernimmt sie, und eine gemerkte Farbe lässt sich wieder entfernen.
- Backup-Format 3: «Meine Farben» sind im verschlüsselten Backup (auch in «In Drive sichern»). Backups der Formate 1 und 2 lassen sich weiter lesen. Beim Abgleich kommen fehlende Farben dazu, nichts wird gelöscht. Farben allein lösen keine Backup-Erinnerung aus.
- Die Stufen «heller/satter für alle Kacheln» aus Zeit Butler gibt es bewusst nicht (Entscheid Wänu).

Geprüft: Typprüfung, 109 Unit-Tests (neu: Farben merken, 12er-Grenze, Zusammenführen, Backup Format 3 und Lesen von Format 2), Browser: Farbe mischen, merken, antippen, nach Neuladen noch da, entfernen; alle bisherigen Browser-Tests; Screenshot.

Nicht geprüft: Handy (Samsung Internet), Abgleich der Farben zwischen zwei echten Geräten, echtes Hub.

## 0.6.0.1 (2026-12-24): Layout wie in Zeit Butler

Art: Layout (zuerst nur in der Testversion)

Die Werte stammen aus dem Quelltext von Zeit Butler (`Ui.java`, `Sheet.java`, `Dlg.java`, `MainActivity.java`, 1 dp wird als 1 Pixel übernommen). Sie ersetzen die Schätzwerte aus 0.4.1.0.

- Farben: die Farben von Zeit Butler, hell und dunkel (Hintergrund, Fläche, Text, Grau, blauer Akzent). Die Hauptknöpfe sind jetzt blau statt blauschwarz.
- Knöpfe: Höhe 44, Radius 16, Schrift 15, Rand 1,5 in Gold (`#B8862B` hell, `#D8B25A` dunkel). Gilt auch für das Schliessen-Kreuz der Fenster und die Wertknöpfe in den Einstellungen.
- Startseite: Seitenrand 12, Kacheln mit 6 Rand und 12 Abstand (Kachelbreite wie in Zeit Butler: bei 412 Pixel Bildschirmbreite 182 bei 2 Spalten und 117,3 bei 3 Spalten), Radius 16, Innenrand 9 / 6 / 7 / 10. Kopf: «Wänus'» klein, «Karten Butler» in 26, der Butler 80 x 50 auf dunkler Fläche.
- Leiste unten: vier Knöpfe so breit wie die Kachelreihe (85 x 56 bei 412 Pixel), Abstand 12, Radius 16, ohne Rand, Symbol 32 in Blau.
- Fenster: Radius 20, feiner Rand, Titel 16 fett in Blau. Das Blatt kommt weiter von unten.
- Schrift der Kacheln bei 3 Spalten kleiner, damit «Kreditkarten» nicht mitten im Wort umbricht.

Geprüft: Typprüfung, Unit-Tests, Messung der Kachel- und Knopfgrössen im Browser (stimmen mit der Formel aus Zeit Butler überein), Screenshots hell und dunkel (Start 2 und 3 Spalten, Einstellungen, Backup), die bisherigen Browser-Tests.

Nicht geprüft: Vergleich nebeneinander mit Zeit Butler auf dem Handy, Schrift (Zeit Butler lässt mehrere Schriftarten zu, Karten Butler nimmt die Systemschrift), Kachelfarben (Zeit Butler hat eine eigene Farbpalette mit 12 Farbtönen, Karten Butler behält seinen Farbmischer), Dunkelmodus aller übrigen Seiten, ob der Goldrand wie in Max Butler sein soll (in Max Butler 0.59.2.0 nicht gefunden).

## 0.6.0.0 (2026-12-18): In Drive sichern (Backup-Hub)

Art: Funktion (zuerst nur in der Testversion)

- Neu: Knopf «In Drive sichern» neben «Datei» und «Teilen» (Einstellungen → Backup → Backup erstellen). Du tippst das Passwort wie bisher, die App verschlüsselt wie bisher und schickt **denselben verschlüsselten Text** ans gemeinsame Backup-Hub (Standard v1) in deinem Drive. Mitgeschickt werden die Zahl der Karten (ohne gelöschte), App-Version und Schema-Nummer 2. Kein Passwort und kein Schlüssel für die Verschlüsselung liegt auf dem Gerät.
- Nur auf Knopfdruck: kein Senden im Hintergrund, kein Lebenszeichen, kein «ungesichert seit». Darum erinnert das Hub nicht selbst, es erinnert die App.
- Neu: Abschnitt «4. Drive-Hub» auf «Backup und Abgleich»: Adresse und Schlüssel des Hubs einmal eingeben (nur Gerätespeicher unter eigenem Namen, nie im Backup, nie in der Datenbank), «Verbindung prüfen» (sendet keine Daten) und «Von diesem Gerät entfernen». Die Testversion sendet unter «Karten Butler Test» und hat eigene Schlüssel im Gerätespeicher.
- Meldung nach dem Senden: gesichert (mit Uhrzeit und Kartenzahl), nicht gesichert mit Grund (keine Verbindung, Zeitüberschreitung, Schlüssel falsch, App-Name unbekannt, Antwort nicht lesbar, über 10 MB) oder vom Hub nicht übernommen (verdächtig, die Kartenzahl ist stark gefallen). Bei «verdächtig» gibt es «Trotzdem sichern …» mit Rückfrage. Der Text bleibt bis dahin nur im Arbeitsspeicher. Nur ein erfolgreiches Senden zählt als «Letztes Backup».
- Erinnerung: Vorgabe jetzt 30 Tage statt 7 (einmal im Monat), weiterhin nur bei Änderungen seit dem letzten Backup. Wer den Wert schon eingestellt hat, behält ihn.
- Technisch: `src/lib/hub/hubClient.ts` unverändert aus dem Backup-Hub-Paket 0.3.1.1. `BACKUP_SCHEMA = 2` als benannte Konstante, das Format bleibt unverändert, Format 1 und 2 sind weiter lesbar.

Geprüft:
- Typprüfung und Unit-Tests mit einer Nachbildung des Hubs und erfundenen Karten: gesendeter Text ist byte-gleich mit dem Dateitext, Kartenzahl ohne gelöschte, Schema und App-Name, kein Passwort in der Anfrage, Text lässt sich mit dem Passwort wie eine Datei einlesen, unveränderter Stand, Quarantäne und «Trotzdem» (force), falscher Schlüssel, keine Verbindung, Zeitüberschreitung, unlesbare Antwort, Verbindungsprüfung ohne Daten, Adressprüfung, Gerätespeicher.

Nicht geprüft:
- Das echte Hub und das echte Drive (nur die Nachbildung nach STANDARD.md). Ob Google die Weiterleitung aus Samsung Internet so beantwortet, wie der Standard es beschreibt.
- Samsung Internet auf dem Handy (Eingabe, Tastatur, Passwortfelder).
- Das Verhalten des Hubs bei einem Backup, das nur aus verschlüsseltem Text besteht, ausser Grösse und Kartenzahl (wie viel Rückgang es genau als verdächtig wertet, ist aus dem Standard übernommen, nicht am echten Hub geprüft).
- Dunkelmodus der neuen Abschnitte.

## 0.5.0.0 (2026-12-14): Backup-Erinnerung, Wiederherstellen, Schutz beim Abgleich

Art: Funktion (zuerst nur in der Testversion)

- Neu: Erinnerung auf der Startseite. Sie erscheint, wenn das letzte Backup älter ist als eingestellt (Standard 7 Tage) **und** es seither Änderungen gibt. Ohne Änderungen ist das alte Backup noch aktuell. «Später» blendet sie einen Tag aus. Noch nie gesichert: Hinweis, sobald es Karten gibt. Einstellbar unter Einstellungen → Backup: 3, 7, 14, 30 Tage oder aus.
- Neu: Knopf «Wiederherstellen (Datei laden)» in Einstellungen → Backup. Er öffnet «Backup und Abgleich» beim Abschnitt zum Einlesen. Auf einem leeren Gerät werden alle Karten der Datei übernommen.
- Neu: Prüfung vor dem Übernehmen. Würde der Abgleich viele Karten löschen (mindestens 3 und ein Drittel des Bestands), erscheint eine rote Warnung und das Übernehmen braucht eine Bestätigung. Eine Datei mit deutlich weniger Karten als das Gerät bekommt einen Hinweis. Karten, die in der Datei fehlen, bleiben immer erhalten, gelöscht wird nur, was in der Datei als gelöscht markiert und neuer ist.
- Neu: Vor jedem Abgleich legt die App den bisherigen Stand im Browser ab («3. Zurückholen»). Zurückholen ist selbst umkehrbar. Ein leeres Gerät überschreibt den abgelegten Stand nicht. Der abgelegte Stand ersetzt kein Backup, weil er mit den Browserdaten verloren geht.
- Technisch: Datenbank Version 4 (neue Tabelle für den abgelegten Stand), Karten und Rubriken bleiben unverändert. Die frühere Meldung «X Änderungen seit dem letzten Backup» nach jeder Änderung entfällt in der Testversion zugunsten der Erinnerung nach Zeit.

## 0.4.1.0 (2026-12-14): Leiste unten wie in Zeit Butler

Art: Layout (zuerst nur in der Testversion)

- Die Funktionsleiste liegt jetzt unten: grosse Knöpfe (etwa 73 x 64, Abstand 14, Radius 18, blaue Symbole), vier nebeneinander. Auf der Startseite drei Funktionen plus Einstellungen, in einer Rubrik vier Funktionen.
- Neuer Knopf «Spalten» (2 oder 3, das Symbol zeigt die Zahl). Welche Knöpfe in die Leiste kommen, bestimmt Einstellungen → Knöpfe: die eingeschalteten, in der Reihenfolge Haus, Suche, Sortieren, Ansicht, Schrift, Hell/Dunkel, Spalten.
- Kacheln etwa 159 x 159 mit grösserem Seitenrand (40), kleine Karten mit demselben Rand. Kopfzeile mit «Wänus'» und kleinem Butler.
- Die Grössen sind aus einem Screenshot von Zeit Butler gemessen, nicht aus dessen Code (privates Repo), also Näherungswerte.
- «Neue Karte» sitzt über der Leiste.

## 0.4.0.0 (2026-12-14): Einstellungen und Funktionsleiste

Art: Funktion (zuerst nur in der Testversion)

- Neu: Einstellungen als Fenster (Knopf oben rechts). Das Reitermenü (Allgemein, Kacheln, Knöpfe, Backup, Info) lässt sich seitlich schieben, mit Pfeilen links und rechts.
- Allgemein: Darstellung (System, Hell, Dunkel), Schriftgrösse (klein bis sehr gross), Sortierung, Ansicht, Spalten. Ein Tippen auf den Wert schaltet weiter.
- Kacheln: Rubriken mit Farbpunkt, antippen ändert Name und Farbe, dazu «Neue Rubrik».
- Funktionsleiste unter dem Titel mit Suche (Lupe), Hell/Dunkel, Sortieren, Ansicht, Schriftgrösse und Haus. Jeder Knopf lässt sich unter Einstellungen → Knöpfe ein- und ausschalten.
- Sortieren mit einem Knopf, mehrmals tippen: Alphabet, zuletzt benutzt, frei. Bei «Frei» hältst du eine Karte 1 Sekunde und verschiebst sie. Die freie Reihenfolge gilt pro Rubrik.
- Ansicht mit einem Knopf: Liste oder kleine Karten im Kreditkartenformat (2 oder 3 Spalten). Antippen öffnet die Karte in normaler Grösse.
- Kacheln sind jetzt quadratisch, Knöpfe und Abstände wie in Max Butler. Die App ist höchstens 440 Pixel breit.
- Technisch: Karten haben «Platz» und «zuletzt geöffnet». Das Öffnen ändert den Änderungszeitpunkt nicht und löst weder Backup-Hinweis noch Abgleich aus. Backups aus älteren Versionen bleiben lesbar. Die Einstellungen gelten nur für dieses Gerät und stehen nicht im Backup.
- Die normale App zeigt weiter die einfache Liste, bis Wänu «übernehmen» sagt (gilt dann zusammen mit 0.3.0.0).

## 0.3.0.0 (2026-12-14): Rubriken und Kachel-Startseite

Art: Funktion (zuerst nur in der Testversion)

- Neu: Die Startseite zeigt Kacheln für Rubriken statt einer Liste aller Karten. Standardrubriken: «Einkaufen», «Kreditkarten», «ID und Pass». Weitere legst du selbst an.
- Eine Kachel antippen öffnet die Karten der Rubrik. Die Suche auf der Startseite durchsucht alle Karten und nennt die Rubrik.
- 2 oder 3 Spalten (Knopf oben rechts, wird gemerkt). Bei vielen Rubriken seitlich wischen, Punkte zeigen die Seite.
- Kachel 1 Sekunde halten: verschieben (innerhalb der Seite). Loslassen ohne Bewegung öffnet «Rubrik ändern»: Name, Farbe, löschen (nur wenn leer).
- Farbmischer (Farbton, Sättigung, Helligkeit) mit Vorschau, dazu acht feste Farben. Die Schrift auf der Kachel wird automatisch hell oder dunkel.
- Jede Karte liegt in genau einer Rubrik, im Formular wählbar. Bestehende Karten kommen in «Einkaufen». Karten, deren Rubrik fehlt, erscheinen auf der Kachel «Ohne Rubrik».
- Backup (Format 2) enthält die Rubriken, der Abgleich übernimmt sie wie die Karten (neuere Änderung gewinnt). Backups aus 0.2 bleiben lesbar.
- Die normale App zeigt weiter die einfache Liste, bis Wänu «übernehmen» sagt.

## 0.2.1.0 (2026-12-14): Nummer freiwillig

Art: Regeländerung

- Die Nummer ist keine Pflicht mehr. Karten ohne Strichcode und ohne Nummer (zum Beispiel Mitgliederkarten) lassen sich mit Name, Farbe und Notiz speichern.
- Ohne Nummer fallen Codetyp und Vorschau im Formular weg. In der Detailansicht steht stattdessen «Diese Karte hat keine Nummer und keinen Strichcode.»
- Mit Nummer prüft die App sie wie bisher (Prüfziffer, Länge).
- Kurzanleitung auf der Info-Seite angepasst. Alte Karten und alte Backups bleiben unverändert lesbar.

## 0.2.0.2 (2026-12-14): Kurzanleitung

Art: Text

- Neu auf der Info-Seite: Kurzanleitung für Android (installieren, Karte anlegen, zeigen, suchen, ändern, Backup) und der deutliche Hinweis, dass alle Daten nur im Handy liegen. Der Backup-Schritt erscheint nur, wo das Backup sichtbar ist.

## 0.2.0.1 (2026-12-14): Formular klarer

Art: Layout, Fehler

- Codetyp ist im Formular nur noch eine Textzeile («EAN-13 · automatisch erkannt») mit dem Knopf «Ändern». Die Auswahlliste erscheint erst danach. Vorher sah das Auswahlfeld wie ein Eingabefeld aus und klappte beim Tippen auf, obwohl man die Nummer eingeben wollte (Meldung von Wänu auf dem Handy).
- «Speichern» zeigt jetzt den Grund, wenn etwas fehlt: rote Meldung über den Knöpfen, rot umrandetes Feld, und die Seite springt zum ersten Feld, das nicht stimmt. Vorher passierte scheinbar nichts.
- Das Nummernfeld heisst jetzt «Nummer (die Zahl unter dem Strichcode)».

## 0.2.0.0 (2026-12-14): Verschlüsseltes Backup und Abgleich

Art: Funktion

- Neu: Backup als verschlüsselte Datei (`.kbk`) erstellen und einlesen. AES-256-GCM, Schlüssel aus dem Passwort (mindestens 10 Zeichen, nicht wiederherstellbar) per PBKDF2-SHA256 mit 600'000 Runden. Die Kopfdaten der Datei sind mitgeschützt.
- Neu: Abgleich Handy und Laptop über diese Datei. Pro Karte gewinnt die neuere Änderung, Löschungen werden mitübertragen. Vor dem Übernehmen zeigt die App, was sich ändert.
- Neu: Hinweis in der Liste, wenn es noch nie ein Backup gab oder Karten seit dem letzten Backup neu oder geändert sind. Die Info-Seite zeigt das letzte Backup.
- Speichern als Datei oder direkt teilen (wenn das Handy es unterstützt).
- Zuerst nur in der Testversion sichtbar (Schalter `BACKUP_SICHTBAR`).
- Datenbank: neue Tabelle für kleine Angaben (Version 2), die Karten bleiben unverändert.

## 0.1.0.0 (2026-12-13): Kundenkarten

Art: Funktion

- Gerüst als offlinefähige PWA (Svelte, TypeScript, Vite), Seite unter `/karten-butler/`, Testversion unter `/karten-butler/test/`.
- Kundenkarten anlegen, ansehen, ändern und löschen, mit Name, Nummer, Codetyp, Farbe und Notiz.
- Barcode wird aus Nummer und Codetyp neu gezeichnet: Code 128, EAN-13, EAN-8, UPC-A, Code 39, ITF, QR, Data Matrix, PDF417, Aztec. Der Codetyp wird anhand der Nummer vorgeschlagen, die Prüfziffer wird kontrolliert.
- Suche nach Name und Notiz (ohne Rücksicht auf Gross-/Kleinschreibung und Umlaute).
- Beim Anzeigen einer Karte bleibt der Bildschirm an (Wake Lock). Die Helligkeit lässt sich im Browser nicht steuern.
- Daten nur auf dem Gerät (IndexedDB). Löschen setzt nur einen Löschzeitpunkt, damit der Abgleich in 0.2.0.0 ohne Formatänderung möglich ist.
- Kein Backup in dieser Version. Backup und Abgleich folgen in 0.2.0.0.
- Symbol: Butler mit roter Kreditkarte.

## 0.0.0.1 (2026-12-13): Plan angepasst, Änderungsverlauf

Art: Text

- Catima-Import aus dem Plan gestrichen, Tresor wird 0.3.0.0.
- Regel ergänzt: echte Karten und Exporte nie in die Sitzung hochladen.
- `CHANGELOG.md` angelegt.

## 0.0.0.0 (2026-12-13): Projektstart, Regeln und Icon-Entwurf

Art: Funktion

- `CLAUDE.md` mit Entscheiden, Regeln und Plan.
- Icon-Entwurf C: Butler mit roter Kreditkarte (`design/butler-karte.svg`).
