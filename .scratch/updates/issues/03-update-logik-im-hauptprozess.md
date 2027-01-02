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
- [ ] Lage nach der Zielarchitektur: Zustände und Übergänge rein in `src/shared/updates/`, Port `src/main/ports/updater.ts`, die Bibliothek nur in `src/main/adapters/electron-updater/`, Dienst mit Zeitplan in `src/main/updates/`, Zusammenbau in `src/main/app/`. Teil des Kerns, keine Erweiterung.
- [ ] `autoInstallEvent` steht auf „manual“; installiert wird als letzter Schritt des eigenen Beendens (Muster `extensions.relaunch`): vormerken, `quit().request()`, beim Abbruch vergessen. Beim Abmelden oder Herunterfahren nie. Tests belegen beides.
- [ ] Die zwei Häkchen stehen in `src/shared/setting-definitions/core.ts`.
- [ ] Ohne Fenster (`minimap serve`) prüft und installiert die App im ersten Release nicht.
- [ ] Windows: Beim Beenden installiert die App nur, wenn kein Prozess mehr aus dem Installationsordner läuft; sonst bleibt das Update bereit bis zum nächsten Beenden. Lässt sich das nicht feststellen, wartet sie. „Neu starten und aktualisieren“ nennt vorher, was endet (Entscheidung 19). Tests belegen alle drei Fälle.

- [ ] Nach einem Aufschub unter Windows zeigt die App beim nächsten Start bis zur erfolgreichen Feed-Prüfung „geladen, noch nicht geprüft“ und bietet die Prüfung an. Mit Automatik prüft sie beim Start, ohne erst auf Wunsch. Offline installiert sie nichts. Ist der Feed inzwischen weiter, gilt die neuere Version. Je ein Test für diese vier Fälle.

- [ ] Vor der ersten Prüfung ist `crossOriginHeaders` gesetzt. Bei einer Weiterleitung an einen anderen Host gibt die App keine eigenen HTTP-Kopfzeilen weiter.

## Comments

- 2026-12-28, vom Solution Architekt am Umbau-Stand gegengelesen (app-builder-lib 27.0.0-alpha.17, electron-updater 7.0.0-alpha.17), nichts gebaut. `autoInstallOnAppQuit` gibt es in Version 7 nicht mehr; das Kriterium oben meint das Verhalten. Entschieden vom Nutzer am selben Tag wie vorgeschlagen (Spezifikation, Entscheidung 19): Der NSIS-Installer beendet jeden Prozess aus dem Installationsordner (`allowOnlyOneInstallerInstance.nsh`), auch `resources/bin/minimap.exe` und `minimap-inbox.exe`, die Server laufender Agenten. Vorschlag: Beim Beenden nur installieren, wenn nichts mehr von dort läuft, sonst beim nächsten Beenden; „Neu starten und aktualisieren“ nennt vorher, was endet. Das schränkt Entscheidung 7 der Spezifikation ein.
