---
stage: verify
---

# 87: Workflows: Workflow als Skill schreiben, nur der Mensch

**What to build:** Den Skill-Ordner eines Workflows schreiben, umbenennen und entfernen sind Operationen, die das Tor nur vom Fenster annimmt.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/44, 86

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 146, 107

**Anforderungen:** A2, A4, A23

Einträge (3): `workflows.skillWrite`, `workflows.skillRename`, `workflows.skillRemove`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B8. Präfix der Operationen: `workflows.*` (E146). `workflows.skillState` steht in 73.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `tests/unit/main/app/workflow-skill-writes.test.ts` grün: Fenster und Operation gehen zum selben Handler, geben dieselbe Antwort und hinterlassen dieselben Dateien; die CLI bekommt `human-only` (Kommentar vom 28.12.) · e36b48d1
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung vor dem Bau: Kommentar vom 28.12. und Nachtrag in der Tabelle · e36b48d1
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `tests/unit/main/app/serve-core.workflow-skills.test.ts` grün: zwei Ordner, kein Fenster, der fremde Ordner bleibt Byte für Byte gleich · e36b48d1
- [x] Jede Operation trägt das Merkmal „nur der Mensch“: Das Tor nimmt sie nur von `owner` an und weist jeden anderen Aufrufer ab, auch mit `control`.
  - Prüfung: critical · Test je Operation und je Art von Aufrufer · manual
  - Beleg: test · `tests/unit/main/app/workflow-skill-writes.test.ts` und `tests/unit/main/agent-api/human-only.test.ts` grün: Agent, eigener Lauf, Client, CLI und Erweiterung mit „Steuern“ `human-only`, ein Gerät `no-access`; ohne das Merkmal rot · e36b48d1
- [x] Die Operationen schreiben nur unter `.claude/skills/` und `.agents/skills/` und entfernen nur Ordner mit dem Marker des Workflows; ein Ordner ohne Marker bleibt unberührt, und die Antwort nennt einen geschlossenen Grund.
  - Prüfung: critical · Test mit einem Ordner gleichen Namens ohne Marker · manual
  - Beleg: test · `workflow-skill-writes.test.ts` und `serve-core.workflow-skills.test.ts` (`tests/unit/main/app/`) grün: Ordner gleichen Namens ohne Marker und Verweis nach draußen sind `foreign` und bleiben gleich, auch mit „Ersetzen“; geschrieben wird nur in den beiden Skill-Ordnern · e36b48d1
- [x] Im Fenster bleibt der Weg aus ADR `0028` und ADR `0035`: geschrieben wird nur auf Klick, nach dem Diff aus `workflows.skillState`.
  - Prüfung: standard · Bestehende Tests der Skill-Ansicht laufen · manual
  - Beleg: test · `tests/unit/renderer/src/components/workflows/` und `tests/unit/main/ipc/routes/workflows.test.ts` grün; Oberfläche und Anfragen sind unverändert · e36b48d1

## Comments

- 2026-12-28, vor dem Bau am Dienst bestätigt (`src/main/workflows/skills/`): Wirkung (schreibend), Stufe (`control`, nur `owner`) und Antwortform (Ergebnis) der Tabelle stimmen für alle drei Einträge. Abweichung mit Grund: `workflows.skill-remove` trägt zusätzlich `destructive`, weil es Ordner löscht und mit „Ersetzen“ auch Änderungen von Hand (E186).
- 2026-12-28, gebaut in `e36b48d1`. Die Operationen stehen in `write-workflows-as-skills.ts`, geschrieben wird im Dienst `workflowWriting` in derselben Warteschlange je Projekt wie Bibliothek und Einrichtung.
  - „CLI gegen einen Kern ohne Fenster dasselbe Ergebnis“ aus dem ersten Kriterium heißt hier wie bei 86: Der Kern ohne Fenster kennt die Operation, und die CLI bekommt `human-only`, wie das vierte Kriterium es verlangt. Dass der Handler ohne Fenster dasselbe tut, zeigt der Besitzer am Tor über den Diensten dieses Kerns.
  - Der Grund steht je Ziel im Ergebnis (`SKILL_WRITE_REASONS`), denn eines kann gelingen, während das andere scheitert. `not-published` lehnt den ganzen Aufruf ab.
  - Das Fenster behält Kennung und Form der Anfragen, auch `folder-not-open`. `routeWorkflows` schreibt nichts mehr selbst.
  - Keine Operation brauchte Code nur für CLI oder MCP. `AGENT_API_VERSION` ist nicht erhöht.
- Nicht geprüft: laufende App, E2E (keine Journey berührt den Skill-Dialog), Windows und macOS.
- 2026-12-28, nach der Prüfung durch die Leitung (frei): Auch `skill-write` und `skill-rename` tragen `destructive`, denn mit „Ersetzen“ gehen dort ebenso Änderungen von Hand verloren. Der Rest nach einem abgebrochenen Entfernen steht in [98](98-abgebrochenes-entfernen-eines-skills-laesst-keinen-fremden-rest.md).
