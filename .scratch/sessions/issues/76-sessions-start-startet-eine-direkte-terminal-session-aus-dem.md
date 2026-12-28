# 76: `sessions.start` startet eine direkte Terminal-Session aus dem Fenster; ohne Fenster `no-window`

**What to build:** Der fachliche Teil von `shell.startAgent` (Richtlinie des Ordners, Reservierung des Schreibers, Start mit dem ersten Prompt) wird der Weg von `sessions.start` für Anbieter mit direktem Start; die PTY hängt weiter an der Seite des Fensters.

**Type:** task

**Blocked by:** 73

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 92, 100, 117

**Anforderungen:** A2, A4, A11, A24

Rest der Gruppe SS1 der [Einordnung der Sessions](../../architecture/research/einordnung/b-sessions.md) und Empfehlung R3 der [Einordnung von Terminal und Shell](../../architecture/research/einordnung/b-terminal-shell.md): Von `shell.startAgent` wandert der fachliche Teil in `sessions.start`, der Eintrag selbst bleibt beim Fenster. Eine Terminal-Session eines Anbieters mit Hintergrunddienst (Claude Code, `strategy: 'background'`) hält der Dienst des Anbieters, nicht eine PTY des Fensters: Der Start ohne Aufsicht (`src/main/autopilot/start-ticket.ts`) bindet heute nur die Startsperre (`terminals.beginStart`) an eine Verbindung, im Lauf ohne Fenster an die lokale. Für sie gilt `no-window` hier nicht. Bei direktem Start ist die PTY der Agent selbst und hängt an der Seite: Codex startet als Shell mit `agent` (`parts.terminals.openShell(page, …)`), Gemini über einen `directCommand`, den der Kern für das rufende Fenster aufhebt, bis es anhängt. Nur für diesen Start gilt `no-window`. Der Zweig `handoff` von `startDirect` (Übergabe an einen direkten Anbieter) wandert mit; ihn ruft 86.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`; #358 ändert `src/main/sessions/` und die Wege des Starts.

## Abnahmekriterien

- [x] Für einen Anbieter mit direktem Start (`terminal.strategy: 'direct'`) geht `sessions.start` (73) den Weg, den heute `startDirect` in `src/main/ipc/routes/start-direct.ts` geht: Richtlinie des Ordners prüfen, Schreiber reservieren, mit dem ersten Prompt starten. Die Prüfungen stehen danach an einer Stelle, nicht in der Route.
  - Prüfung: standard · Test mit dem Fake-Anbieter: Eintrag im Register, Reservierung gehalten; die bestehenden Tests von `startDirect` laufen gegen den Handler · manual
- [x] Die Route `shell.startAgent` ruft diese Operation durch das Tor und hängt die PTY danach als Shell-Tab des Fensters an; der Vertragseintrag bleibt `window` (E117). Der Start über `newSession.start`, der einen `directCommand` liefert, geht denselben Weg. Für den Nutzer ändert sich nichts.
  - Prüfung: standard · Bestehende Tests von `shell.startAgent` laufen; die betroffenen E2E-Journeys · manual
- [x] Kommt der Aufruf nicht von einem Fenster, antwortet `sessions.start` für einen solchen Anbieter mit `no-window` (E117): Nichts startet, keine Reservierung und kein Eintrag bleibt. 79 hebt das auf.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster; Test mit `external` neben einem offenen Fenster · manual
- [x] Die Gründe sind eine geschlossene Menge: die heutigen (`no-environment`, `unavailable`, `permission-required`, `no-folder`) und `no-window`. Spricht die Richtlinie des Ordners oder das Konto gegen den Start, startet nichts.
  - Prüfung: standard · Test je Grund · manual
- [x] Scheitert der Start nach der Reservierung, gibt der Weg sie frei; während des Starts bis zur laufenden PTY hält nur ein Start den Ordner als Schreiber. Danach dürfen betreute Starts den Ordner gemäß ADR 0024 teilen.
  - Prüfung: critical · Test mit zwei gleichzeitigen Starts in denselben Ordner; Test mit Abbruch nach der Reservierung · manual

## Comments

### Prüfstand am 28.12.2026

- Die fachliche Prüfung der Shell-Route liegt in `src/main/sessions/direct-terminal.ts`. Nur `agent-api/gate.ts` prüft den Besitzer. `agent-api/window-context.ts` wählt für ihn die passende Fensterfunktion aus. `start-direct.test.ts` und `codex-terminal-systems.test.ts` prüfen Richtlinie, Reihenfolge und Aufruf des Programms.
- Die App-Suite [52272076918](https://github.com/Luis85/Minimap-Fork/actions/runs/52272076918) zum ersten Stand `7105d8fc23` lief unter Linux und Windows grün. Die Nacharbeit an der Übergabe braucht einen eigenen Lauf. macOS ist offen.
- `catalog-session-commands.test.ts` deckt den Aufruf ohne Fenster und den externen Aufrufer bei offenem Fenster ab. In beiden Fällen bleibt es bei `no-window`. Der spätere Start aus dem Kern gehört zu /79.
- `agent-operations-terminal.test.ts` und `new-session-worktree-gate.test.ts` prüfen die Ablehnungen und den tatsächlich angeforderten Arbeitsordner. Die Eingabe akzeptiert denselben Basis-Ref wie der Dialog mit bis zu 255 Zeichen.
- `new-session-direct.test.ts` prüft zwei konkurrierende Dialogstarts, einen automatischen Schreiber und den Abbruch während der Vorbereitung. `direct-reservation.test.ts` prüft das Ende mit dem Fensterbereich, das Neuladen und die Übernahme durch die PTY. Ein nicht abgeholter Befehl verfällt nach der bestehenden Wiederverbindungsfrist von 60 Sekunden. Während die reservierende Verbindung genau diese Session anhängt, ruht die Frist. Bei Ablehnung bleibt die Restzeit.
- Lokaler Lauf mit 96 bestandenen Tests in zehn Dateien, darunter die Dialog- und Reservierungsfälle. Die gesonderten Grenztests für Worktrees und die erneute App-Suite sind davon getrennt.
- Nachprüfung von `1dc1ee3269` mit 37 bestandenen Tests in fünf Dateien. `direct-workflow.test.ts` prüft den nächsten Workflow-Schritt, betreuten Start und Git mit Zustimmung bei laufender und ruhender Gemini-Session. Ab dem bestätigten PTY-Start endet die Leihe. Der äußere Schritt hält seinen eigenen Schreiber bis zum Abschluss. Die gewöhnliche Dialogreservierung bleibt an den Prozess gebunden.
- Vollständige Regelsuite auf `1dc1ee3269` mit 1.580 Fällen. 1.561 sofort bestanden. Der Aufbau der Terminalregel und sechs einzelne Tests überschritten feste Zeitlimits. Mit längeren Fristen im getrennten Prüfverzeichnis bestanden alle betroffenen Dateien einschließlich der Besitzerregel (19 und 145 Tests). Keine Regel und keine Frist im Lieferzweig geändert. Die fokussierte Typprüfung und Formatprüfung bestanden.
