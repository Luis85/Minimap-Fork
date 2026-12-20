# Sandbox-Projekt: Entscheidungen

Ein **Sandbox-Projekt** ist ein Projekt, das Minimap auf Klick in einem eigenen Ordner anlegt, eingerichtet wie nach „Projekt einrichten …“, und beim Beenden der App wieder löscht. Es dient zum Ausprobieren von Minimap ohne echtes Projekt und dazu, Agenten gefahrlos Wegwerfarbeit machen zu lassen. Die Idee des Nutzers: „I can choose a sandbox project which gets build in a temp folder and gets deleted on app close.“

Grilling am 2026-12-20 (Sitzung sandbox-projekt). Entscheidungen in [ADR 0039](../../../docs/adr/0039-sandbox-projekte-im-eigenen-ordner.md), Begriffe in `GLOSSARY.md` (**Sandbox-Projekt**, **Sandbox-Ordner**, **Verwaist**). Verwandt: „Beispielprojekt“ (11.2) in [setup-onboarding](../../setup-onboarding/spec.md), Einrichtung in `src/main/setup/`, Beenden in `src/main/quit/` und `src/main/app/quit-flow.ts`.

## Entscheidungen

1. **Zweck.** Zuerst Ausprobieren von Minimap ohne echtes Projekt und gefahrloses Experimentieren von Agenten. Vorführen und Lernen kommen über den Inhalt (7), nicht als eigener Modus.
2. **Inhalt, Schnitt 1.** Die Vorlage der Einrichtung: was „Projekt einrichten …“ schreibt (`src/shared/setup/content/`, mit dem Feature „Erste Schritte“), dazu `ENVIRONMENT.md` ([ADR 0038](../../../docs/adr/), vorgeschlagen, auf PR #275) und `git init` mit einem ersten Commit, damit Worktrees gehen. Sprache: die der App.
3. **Inhalt, später.** Schnitt 2: ein Beispielprojekt mit Tickets, die das Board füllen, und ein Dialog mit der Wahl des Inhalts. Eine Kopie oder ein Klon eines echten Projekts kommt später oder nie: Sie trüge Geheimnisse und `.env` in einen Ordner, der gelöscht wird.
4. **Ort.** Nicht der Temp-Ordner des Systems: macOS räumt `$TMPDIR` nach etwa drei Tagen ohne Zugriff, Windows mit der Speicheroptimierung, Linux `/tmp` beim Neustart; eine Sandbox, die über Tage offen ist, verlöre Dateien unter einer laufenden Session. Stattdessen der **Sandbox-Ordner** von Minimap, lokal und je Profil: Windows `%LOCALAPPDATA%\Minimap\Sandboxes\`, macOS `~/Library/Application Support/Minimap/Sandboxes/`, Linux `~/.local/share/minimap/sandboxes/` (ein Entwicklungsprofil hat seinen eigenen). Ordnername `sandbox-<6 Zeichen>`, angezeigter Name „Sandbox · <Datum> <Uhrzeit>“. Die Markierung `.minimap/sandbox.json` (Fassung, Kennung, angelegt, Profil) sagt, dass es eine Sandbox ist; gelesen mit Valibot. Gelöscht wird nur, was im Sandbox-Ordner liegt und die Markierung trägt.
5. **Wort.** „Sandbox-Projekt“ / „Sandbox project“; der Chip heißt „Sandbox“. Getrennt vom **Sandbox-Modus** von Codex (Rechte eines Agenten), der in den Einstellungen der Anbieter „Sandbox“ heißt.
6. **Mehrere.** Beliebig viele gleichzeitig, je ein Ordner; ein Fenster zeigt weiter genau einen. Keine Obergrenze in Schnitt 1.
7. **Daten der Anbieter.** Claude Code hält je Pfad Transkripte (`~/.claude/projects/<Pfad>/`) und in `~/.claude.json` Vertrauen, erlaubte Werkzeuge und MCP-Freigaben; Codex Sitzungen unter `~/.codex/sessions/` und Vertrauen unter `[projects."…"]` in `config.toml`. Minimap lässt all das unberührt ([ADR 0028](../../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md)): kein Schreiben, kein Löschen. Jede neue Sandbox zeigt darum die Frage des Agenten nach dem Vertrauen und hinterlässt einen Eintrag. Das steht in der Doku (`docs/`), nicht in der Oberfläche.
8. **Beenden.** Gelöscht wird beim Beenden der App, nicht beim Schließen des Fensters (das legt in den Tray, ADR 0025). Ohne Änderungen und ohne laufende Session löscht Minimap ohne Frage. Sonst fragt die Rückfrage beim Beenden mit einer Zeile je solcher Sandbox, ihren Zustandswörtern („3 Änderungen“, „1 Session läuft“) und der Wahl **Löschen** (vorgewählt; mit laufender Session „Stoppen und löschen“) oder **Behalten …**; dazu **Abbrechen** und **Beenden**. Minimap stoppt vor dem Löschen nur Sessions, die es selbst gestartet hat. Schreibt ein Prozess außerhalb von Minimap darin (etwa `claude` im eigenen Terminal), bleibt die Sandbox ohne Wahl stehen („Bleibt“) und heißt beim nächsten Start „Nicht gelöscht“.
9. **Änderungen.** Ein Commit nach dem ersten Commit von Minimap, eine nicht committete Änderung oder ein Worktree der Sandbox. Sessions allein zählen nicht.
10. **Behalten.** „Behalten …“ fragt nach einem Ort, verschiebt die Sandbox dorthin, entfernt die Markierung und nimmt den Ordner als gewöhnlichen in „Zuletzt geöffnet“ auf. Kein Export als ZIP. Der Verlauf der Sessions zieht nicht mit, denn die Anbieter führen ihn unter dem alten Pfad.
11. **Nach einem Absturz.** Beim Start sucht Minimap im Sandbox-Ordner nach Sandboxes, die keine laufende Instanz hält. Unveränderte löscht es still; geänderte stehen auf der Startseite als **Verwaist** mit „Behalten …“ und „Löschen“; „Löschen“ fragt nach. Nie ohne Frage gelöscht, was Änderungen hat.
12. **Worktrees und Löschen.** Worktrees einer Sandbox liegen nach der Vorgabe daneben, `<sandbox>.worktrees/`, also auch im Sandbox-Ordner; gelöscht werden beide. Das Löschen folgt nie einer Verknüpfung oder Junction aus dem Ordner heraus, es entfernt nur die Verknüpfung selbst (unter Windows etwa eine Junction auf `node_modules`). Beim Beenden benennt Minimap die Sandbox zuerst in `.loeschen-<id>` um und löscht dann im Schritt des Beendens (höchstens 10 s); den Rest vollendet der nächste Start.
13. **Eigene Daten.** Mit der Sandbox löscht Minimap seine Daten zu ihr im Benutzerdatenordner: Eintrag in „Zuletzt geöffnet“, `worktrees.json`, Kostenbuch, Layouts, Markdown-Historie, Workflow- und Studio-Dateien, native Sessions. Das sind Minimaps eigene Dateien, ADR 0028 gilt nicht. „Behalten …“ nimmt sie nicht mit; der neue Pfad beginnt leer.
14. **Anzeige.** Solange sie besteht, steht die Sandbox in „Zuletzt geöffnet“ mit dem Chip „Sandbox“, ebenso neben dem Namen im Ordnerumschalter und in der Statusleiste; Verwaiste stehen zuerst. Nach dem Löschen verschwindet sie aus der Liste. Kein Erklärsatz.
15. **Einstieg.** Knopf **Sandbox-Projekt** neben „Ordner öffnen“ auf der Startseite und im Ordnerumschalter. Schnitt 1 legt mit einem Klick aus der Vorlage an und öffnet, ohne Dialog.
16. **Schnitte.** Schnitt 1: Anlegen (02), Anzeigen (03), Löschen beim Beenden (04), Behalten (05), Aufräumen nach Absturz (06). Schnitt 2: Beispielprojekt mit Dialog (07), „Sandbox löschen …“ jederzeit (08).
17. **Clickdummy.** Startseite und Rückfrage beim Beenden: [prototype/start-und-beenden/](../prototype/start-und-beenden/README.md).

## Offen

- Ob „Verwaist“ als Wort bleibt: Das Glossar meidet es bei *Festgefahren* (Autopilot). Hier meint es etwas anderes, nämlich eine Sandbox ohne haltende Instanz.
- ADR-Nummer 0039: 0033 bis 0038 sind auf anderen Zweigen vergeben; beim Mergen prüfen.
- `ENVIRONMENT.md` in der Vorlage hängt an PR #275 (ADR 0038). Ohne ihn legt 02 die Vorlage ohne diese Datei an.

## Tickets

[issues/](../issues/)
