# 07: Prüfung mit einem echten GitHub-Release

**What to build:** Von Hand prüfen, dass eine installierte Version sich über ein echtes GitHub-Release aktualisiert (Windows, Linux) bzw. darauf hinweist (macOS).

**Type:** review

**Blocked by:** 04, 05, 06, release-workflow/04

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md); [release/02](../../release/issues/02-pakete-veroeffentlichen.md).

## Abnahmekriterien

- [ ] Mit zwei Releases aus dem Release-Workflow (Entwurf veröffentlicht, oder ein Test-Repository): Windows installiert per Benutzer ohne UAC-Abfrage und aktualisiert sich beim Beenden und über „Neu starten und aktualisieren“.
- [ ] Linux: das AppImage aktualisiert sich; in einem Ordner ohne Schreibrecht nur Hinweis.
- [ ] macOS: Hinweis mit Download-Link, kein Versuch zu installieren.
- [ ] Laufende Sessions laufen nach dem Neustart weiter und erscheinen wieder; die Rückfrage nannte sie vorher.
- [ ] Vorabversionen erscheinen nur mit dem Häkchen.
- [ ] Windows: Update mit einer laufenden Claude-Session, die den Server `minimap` nutzt; das Ergebnis entspricht der Entscheidung in 03.

## Comments

- 2026-12-28, vom Solution Architekt am Umbau-Stand gegengelesen (app-builder-lib 27.0.0-alpha.17, electron-updater 7.0.0-alpha.17), nichts gebaut. Anlass ist der Fund zum NSIS-Installer in 03.
- 30.12.2026, Entscheidung des Nutzers: nicht in 0.1.0. Ein echtes Update lässt sich erst mit dem zweiten Release prüfen.

### Vorbereitung am 29.12.2026

[Prüfanleitung für zwei Vorabversionen](../../../docs/howto/update-testfeed.md) und [separater Patch für den Testfeed](../testfeed.patch). Der Patch gehört ausschließlich auf den freigegebenen Teststand. Die Produktionskonfiguration bleibt unverändert. Ziel, Änderungen in main und Veröffentlichungen sind noch nicht freigegeben. Alle Abnahmekriterien für echte Releases bleiben offen.

### Zurückgestellt am 29.12.2026

Der Test mit zwei veröffentlichten Vorabversionen ruht. Der echte GitHub-Feed bleibt ungeprüft und alle Abnahmekriterien bleiben offen. Belegt sind die [Paketproben gegen den lokalen Feed](https://github.com/Luis85/Minimap-Fork/actions/runs/52440075292) unter Windows und Linux. Der vorbereitete Patch bleibt ungenutzt. Der Hauptbranch des Forks bleibt unverändert. Vor einer Wiederaufnahme ist ein separates Test-Repository zu klären.
