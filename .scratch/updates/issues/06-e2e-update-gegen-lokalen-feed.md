# 06: E2E: Update gegen einen lokalen Feed

**What to build:** Ein E2E-Test spielt den ganzen Ablauf gegen einen lokalen Feed mit zwei Versionen durch: prüfen, laden, Eintrag „Update bereit“, Neustart über die Rückfrage, neue Version läuft.

**Type:** task

**Blocked by:** 03, 05

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md); `tests/e2e/`, `.github/workflows/electron-e2e.yml`.

## Abnahmekriterien

- [ ] Ein lokaler Server liefert einen Feed (Generic-Provider) mit einer älteren und einer neueren Version; der Test läuft unter Windows und Linux (AppImage).
- [ ] Der Test prüft: Eintrag erst nach fertigem Download, Release-Notes in den Details, Installation über „Neu starten und aktualisieren“, danach meldet „Über Minimap“ die neue Version.
- [ ] Ein Feed mit falscher Prüfsumme führt zu „gescheitert“ und installiert nichts.
- [ ] Ein Build ohne Release-Kennung fragt den Feed nie an.
- [ ] Der macOS-Weg (nur Hinweis) ist mindestens als Unit- oder Komponententest abgedeckt.
- [ ] Windows: Update mit einer laufenden Claude-Session, die den Server `minimap` nutzt; das Ergebnis entspricht der Entscheidung in 03.

## Comments

- 2026-12-28, vom Solution Architekt am Umbau-Stand gegengelesen (app-builder-lib 27.0.0-alpha.17, electron-updater 7.0.0-alpha.17), nichts gebaut. Anlass ist der Fund zum NSIS-Installer in 03.
