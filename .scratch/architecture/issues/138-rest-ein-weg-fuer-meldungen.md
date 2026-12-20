# 138: Rest von 135, Signale der Arbeitskontexte, Polling und Abonnenten

**What to build:** Was 135 offen gelassen hat, kommt auf den einen Weg. Die Änderungssignale der Arbeitskontexte aus `main` werden Ereignisse oder tragen ihren Zustand. Polling, das nach einer Tatsache des Katalogs sucht, hört auf das Ereignis. Für jede verbliebene Listener-Menge ist entschieden, ob sie eine Tatsache meldet (dann über den Katalog) oder einen Zustand liefert (dann bleibt sie, mit Grund).

**Type:** task

**Blocked by:** 134, 135

**Status:** ready-for-agent

Plan: [Ereignisse je Erweiterung, Workflows und Git](../specs/ereignisse-workflows-git.md) (E6). Nutzerkriterium vom 19. Dezember 2026: kein Wildwuchs.

## Entscheidungen

Diese Vorschläge hat der Orchestrator nach dem Bericht zu 135 gemacht:

- **Arbeitskontexte:** `work-contexts.*` außer `changed`, `work-context-continuations`, `work-context-events`, `work-context-mcp`, `work-context-sources.changed` und `work-context-deletion.deleted` sind heute reine Signale der Klasse `command`. Wo der Kanal eine Tatsache meldet, wird er ein Ereignis des Kerns. Sonst trägt er seinen Zustand und wird `state`. Danach gibt es kein reines Signal mehr unter `command`.
- **Polling:** Diese Polls hören auf `session.status-changed`, `session.run-finished` und `inbox.*`, soweit die Ereignisse ihre Bedingungen abdecken:
  - `agent-inbox/autopilot-questions.ts` (alle 1,5 Sekunden)
  - `studio/handoff-queue.ts`
  - `studio/handoff-results.ts`
  - `studio/token-blocks.ts`
  
  Wo ein Zusatzzustand fehlt, etwa Aufträge oder das Terminal, bekommt das Ereignis dieses Feld. Polling, das bleibt, steht mit Grund in der Liste von `tests/lint/zeitgeber.test.ts`.
- **Abonnenten:** `board.watch.onSnapshot`, `worktrees.onViewsChanged`, `sessions.onListed`, `native.onChanged` und `sessions.overview.onChanged` liefern ganze Zustände für Autopilot, Review, Workflow-Läufe und die Mail-Warteschlange. Sie bleiben als Zustandsquellen, gehen aber über eine gemeinsame Form (`state` im Hauptprozess) statt über eigene `Set<listener>`. Ein Lint-Test lässt neue Listener-Mengen nur in der Liste mit Grund zu.

## Abnahmekriterien

- [ ] Unter `command` gibt es keinen Kanal mehr, der nur „lies neu“ sagt. Der Lint-Test `kanalklassen` prüft das mit einer Probe.
  - Prüfung: critical · Lint-Test · test
- [ ] Die vier genannten Polls sind ersetzt, oder sie stehen mit einem Grund in der Liste der Zeitgeber, den das Review annimmt. Das Verhalten bleibt gleich.
  - Prüfung: critical · bestehende Tests grün ohne gelockerte Zusicherung · test
- [ ] Neue Listener-Mengen im Hauptprozess lässt ein Lint-Test nur aus der Liste mit Grund zu.
  - Prüfung: standard · Lint-Test mit Probe · test
- [ ] `docs/ereignisse.md` ist aktuell, der offene Punkt zu den Arbeitskontexten ist erledigt.
  - Prüfung: standard · Review · manual

## Comments
