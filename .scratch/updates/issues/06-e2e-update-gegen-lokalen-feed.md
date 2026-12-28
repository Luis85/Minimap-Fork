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
- [ ] Unter Windows lässt normales Beenden einen laufenden Agentenserver und die alte Installation bestehen. Ohne Agentenserver installiert NSIS beim Beenden die neue Fassung.
- [ ] Unter Windows genügt die laufende CLI `resources/bin/minimap.exe` aus dem installierten Paket allein für den Aufschub. Die App erkennt sie als laufendes Programm. Nach dem Beenden der App beantwortet die Test-Pipe die offene Anfrage der CLI und die alte Version ist weiterhin installiert.
- [ ] Unter Linux startet das aktualisierte AppImage selbstständig. Nach dem Ende der alten Fassung bleibt das neue Fenster im selben Profil bedienbar und zeigt die Zielversion.
- [ ] Nach einem Aufschub startet die alte Fassung im selben Profil. Erst eine erneute Prüfung am Feed gibt das zwischengespeicherte Paket frei. Die anschließende Installation und die Versionsanzeige gelingen im selben Durchlauf.
- [ ] Bricht die Verbindung während der Übertragung von Paketdaten ab, meldet die App den Fehler und bleibt auf der alten Version. Eine erneute Prüfung mit vollständiger Übertragung gelingt.

## Comments

Die Windows-Probe trennt zwei Aufrufe. Claude nutzt den stdio-Server der Hauptanwendung `Minimap.exe --minimap-mcp-server=minimap` gemäß `src/shared/cli-calls/minimap.ts`. Die Datei `resources/bin/minimap.exe` ist die CLI aus `scripts/package/minimap-cli-entry.mjs`. Der Test hält ihren Aufruf `core status --json` an einer eigenen Pipe offen. So läuft keine zweite Hauptanwendung wie bei `minimap serve`, die den Aufschub ebenfalls auslösen könnte.

- 2026-12-28, vom Solution Architekt am Umbau-Stand gegengelesen (app-builder-lib 27.0.0-alpha.17, electron-updater 7.0.0-alpha.17), nichts gebaut. Anlass ist der Fund zum NSIS-Installer in 03.

## Nach der Übergabe

- [ ] Eine noch erkennbare Ablehnung startet die bisherige Fassung mit ihrem Profil erneut. Unter Linux muss dies auch nach dem Aushängen des ursprünglichen AppImage funktionieren.
- [ ] Den Windows-Installer nach der Übergabe kontrolliert abbrechen. Installierte Version und tatsächlichen Neustart festhalten. Das bestehende Profil muss erhalten bleiben.
- [ ] Beim ersten Start der bisherigen Fassung erscheint genau einmal ein Hinweis mit Link zur Release-Seite. Weiteres Vorgehen in [08](08-abbruch-nach-installer-uebergabe.md).

Die Messwerte der echten Pakete stehen bis zum Lauf auf den CI-Rechnern aus.

- [ ] Bei laufendem Windows-Installer vor dem Austausch die bisherige Fassung öffnen. Profil und Versionshinweis prüfen. Der Test-Installer beendet sich anschließend kontrolliert.
- [ ] Am echten Windows-Fenster beim Beenden die Abmeldeanfrage während der Prozessmessung zustellen. Es darf keine Installation folgen. Den sichtbaren Wartehinweis und sein selbstständiges Schließen nachweisen. Nur das eigene Testfenster empfängt die Nachricht, der Rechner bleibt an.
- [ ] In den Details den Ausschnitt aus dem GitHub-Atom-Eintrag der Beta 9 als gerenderte Liste mit Hervorhebung und verlinktem Code prüfen.
