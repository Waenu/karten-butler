# Karten Butler

Eigene Karten-App als Ersatz für Catima. Besitzer: Wänu (Silvan). Sprache: Hochdeutsch mit «ss» (Schweizer Rechtschreibung), nie mit dem Zeichen für scharfes S. Wänu ist technisch versiert (Servicetechniker, Elektrotechnik), lebt in der Schweiz (CHF, Schweizer Verhältnisse), nutzt Windows 11 und ein Android-Handy.

## Ziel

Offlinefähige Web-App (PWA) für das Handy mit allen Karten: Kundenkarten (Cumulus usw.) und später ein verschlüsselter Tresor für Mastercard und ID-Kopie. Abgleich mit dem Laptop per Datei. Keine Cloud, kein Server.

## Entscheide (Stand 2026-12-13)

1. PWA, offline, nur lokal. Das Repo ist öffentlich, weil es **keine Daten** enthält.
2. Kundenkarten: Nummer und Codetyp speichern, der Barcode wird neu gezeichnet (scannt besser als ein Foto). Kein Passwortschutz, damit es an der Kasse schnell geht. Beim Anzeigen bleibt der Bildschirm an (Wake Lock). Die Helligkeit kann eine Web-App nicht steuern, das stellt Wänu am Handy selbst ein.
3. Sensible Karten (Mastercard, ID-Kopie): eigener Tresor, mit Passwort verschlüsselt (WebCrypto, AES-GCM, Schlüsselableitung aus langem Passwort). Entsperren per Fingerabdruck oder PIN nur als Komfort. Eine PIN allein ist als Schlüssel nicht sicher.
4. **CVC:** Am 2026-12-13 hiess es «wird nicht gespeichert». **Geändert am 2026-12-25 (Wänu: «cvc benötige ich ja wenn ich bezahlen will, ist ja nur mit PW sichtbar»):** Der CVC wird gespeichert, aber nur verschlüsselt im Tresor (Bankkarte ist immer gesperrt), nie im Klartext, nie im Repo.
5. Backup und Laptop-Abgleich: vollständig verschlüsselte Datei, Export und Import, Zusammenführen pro Karte (neuere Änderung gewinnt). Das Backup ist Pflicht, weil der Browser-Speicher gelöscht werden kann.
6. Umfang: etwa 50 Kundenkarten.
7. Icon: der Butler aus Max Butler (`src/components/Butler.svelte` im Repo Waenu/max-butler), statt der Haube eine rote Kreditkarte auf dem Tablett. Gewählt ist Entwurf C (grosse, schräge Karte mit Glanz), Quelle `design/butler-karte.svg`. Für das App-Symbol braucht es eine quadratische Fassung, die Wänu vorher als Bild sieht.

## Regeln (gelten immer)

- **Keine Daten im Repo.** Keine Karten, Nummern, Passwörter, Zugangscodes, IBAN, Zahlungsdaten, Backup-Dateien, auch nicht verschlüsselt. Testdaten nur erfunden. Das Repo ist öffentlich und die Git-Historie behält alles dauerhaft.
- **Echte Karten, Exporte, Fotos von Karten oder Ausweisen nie in die Cloud-Sitzung hochladen und nie lesen.** Zum Prüfen von Formaten nur erfundene Testdaten. Wänu hat am 2026-12-13 einen echten Catima-Export hochgeladen, er wurde danach gelöscht.
- **Push:** Seit 2026-12-24 («pushe voran in die test App ohne Nachfrage») pusht Claude fertige, getestete Versionen selbst, solange die neue Funktion hinter dem Schalter in `variante.ts` bleibt (nur Testversion). «Übernehmen» (Schalter auf `true`, also in die normale App) und Löschen brauchen weiterhin Wänus ausdrückliches Ja. Vorher `git pull --rebase`, nachher prüfen, dass die Version auf `origin/main` liegt. Nie etwas löschen, ohne zu fragen.
- **Nachfragen vor dem Bauen**, wenn etwas unklar ist (Bildschirm, Verhalten, Screenshot). Icons und Zeichnungen zuerst als Bild zeigen und seine Wahl abwarten.
- **Versionsschema x.y.z.w:** 1. Stelle Hauptversion, ändert nur auf Wänus Entscheid (die fertige App ist 1.0.0.0). 2. Stelle neue Funktion. 3. Stelle funktionelle Änderung oder Regeländerung. 4. Stelle Layout, Text oder Fehlerkorrektur. Eine höhere Stelle setzt die tieferen auf 0. Start bei 0.1.0.0.
- **Historie wie beim Tschentomat** (`waenu/tschent-o-mat-180264`): Commit-Text `x.y.z.w: Titel`, Eintrag in `CHANGELOG.md` (neueste oben: Version, Datum JJJJ-MM-TT, Titel, Art, Punkte), Git-Tag `vX.Y.Z.W`. Tags lassen sich von der Cloud-Umgebung bei Max Butler nicht setzen. Dann setzt Wänu sie über GitHub «Releases». Für dieses Repo noch nicht geprüft.
- **Neue Funktionen zuerst in der Testversion** unter `/test/` zeigen (wie Max Butler: Schalter, Bau mit `VITE_TEST=1`), erst nach Wänus «übernehmen» auf die Hauptseite.
- **Am Ende jeder Antwort:** welche Version wo aktuell ist (live, Testversion, lokal) und was getestet wurde und was nicht.
- Antworten detailliert und direkt. Antwort zuerst, dann Begründung. Unsicheres und Vermutungen kennzeichnen. Bei GitHub-Schritten, die Wänu selbst macht: nummerierte Schritt-für-Schritt-Anleitung mit genauen Klickwegen.

## Plan

| Version | Inhalt |
|---|---|
| 0.1.0.0 | Gerüst (PWA offline), Kundenkarten anlegen, bearbeiten, löschen, Suche, Barcode zeichnen, Icon (fertig) |
| 0.2.0.0 | Verschlüsseltes Backup, Export und Import, Abgleich mit dem Laptop (fertig, zuerst nur in der Testversion) |
| 0.2.1.0 | Nummer freiwillig (Karten ohne Strichcode) |
| 0.3.0.0 | Rubriken und Kachel-Startseite (wie Max Butler): Rubriken selbst anlegen, 2 oder 3 Spalten, Seiten mit Wischen und Punkten, Kacheln verschieben und umbenennen, Farbmischer. Startrubriken «Einkaufen», «Kreditkarten», «ID und Pass» |
| 0.4.0.0 | Einstellungen als Fenster mit schiebbarem Reitermenü (Allgemein, Kacheln, Knöpfe, Backup, Info), Funktionsleiste (Suche, Hell/Dunkel, Sortieren, Ansicht, Schriftgrösse, Haus), jeder Knopf schaltbar. Sortierknopf: Alphabet, zuletzt benutzt, frei (pro Rubrik verschiebbar). Ansichtsknopf: Liste oder kleine Karten. Kacheln und Knöpfe in Max-Butler-Grösse (fertig, zuerst nur in der Testversion) |
| 0.4.1.0 | Leiste unten (vier grosse Knöpfe, Spalten-Knopf), Kacheln mit grösserem Rand, Grössen aus einem Zeit-Butler-Screenshot geschätzt (fertig, Testversion) |
| 0.5.0.0 | Backup-Erinnerung nach Zeit (bei Änderungen; Vorgabe ab 0.6.0.0 30 Tage), Wiederherstellen-Knopf in den Einstellungen, Warnung vor Abgleichen mit vielen Löschungen, abgelegter Stand zum Zurückholen (fertig, Testversion) |
| 0.6.0.0 | Knopf «In Drive sichern» (Backup-Hub, nur auf Knopfdruck, Passwort wie bisher), Erinnerung monatlich (fertig, Testversion) |
| 0.6.0.1 | Layout wie in Zeit Butler (Werte aus dessen Quelltext: Farben, Knöpfe mit Goldrand, Kacheln, Leiste, Fenster; fertig, Testversion). Max Butler und Tschentomat folgen später |
| 0.7.0.0 | Meine Farben: selbst gemischte Kachelfarben merken (bis 12), im Backup (Format 3) (fertig, Testversion) |
| 0.8.0.0 | Startseite wie Zeit Butler: Kacheln auf Seiten ohne Scrollen (Rest nach rechts), Leiste mit acht Plätzen, Knöpfe verschiebbar mit Lücken, Leiste oben oder unten, kein Spruch, keine Kachel «Neue Rubrik», Einstellungen-Knopf nur auf Wunsch, sonst in der Rubrik oben rechts (fertig, Testversion) |
| 0.9.0.0 | Einstellungen wie Zeit Butler (Übersicht der Bereiche, Reiter, Zeilen «Bezeichnung links, Knopf rechts», Suche, «‹ Alle Bereiche»; fertig, Testversion) |
| 0.10.0.0 | Fotos Vorder- und Rückseite für alle Karten (verkleinert, nur auf dem Handy und in der Sicherungsdatei, nie im Hub, Schema 4; fertig, Testversion) |
| 0.11.0.0 | Namensfeld in den Einstellungen und Startoption (App öffnet mit Kacheln, allen Karten oder einer Rubrik; fertig, Testversion) |
| 0.11.1.0 | Kamera mit mehreren Aufnahmen, Galerie (fertig, Testversion) |
| 0.12.0.0 | Kartenfotos im Bankkartenformat: Ablage, Ziehen, Foto-Editor mit Zoom und Drehung in 1-Schritten (fertig, Testversion). Offen: Anzeige in Originalgrösse im Querformat |
| 0.12.1.0 | Karte automatisch einpassen, Trapezkorrektur (fertig) |
| 0.13.0.0 | Schriftgrösse in Prozent mit Vorschau, Reiter «Startseite» mit Haus-Schaltern; **alle Funktionen in die normale App übernommen** (Wänu, 2026-12-24) |
| 0.14.0.0 | Passwort-Hinweis für die Sicherung (Dateikopf und Gerät; fertig, in der normalen App) |
| 0.14.1.0 | Passwortfeld mit Auge und kurzer Anzeige jedes Buchstabens (fertig, in der normalen App) |
| 0.15.0.0 | Strichcode mit der Kamera scannen (BarcodeDetector, sonst ZXing; fertig, in der normalen App) |
| 0.16.0.0 | Sperre pro Karte (Schalter), ein gemeinsames Passwort, Name bleibt in der Liste sichtbar, Tresor bleibt 2 Minuten im Hintergrund offen, Sicherung Format 5. Fingerabdruck-Test (PRF) unter Einstellungen → Info (fertig, nur Testversion). Fingerabdruck-Entsperren erst nach Wänus Testergebnis. Mastercard ohne CVC, ID-Kopie |
| 0.17.0.0 | Kartenfotos in echter Grösse mit Eichschieber (fertig, normale App) |
| 0.18.0.0 | Drive-Hub-Knopf und Abschnitt entfernt, Hub-Daten werden vom Gerät gelöscht (fertig, normale App) |
| 0.19.0.0 | Kartenart Bankkarte (Nummer, Name, Bank, Debit/Kredit mit i-Button, Ablauf, CVC, IBAN, Kartenservice, immer gesperrt) und Führerausweis (Kategorien mit i-Button), Pfeilknöpfe im Foto-Editor, Sicherung Format 6 (fertig, nur Testversion). Offen: Auto-Einpassung verbessern (Beispielbild nötig) |
| 0.20.0.0 | Tresor mit der Handy-Sperre entsperren (Komfort, kein echter Schlüssel, da PRF auf Wänus Handy fehlt: Samsung Internet und Chrome getestet 2026-12-25; fertig, nur Testversion) |
| 0.21.0.0 | Alles aus der Testversion übernommen (Sperre pro Karte, Handy-Sperre, Bankkarte, Führerausweis, Pfeile; Wänu 2026-12-25 «übernimm»), Kamera in voller Auflösung mit Autofokus, Foto-Editor mit i-Knöpfen (fertig, normale App) |
| 0.22.0.0 | Sortierung «Häufig» mit Aufrufzähler (fertig, Testversion) |
| 0.23.0.0 | Miniatur-Ansicht der Rubrik: zwei Karten pro Zeile, Kartenname als Titel mit Umbruch, gesperrte Karten als unscharfe Fläche (fertig, Testversion; ab 0.23.1.0 die Vorgabe beim Öffnen einer Rubrik). Noch geplant (Wänu 2026-12-25): Seiten mit selbst vergebenem Titel und Zuordnung pro Karte (Entscheid A), Einzelansicht (Hochformat Vorderseite oben/Rückseite unten in voller Breite, Querformat volle Kartengrösse mit Wischen, weitere Seiten Strichcode und Notiz; als Option), Tippen auf gesperrte Karte öffnet Entsperr-Dialog |
| 0.24.0.0 | Verwischtes Vorschaubild gesperrter Karten (24 × 15 Punkte, unverschlüsselt, Sicherung Format 7 nur bei Bedarf), Sortierung «Alle Rubriken» (fertig, Testversion). Die Lupe gibt es schon (Einstellungen → Knöpfe → Suche) |
| 0.25.0.0 | Suchfeld wahlweise unten, ein Knopf mit vier Möglichkeiten (Feld oben, Feld unten, Lupe mit Feld oben, Lupe mit Feld unten; fertig, Testversion) |
| 0.26.0.0 | Häufig, Miniaturen, Alle Rubriken, Vorschaubild und Suche unten in die normale App übernommen (Wänu 2026-12-25), `ohneFotos()` entfernt (fertig, normale App) |
| 0.27.0.0 | Handy-Sperre automatisch: nach dem ersten Passwort anbieten, danach beim Öffnen sofort fragen (Passwort als Ausweg; fertig, Testversion). Noch geplant (Wänu 2026-12-25 «ja»): Reiter «Kacheln» wie Zeit Butler, Kartenvorlagen (Krankenkasse, ID, Führerausweis, Kreditkarte mit freiwilligem CVC, Shopping, Diverses mit eigenen Feldern, Schloss pro Feld in den Einstellungen), Einzelansicht und Seiten mit Titel. Screenshot-Sperre: nicht wichtig |
| 0.28.0.0 | Tasten-Rückmeldung: Aus, Vibration, Ton, Vibration + Ton, ein Knopf in Einstellungen → Allgemein (fertig, Testversion) |
| 0.29.0.0 | Reiter «Kacheln» wie Zeit Butler: Raster, Name, Sichtbar/Versteckt, Farbmischer inline, Neue Rubrik, Löschen; Sicherung Format 8 nur bei versteckter Rubrik (fertig, Testversion) |
| 0.30.0.0 | Reiter «Sicherheit» (Tresor und Handy-Sperre statt unter Info), kompakte Reiterleiste mit Rahmen am gewählten Reiter, Rahmenfarbe wählbar (fertig, Testversion). Noch offen (Wänu 2026-12-25): Schriftarten und Grösse pro Texttyp wählbar (Entwurf wartet auf Antworten) |
| 0.31.0.0 | Vorschau-Stufen gesperrter Karten, Handy-Sperre zuerst als Option, keine Rubrikwahl bei neuer Karte aus Rubrik, Kategorien zugeklappt (fertig, Testversion). Offen: Felder einzeln unlesbar (mit Kartenvorlagen) |
| 0.32.0.0 | Oberfläche im Max-Butler-Stil (Manrope und Fraunces, Kacheln mit passendem Symbol je Rubrikname, Einstellungen als Fenster von unten, Akzentfarbe frei wählbar; fertig, Testversion). Offen: Kachel-Symbol von Hand wählen, Schrift pro Texttyp, Art der Karte nach Rubrik (Wänu «beides weg») |
| 0.33.0.0 | Kartenart folgt der Rubrik (Name der Rubrik bestimmt Bankkarte, Führerausweis oder Karte; keine Art-Knöpfe und keine Rubrikwahl bei neuer Karte aus Rubrik; fertig, Testversion) |
| 0.33.1.0 | Querformat (drei Kachelspalten, Einstellungen mit mehr Platz), «Haus» heisst «Home» (fertig, Testversion) |
| 0.33.2.0 | Kachelnamen immer in einer Zeile, Schrift automatisch gemeinsam verkleinert (fertig, Testversion) |
| 0.34.0.0 | Schrift pro Texttyp (Kartenname, Nummer, Nebentext) mit drei Stufen (AAA) und Schriftarten, Sortier-Symbole ohne Text (Häufig in der Testversion weg), Reiter Startseite nach Allgemein, Knöpfe-Seite mit Symbol und Ein/Aus (fertig, Testversion). Noch offen (Wänu 2026-12-26): Knopfleiste in Rubriken verschiebbar mit zweiter Zeile, Suchfeld Aus, Reihenfolge der Reiter, Kachel-Symbol von Hand |
| 0.35.0.0 | Knopfleiste in Rubriken verschiebbar mit zweiter Reihe, Suchfeld «Aus», Reihenfolge der Reiter (▲▼), Kachel-Symbol von Hand wählbar (Sicherung Format 9 nur dann; fertig, Testversion) |
| 0.36.0.0 | Alles aus der Testversion in die normale App übernommen (Wänu 2026-12-26 «übernimm alles in die normale App»), «Häufig» weggelassen (fertig, normale App) |
| 0.36.1.0 | Namen nicht mehr mitten im Wort trennen (Schrift pro Kachel kleiner), Ansicht-Knopf zeigt das Ziel, Ansicht «Miniaturen» weggelassen (fertig, normale App) |
| 0.36.2.0 | Ansicht mit Name ausserhalb wieder eingeschaltet, drei Ansichten, Knopf zeigt die nächste (fertig, normale App) |
| 0.36.3.0 | AAA wirkt wieder bei langen Namen und bei 3 Spalten (Fehlerbehebung; fertig, normale App) |
| 0.37.0.0 | Zurück-Taste schliesst nur das oberste Fenster und fragt vor dem Verwerfen, ID und Pass mit Nummer, Kartentyp folgt der Rubrik (normale App). Papierkorb und «Alle Rubriken» raus aus dem Sortierknopf (Testversion, Übernehmen offen) |

0.17.0.0: Kartenfotos in echter Grösse mit Eichschieber (Wänu, 2026-12-25), übernommen 2026-12-25. **Wänu verzichtet auf das Sichern in Drive (Sicherheitsgründe, 2026-12-25): der Hub-Knopf ist entfernt, nichts mehr ans Hub senden.** Der Hub-Code (`src/lib/hub/`) ist am 2026-12-25 auf Wänus Ja gelöscht (0.21.0.1).

Entscheid 2026-12-24 (Wänu): Bedienung wie Zeit Butler (`BEDIENKONZEPT.md`, Nachbau-Paket), aber keine zweite Zeit-Butler-App. Kein Spruch unter den Kacheln. Keine Stufen «heller/satter». «Meine Farben» im Backup. Zwei Seiten auf der Startseite, kein Scrollen.

Entscheide vom 2026-12-14: Kachel = Rubrik (Kreditkarten, Einkaufen, ID und Pass …), selbst anlegbar, eine Karte gehört zu genau einer Rubrik. Sperre gilt pro Karte, nicht pro Rubrik. Funktionen lassen sich als Knöpfe auf den Startbildschirm legen. Max Butler (öffentlich, `Waenu/max-butler`) ist die Vorlage für Farbmischer, Ziehen, Einstellungen und Seiten. Zeit Butler ist privat und für mich nicht lesbar, Wänu hat mir am 2026-12-24 die Layout-Dateien gegeben (Ui, Sheet, Dlg, Tiles, MainActivity-Auszug, Palette, Fonts).

Wänu gibt seine Karten (etwa 10 bis 50) selbst von Hand ein, sobald 0.2.0.0 mit dem Backup läuft. Bis dahin bleibt Catima in Betrieb. Ein Catima-Import ist gestrichen (Entscheid Wänu, 2026-12-13). Er käme nur nachträglich dazu, wenn Wänu ihn später doch will, und dann nur mit einem Test-Export aus erfundenen Karten.

## Annahmen und offene Punkte

- Annahme: Technik wie Max Butler (Svelte, TypeScript, Vite, GitHub Pages). Nicht bestätigt, Wänu sagte «alles andere ist egal».
- Catima-Import: gestrichen. Falls er später kommt, ist das Exportformat ungeprüft (das ZIP ist AES-verschlüsselt, laut Dateinamen mit `catima.csv` und PNG-Bildern pro Karte).
- WebAuthn mit PRF liefert auf Wänus Handy keinen Schlüssel (Samsung Internet und Chrome getestet, 2026-12-25). Darum nur Komfort-Entsperren mit der Handy-Sperre (0.20.0.0), das Passwort bleibt der echte Schlüssel.
- Eine Screenshot-Sperre ist als PWA nicht machbar (nur native Apps).
- Ob der Abgleich später direkt per WLAN (WebRTC) laufen soll, ist offen. Zuerst Datei.

## Backup (Standard «Backup-Hub»), seit 0.18.0.0 in dieser App abgeschaltet
Früher konnte diese App ihr verschlüsseltes Backup ans gemeinsame Backup-Hub schicken (Standard v1, Repo Waenu/app-backup, docs/STANDARD.md). Der Hub-Schlüssel und die Adresse stehen nie im Code, im Repo, im Chat oder im Backup. Bei jeder Änderung des Datenformats die Schema-Nummer erhöhen und ältere Stände weiter lesen. Echte Karten, Exporte und Backups nie hochladen oder lesen. Vor dem Bauen nachfragen, wenn etwas unklar ist.
