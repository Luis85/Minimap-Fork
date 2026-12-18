# 60: Import schreibt Features, Tickets und Epics

**What to build:** Der Hauptprozess liest die gewählte Quelle nur lesend, rechnet den Plan aus 59 und schreibt daraus `spec.md`, Tickets und Epics in den geöffneten Ordner, im Format von `docs/agents/issue-tracker.md` ([Spec](../specs/anforderungen-importieren.md), Entscheidungen 1, 8, 9, 10).

**Type:** task

**Blocked by:** 59

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Quelle darf außerhalb des Ordners liegen; gelesen werden nur `.md`-Dateien ohne `.obsidian/`, `.trash/`, `.git/`, `node_modules/`, und in die Quelle wird nie geschrieben.
  - Prüfung: review · Test zeigt unveränderte Quelle, Lesen über einen Port · manual
- [ ] Jede `spec.md` und jedes Ticket hat das Format aus Entscheidung 8: Trackerzeilen, `imported_from` und `source_id` in der Frontmatter, `## Akzeptanzkriterien` als `## Abnahmekriterien`, die übrige Frontmatter unter `## Herkunft`.
  - Prüfung: standard · Board liest die importierte Fixture mit allen Tickets, Status und Kriterien · manual
- [ ] Epics landen in der Workflow-Konfiguration (Repo-Datei, wenn vorhanden, sonst lokal) und Features tragen `epic:`; vorhandene Epics werden wiederverwendet.
  - Prüfung: standard · Unit-Test mit und ohne `.minimap/workflow.json` · manual
- [ ] Geschrieben wird nur über `environmentFiles` und nur neue Dateien; eine gescheiterte Datei bricht nicht ab und steht im Ergebnis mit Grund aus einer geschlossenen Menge.
  - Prüfung: standard · Test mit Ersatz-Port, der eine Datei verweigert · manual
- [ ] Ein zweiter Import derselben Quelle legt nichts doppelt an.
  - Prüfung: standard · Test zweimal importiert · manual
- [ ] `docs/agents/issue-tracker.md` nennt `imported_from` und `source_id` unter den Feldern, die das Board verwaltet; `GLOSSARY.md` hat einen Eintrag **Import** (Anforderungen).
  - Prüfung: review · Doku gelesen · manual

## Comments
