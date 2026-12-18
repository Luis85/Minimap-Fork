# 02: Umgebung und Isolation gestarteter Sessions

**What to build:** Welche Umgebungsvariablen erben die Sessions, die Minimap startet, und braucht ein unbeaufsichtigter Lauf eine abgeschottete Ausführung über den Worktree hinaus?

**Type:** research

**Status:** needs-triage

[Spec](../spec.md) · [security](../../security/spec.md) · [terminal](../../terminal/spec.md) · [worktree-management](../../worktree-management/spec.md)

## Abnahmekriterien

- [ ] Die Umgebung einer von Minimap gestarteten Session ist je Plattform aufgelistet. Variablen mit `KEY`, `SECRET` oder `TOKEN` im Namen sind markiert, ohne ihre Werte festzuhalten.
  - Prüfung: review · Liste enthält nur Namen · manual
- [ ] Ein Vorschlag für einen Filter, nach dem Vorbild von `shell_environment_policy` in FreeHand, ist bewertet. Die Bewertung zeigt, welche bestehenden Abläufe er bricht, etwa die Anmeldung beim Anbieter oder `gh`.
  - Prüfung: review · Gegenprobe an Autopilot und nativer Session · manual
- [ ] Ein Probelauf mit einer Allowlist von Umgebungsvariablen deckt Anmeldung beim Anbieter, `gh` und Setup-Skripte ab, auf jeder Plattform (Experiment EXP-08 der Recherche). Native Claude- und Codex-Sessions filtern schon heute; Terminal- und Autopilot-Sessions erben alles.
  - Prüfung: critical · Probelauf je Plattform, Liste nur mit Namen · manual
- [ ] Fehlerausgaben im Laufprotokoll des Autopiloten (`autopilot-runs.json`, bis 64 000 Zeichen) laufen durch denselben Geheimnisschutz wie bei Workflows.
  - Prüfung: review · Fundstelle im Code und Gegenprobe · manual
- [ ] Optionen für eine abgeschottete Ausführung sind mit Aufwand je Plattform verglichen: Container, WSL oder ein eigenes Benutzerkonto. Die Empfehlung kann auch „nicht nötig“ sein.
  - Prüfung: standard · Empfehlung mit Grund · manual

## Comments
