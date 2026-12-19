# 05: Lokales Kostenbuch

**What to build:** Minimap hält die Summen je Session in einem lokalen Kostenbuch fest. Die Zahlen bleiben, wenn Claude Code alte Transkripte löscht, und die App muss beim Start nicht alles neu lesen.

**Type:** task

**Blocked by:** 02, 12

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Je Umgebung eine Datei im Benutzerdatenordner. Sie hält je Session die Summen aus 02 (je Provider, Modell, Effort, Art und Tag), Beginn und Ende, gemeldete Kosten (gesamt und je Modell), Laufzeit und Modellzeit, den Stand des Lesens (Datei, Größe, Position) die Kennzahlen aus 12 (mit den Pfaden der geänderten Dateien, nur lokal) und die zuletzt bekannten Tickets, Features und Epics.
- [ ] Schlüssel ist die Session-ID, nicht der Pfad. Ein Transkript gilt erst als gelöscht, wenn es in keinem Projektordner der Umgebung und ihrer Worktrees mehr liegt; dann bleiben seine Summen mit „Transkript gelöscht“. Ein Transkript, das wieder erscheint oder wächst, wird ab der gespeicherten Stelle weitergelesen. Claude Code löscht Transkript und `subagents/` gemeinsam nach `cleanupPeriodDays` (Vorgabe 30 Tage).
- [ ] Je Session stehen die gezählten `message.id`s oder die Herkunft einer Abzweigung im Kostenbuch, damit eine spätere Abzweigung ihre kopierten Antworten nicht noch einmal zählt. Gemeldete Kosten, die erst nach dem Lesen erscheinen, werden nachgetragen.
- [ ] Beim Öffnen des Ordners liest Minimap nur, was seit dem letzten Stand dazugekommen ist. Wie lange der erste volle Lauf über alle Transkripte dauert, ist gemessen und unter Comments vermerkt.
- [ ] Geschrieben wird atomar über den Port `AppData` (App-Datei in `APP_FILES`, versioniert wie alle App-Dateien). Eine kaputte Datei wird neu aufgebaut, soweit die Transkripte noch da sind, und es gibt einen Hinweis.
- [ ] Unit-Tests für Weiterlesen, gelöschte Transkripte und kaputte Dateien.

## Comments

- 2026-12-19: Triage für den Bau (implement-feature, PR #118): Kriterien nach Ticket 01 angepasst. Korrektur: `architecture/25` ist der Schreiber für Dateien der Umgebung; das Kostenbuch liegt im Benutzerdatenordner und geht über `AppData` (atomar mit Entwurfsdatei und Umbenennen).
