# 06: E2E: Update gegen einen lokalen Feed

**What to build:** Ein E2E-Test spielt den ganzen Ablauf gegen einen lokalen Feed mit zwei Versionen durch: prüfen, laden, Eintrag „Update bereit“, Neustart über die Rückfrage, neue Version läuft.

**Type:** task

**Blocked by:** 03, 05

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md); `tests/e2e/`, `.github/workflows/electron-e2e.yml`.

## Abnahmekriterien

- [x] Ein lokaler Server liefert einen Feed (Generic-Provider) mit einer älteren und einer neueren Version; der Test läuft unter Windows und Linux (AppImage).
- [x] Der Test prüft: Eintrag erst nach fertigem Download, Release-Notes in den Details, Installation über „Neu starten und aktualisieren“, danach meldet „Über Minimap“ die neue Version.
- [x] Ein Feed mit falscher Prüfsumme führt zu „gescheitert“ und installiert nichts.
- [x] Ein Build ohne Release-Kennung fragt den Feed nie an.
- [x] Der macOS-Weg (nur Hinweis) ist mindestens als Unit- oder Komponententest abgedeckt.
- [x] Windows: Update mit einer laufenden Claude-Session, die den Server `minimap` nutzt; das Ergebnis entspricht der Entscheidung in 03.
- [x] Unter Windows lässt normales Beenden einen laufenden Agentenserver und die alte Installation bestehen. Ohne Agentenserver installiert NSIS beim Beenden die neue Fassung.
- [x] Unter Windows genügt die laufende CLI `resources/bin/minimap.exe` aus dem installierten Paket allein für den Aufschub. Die App erkennt sie als laufendes Programm. Nach dem Beenden der App beantwortet die Test-Pipe die offene Anfrage der CLI und die alte Version ist weiterhin installiert.
- [x] Unter Linux startet das aktualisierte AppImage selbstständig. Nach dem Ende der alten Fassung bleibt das neue Fenster im selben Profil bedienbar und zeigt die Zielversion.
- [x] Nach einem Aufschub startet die alte Fassung im selben Profil. Erst eine erneute Prüfung am Feed gibt das zwischengespeicherte Paket frei. Die anschließende Installation und die Versionsanzeige gelingen im selben Durchlauf.
- [x] Bricht die Verbindung während der Übertragung von Paketdaten ab, meldet die App den Fehler und bleibt auf der alten Version. Eine erneute Prüfung mit vollständiger Übertragung gelingt.

## Comments

Die Windows-Probe trennt zwei Aufrufe. Claude nutzt den stdio-Server der Hauptanwendung `Minimap.exe --minimap-mcp-server=minimap` gemäß `src/shared/cli-calls/minimap.ts`. Die Datei `resources/bin/minimap.exe` ist die CLI aus `scripts/package/minimap-cli-entry.mjs`. Der Test hält ihren Aufruf `core status --json` an einer eigenen Pipe offen. So läuft keine zweite Hauptanwendung wie bei `minimap serve`, die den Aufschub ebenfalls auslösen könnte.

- 2026-12-28, vom Solution Architekt am Umbau-Stand gegengelesen (app-builder-lib 27.0.0-alpha.17, electron-updater 7.0.0-alpha.17), nichts gebaut. Anlass ist der Fund zum NSIS-Installer in 03.

## Nach der Übergabe

- [x] Eine noch erkennbare Ablehnung startet die bisherige Fassung mit ihrem Profil erneut. Unter Linux muss dies auch nach dem Aushängen des ursprünglichen AppImage funktionieren.
- [x] Den Windows-Installer nach der Übergabe kontrolliert abbrechen. Installierte Version und tatsächlichen Neustart festhalten. Das bestehende Profil muss erhalten bleiben.
- [x] Beim ersten Start der bisherigen Fassung erscheint genau einmal ein Hinweis mit Link zur Release-Seite. Weiteres Vorgehen in [08](08-abbruch-nach-installer-uebergabe.md).

- [x] Bei laufendem Windows-Installer vor dem Austausch die bisherige Fassung öffnen. Profil und Versionshinweis prüfen. Der Test-Installer beendet sich anschließend kontrolliert.
- [x] Am echten Windows-Fenster beim Beenden die Abmeldeanfrage während der Prozessmessung zustellen. Es darf keine Installation folgen. Den sichtbaren Wartehinweis und sein selbstständiges Schließen nachweisen. Nur das eigene Testfenster empfängt die Nachricht, der Rechner bleibt an.
- [x] In den Details den Ausschnitt aus dem GitHub-Atom-Eintrag der Beta 9 als gerenderte Liste mit Hervorhebung und verlinktem Code prüfen.
- [x] Unter Linux in den abgesicherten Start wechseln und wieder zurück. Alle drei Prozesse müssen dieselbe AppImage-Datei starten und denselben gespeicherten Profilwert lesen.
- [x] Die Installation beim normalen Beenden unter Linux mit anschließendem Start des neuen AppImage prüfen.

### Stand der Messung am 28.12.2026

Im Fork-Lauf 52378707218 auf dem Stand von `cc055bbff6` baute Linux die Pakete. Der lokale Bau stellte keine Anfrage, die Release-Fassung fand und lud das Update und wies das nachträglich entfernte Paket ab. Bis zum Ende der dreiminütigen Wartezeit meldete sich keine neue Instanz. Unter Windows fehlte schon vor dem Installieren der Registry-Zweig für die Deinstallation.

Die Probe liest einen zuvor gespeicherten Wert im vorgegebenen Testprofil. Ob die App selbst das richtige Standardprofil wählt, bleibt offen. Der Windows-Test der Stufe `real` prüft den nativen Wartehinweis und die Abmeldeanfrage während der Messung mit einem ersetzten Installer. Eine echte Abmeldung während der Installation bleibt offen. Der frühe Start während des Wartens des Installers prüft nur die Zeit vor dem Austausch. Ein Abbruch danach gehört zu 08. Die HTML-Notizen stammen aus dem veröffentlichten Atom-Eintrag, den echten GitHub-Anbieter prüft erst 07.

Der Paketlauf prüft den Neustart mit Rückfrage nur unter Windows. Dort meldet der nachgebildete Claude eine beschäftigte Hintergrund-Session. Unter Linux läuft keine Session. Dort muss das AppImage ohne Rückfrage neu starten.

Die erste Leerzeile vor der MCP-Antwort unter Windows stammt aus [Electron 45.7.0, BasicStartupComplete](https://github.com/electron/electron/blob/v45.7.0/shell/app/electron_main_delegate.cc#L183-L186). Sie entsteht vor jedem App-Code. Minimap kann sie im MCP-Einstieg nicht unterdrücken. Die Windows-Paketprobe lässt genau diese erste Leerzeile zu. Strengere Clients können daran scheitern.

### Wiederholung am 29.12.2026

[GitHub Actions 52432507857](https://github.com/Luis85/Minimap-Fork/actions/runs/52432507857) auf `1547c7cfc4` bestand unter Windows und Linux mit lokalem Feed und echten Paketen. Beide Installationen erreichten nach falscher Prüfsumme und unterbrochener Übertragung die Zielversion. Nach Ablehnung kehrte die alte Version zurück. Der kontrollierte Windows-Abbruch vor dem Austausch ließ die alte Version installiert. Erst der manuelle Start zeigte den einmaligen Hinweis.

Unter Windows wurde bei der ausdrücklichen Installation mit dem nachgebildeten Claude und dem echten MCP-Server gewarnt. Beim normalen Beenden bewirkten CLI und Server einzeln den Aufschub. Nach erneuter Prüfung mit sichtbarer Terminalausgabe installierte NSIS beim Beenden die neue Version. Der Windows-Lauf der Stufe `real` bestand mit 33 von 33 Tests einschließlich Abmeldeanfrage und Wartehinweis. Unter Linux gelangen der abgesicherte Start und der Rückweg, der automatische Neustart nach verzögertem Beenden und die Installation beim normalen Beenden.

Der Hinweis auf macOS ist durch `tests/unit/main/adapters/electron-updater/client.test.ts` abgedeckt. Es gab keinen macOS-Paketlauf. Die Einschränkungen zum Testprofil, zur Abmeldung und zum echten GitHub-Feed gelten weiter.

[Die erneuten Paketproben auf `7768bb53dc`](https://github.com/Luis85/Minimap-Fork/actions/runs/52440075292) bestanden unter Windows und Linux einschließlich der [Wiederherstellung beschädigter Installationen](08-abbruch-nach-installer-uebergabe.md).
