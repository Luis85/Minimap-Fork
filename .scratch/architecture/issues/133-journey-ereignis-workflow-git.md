# 133: Journey: Git-Ereignis startet Workflow, Lauf meldet sich

**What to build:** Eine E2E-Journey beweist das Zusammenspiel: Ein Commit im Terminal löst `git.head-moved` aus, ein aktivierter Workflow startet darauf, eine Probe-Erweiterung empfängt `workflow.run-started` und `workflow.run-ended`, und nach einem Neustart der App holt die Aktivierung einen verpassten Commit genau einmal nach.

**Type:** task

**Blocked by:** 127, 129, 131

**Status:** needs-triage

Plan: [Ereignisse je Erweiterung, Workflows und Git](../specs/ereignisse-workflows-git.md), `docs/e2e-teststrategie.md`, `docs/howto/e2e-journey.md`.

## Abnahmekriterien

- [ ] Die Journey steht unter dem passenden Job in `tests/e2e/jobs/` und läuft gegen den Fake-`claude`.
  - Prüfung: standard · grün in der CI (Linux) · manual
- [ ] Ohne lokale Aktivierung startet derselbe Commit keinen Lauf.
  - Prüfung: standard · Schritt der Journey · manual
- [ ] Nach einem Neustart startet ein verpasster Commit genau einen Lauf; derselbe Commit nach dem Neustart startet keinen zweiten.
  - Prüfung: critical · Schritt der Journey; der Mensch bestätigt den Ablauf einmal in der echten App · manual

## Comments
