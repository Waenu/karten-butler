# Karten Butler

Kundenkarten offline auf dem Handy (Web-App, PWA). Ersatz für Catima.

- Die Karten liegen nur im Browser auf dem jeweiligen Gerät. Es gibt keinen Server und keine Cloud.
- Dieses Repo ist öffentlich und enthält **nur Code, keine Daten**.
- Regeln, Entscheide und Plan stehen in [CLAUDE.md](CLAUDE.md), der Verlauf in [CHANGELOG.md](CHANGELOG.md).

## Entwickeln

```
npm install
npm run dev        # lokal starten
npm run check      # Typen prüfen, Tests, Bau
```

Die normale App liegt unter `/karten-butler/`, die Testversion unter `/karten-butler/test/` (eigene Datenbank, rotes Band).
