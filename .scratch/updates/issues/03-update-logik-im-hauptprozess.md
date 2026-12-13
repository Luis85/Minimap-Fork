# 03: Update-Logik im Hauptprozess

**What to build:** Der Hauptprozess prüft auf neue Releases, lädt sie im Hintergrund und hält den Update-Zustand; `electron-updater` steckt hinter einem Port, die Zustände sind eine reine Funktion.

**Type:** task

**Blocked by:** 02

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md) Entscheidungen 1–5, 7, 13–15; [ADR 0020](../../../docs/adr/0020-selbst-aktualisieren-mit-electron-updater.md); `docs/architecture.md` (Ports, Ergebnisse statt Ausnahmen).

## Abnahmekriterien

- [ ] Ein Port `Updater` mit Adapter für `electron-updater`; Bibliothek und ihre Typen bleiben im Adapter. Ergebnisse tragen einen `reason` aus einer geschlossenen Menge (offline, nicht erreichbar, begrenzt, Download unvollständig, Prüfsumme falsch …), keine Ausnahme.
- [ ] Die Zustände (aus, bereit zu prüfen, prüft, verfügbar, lädt, bereit zur Installation, nur Hinweis, gescheitert) und ihre Übergänge sind eine reine Funktion mit Unit-Tests.
- [ ] Geprüft wird beim Start und danach alle 6 Stunden, solange „Automatisch nach Updates suchen“ an ist (Vorgabe: an), und jederzeit von Hand. Vorabversionen nur mit „Vorabversionen einbeziehen“. Beide Werte stehen in `settings.json`, gelesen mit Valibot.
- [ ] Unter Windows und mit beschreibbarem AppImage lädt die App das Update im Hintergrund und installiert es beim nächsten normalen Beenden (`autoInstallOnAppQuit`). Sie startet nie von selbst neu.
- [ ] Unter macOS (ad hoc signiert) und mit einem AppImage in einem Ordner ohne Schreibrecht lädt sie nichts und meldet nur „Update verfügbar“ mit Version und Link zum Release.
- [ ] Eine automatische Prüfung, die scheitert, bleibt still; eine Prüfung von Hand meldet den Grund. Ein beschädigter Download wird verworfen. Alles steht im Protokoll der App.
- [ ] Ohne Kennung aus 02 ist der Updater aus und fragt GitHub nie an.
- [ ] Kein Überspringen einer Version, kein Downgrade.
- [ ] Der Zustand erreicht die Oberfläche über IPC; ein Fake des Ports unter `tests/fakes/`.

## Comments
