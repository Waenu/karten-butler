# Änderungsverlauf

Neueste Version oben.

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
