# 101: Schwere Prüfungen teilen sich den Rechner

**What to build:** Schwere Befehle aller Sessions eines Rechners warten aufeinander, bis genug Speicher frei ist; auf kleinen Rechnern laufen ihre Schritte nacheinander.

**Type:** task

**Blocked by:** infrastructure/31

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md)

**Anforderungen:** A7

Betrifft `check:fast`, `check:push`, `check`, `test:e2e*`, `build:*`, `quality:change` und `test:mutation`. Die Worktrees liegen in verschiedenen Ordnern, darum liegt der Stand im Benutzerordner. In der CI ist die Warteschlange aus.

## Abnahmekriterien

- [ ] Zwei Sessions in verschiedenen Worktrees starten `check:fast`; reicht der Speicher nicht für beide, wartet die zweite und nennt, worauf
  - Prüfung: standard · Test mit zwei Prozessen · manual
- [ ] Endet ein Prozess hart, ist sein Anteil frei, ohne Eingriff von Hand
  - Prüfung: critical · Test beendet den Prozess · manual
- [ ] Ein Befehl, der einen anderen startet, wartet nicht auf sich selbst
  - Prüfung: standard · Test mit verschachteltem Aufruf · manual
- [ ] Bei höchstens 12 GB Speicher laufen die Schritte nacheinander mit einem Worker; `vue-tsc` steht als „übersprungen, prüft die CI“ da, nicht als bestanden
  - Prüfung: standard · Test des Plans, Lauf auf einem Rechner mit 8 GB · manual
- [ ] Sechs gleichzeitige `check:fast` auf dem Rechner mit 64 GB enden ohne gerissene Frist
  - Prüfung: standard · Messung unter Comments · manual
- [ ] Die Warteschlange lässt sich je Aufruf abschalten
  - Prüfung: standard · Umgebungsvariable, in `AGENTS.md` genannt · manual

## Comments
