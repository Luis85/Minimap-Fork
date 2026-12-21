# Ein Modul für alle CLI-Aufrufe

21. Dezember 2026 · Vorgeschlagen, nach den Antworten des Nutzers Q1–Q5 in der [Spec](../../.scratch/cli-aufrufe/spec.md). Die Nummern bis 0044 sind auf anderen Zweigen vergeben. Ergänzt [ADR 0007](0007-claude-einmal-ueber-die-login-shell-aufloesen.md) und [ADR 0028](0028-eigene-eintraege-in-projektdateien-von-agenten.md); [ADR 0029](0029-ollama-als-eigener-anbieter.md) bleibt unberührt. Ticket: [cli-aufrufe/01](../../.scratch/cli-aufrufe/issues/01-adr-ein-modul-fuer-alle-cli-aufrufe.md).

**Ausgangslage.** Minimap startet Claude Code, Codex, Antigravity (`agy`) und seine eigenen MCP-Prozesse auf 17 Wegen ([Inventar](../../.scratch/cli-aufrufe/research/inventar.md)). Jeder Anbieter baut Argumente und Umgebung selbst und startet selbst. Isolation und Umgebung unterscheiden sich von Weg zu Weg, `agy` wird zweimal verschieden gesucht, und der Nutzer sieht nicht, womit Minimap eine CLI startet. Er will das sehen, ändern und zurücksetzen können, und alle Aufrufe in einem Modul.

**Entscheidung.**

- **Ein Katalog.** Jeder Aufrufweg (`<anbieter>.<weg>`) steht einmal in `src/shared/cli-calls/`, mit jedem Eintrag (Flag, Codex-`-c`-Schlüssel, Wert in `--settings`, Umgebungsvariable, RPC-Parameter) und seiner Rolle: `protocol` (fest, Minimap bricht ohne), `policy` (einstellbar) oder `call` (je Aufruf gesetzt: Modell, Effort, Freigabemodus, Session-ID, Prompt).
- **Eine Zusammensetzung.** Eine reine Funktion setzt Vorgabe, Abweichungen des Nutzers und Werte je Aufruf zusammen. Start und Vorschau nehmen dieselbe; die Vorschau kürzt nur Tokens und zeigt Werte je Aufruf als Platzhalter.
- **Ein Port.** `AgentCli` (`src/main/ports/agent-cli.ts`) findet das Programm und startet über Pipes, einmal oder als Befehl für die PTY. `ClaudeProcess` und `HostPlatform.findClaude` gehen darin auf; der Rückfall über die Login-Shell nach ADR 0007 bleibt dahinter. Kein Adapter baut mehr Argumente, Umgebung oder Prompt; die Eingabe kommt fertig aus einem eigenen Prompt-Modul.
- **Einstellbar sind nur Richtlinienwerte**, app-weit je Anbieter und Weg, nur auf diesem Rechner, in `userData/cli-calls.json`, gelesen mit Valibot. Dazu Zusatzargumente je Weg und ein gewähltes Programm je Anbieter. Zurücksetzen je Wert, je Anbieter und für das Programm.
- **Nur aus dem Fenster.** Abweichungen, Zusatzargumente und Programmpfad setzt nur das Fenster; Erweiterungen, CLI `minimap` und Agenten-API nicht. Den Pfad liefert nur der Dateidialog.
- **Vorgabe ist das heutige Verhalten**, mit `--safe-mode` als Richtlinienwert, Vorgabe aus (Anweisung des Nutzers vom 21. Dezember 2026). Die Pflichtliste für `--help` folgt aus der wirksamen Zusammensetzung.
- **Gründe statt Ausnahmen:** `program-missing`, `program-incompatible`, `flag-locked`, `flag-unknown`, `value-invalid`, `path-unsupported`.

**Warum.** Ein Katalog macht jeden Aufruf sichtbar und prüfbar und hält Vorschau und Start gleich. Die Trennung in Protokoll und Richtlinie lässt den Nutzer Verhalten ändern, ohne dass Minimap bricht. Werte in Minimaps eigenen Nutzerdaten statt in den Dateien der Werkzeuge halten die Zurückhaltung aus ADR 0028.

**Verworfen.**

- **Alles frei einstellbar, auch Protokollflags:** ein falscher Wert bricht Chat oder Autopilot ohne klaren Grund.
- **Nur eine Übersicht ohne Einstellung:** erfüllt die Anforderung nicht.
- **Werte je Umgebung oder im Repository:** würde Isolation über ein geteiltes Repository lockern; app-weit reicht (Q1).
- **Abweichungen in `settings.json` der Werkzeuge:** widerspricht ADR 0028.
- **Ein Port je Anbieter wie heute:** hält die Unterschiede, die das Inventar zeigt.

**Folgen.**

- Die Migration hält jeden heutigen Aufruf genau, mit Tests auf die genauen Argumente. Angleichen von Umgebung und Isolation ist eine eigene Entscheidung ([cli-aufrufe/12](../../.scratch/cli-aufrufe/issues/12-grilling-wege-angleichen.md)).
- Der Nutzer kann Isolation lockern. Wo eine Änderung das tut, steht eine Zeile mit der Folge daneben.
- `claudeSafeMode` und der Pfad der Codex-Terminals ziehen nach `cli-calls.json`; das steht in `docs/breaking-changes.md`.
- `docs/architecture.md` und das Rezept [Einen Agentenanbieter ergänzen](../howto/agent-provider.md) nennen den Katalog als den einen Ort für einen neuen Anbieter.
