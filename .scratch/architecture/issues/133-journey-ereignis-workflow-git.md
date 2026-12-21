# 133: Journey: Git-Ereignis startet Workflow, Lauf meldet sich

**What to build:** Eine E2E-Journey beweist das Zusammenspiel: Ein Commit im Terminal löst `git.head-moved` aus, ein aktivierter Workflow startet darauf, eine Probe-Erweiterung empfängt `workflow.run-started` und `workflow.run-ended`, und ein Commit bei geschlossener App startet nach dem nächsten Öffnen genau einen Lauf (Vergleich mit dem Stempel, 129).

**Type:** task

**Blocked by:** 127, 129, 131, 134, 135, 136, 137, 138

**Status:** ready-for-agent

Plan: [Ereignisse je Erweiterung, Workflows und Git](../specs/ereignisse-workflows-git.md), `docs/e2e-teststrategie.md`, `docs/howto/e2e-journey.md`.

## Abnahmekriterien

- [ ] Die Journey steht unter dem passenden Job in `tests/e2e/jobs/` und läuft gegen den Fake-`claude`.
  - Prüfung: standard · grün in der CI (Linux) · manual
- [ ] Ohne lokale Aktivierung startet derselbe Commit keinen Lauf.
  - Prüfung: standard · Schritt der Journey · manual
- [ ] Ein Commit bei geschlossener App startet nach dem Öffnen genau einen Lauf; Nachlesen und Vergleich starten für ihn keinen zweiten.
  - Prüfung: critical · Schritt der Journey; der Mensch bestätigt den Ablauf einmal in der echten App · manual

## Comments

2026-12-19 (Orchestrator): Nutzerentscheidung vor implement-feature: Vorschläge in den Entscheidungen abgenommen, Status ready-for-agent; Blocker aus der parallelen Erweiterungs-Architektur gelockert (Bau auf main).
