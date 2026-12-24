# 84: Lauf anhalten und in derselben Session fortsetzen

**What to build:** Minimap hält einen Lauf eines Autopiloten mitten in der Arbeit an und setzt ihn später ohne Klick in derselben Session fort.

**Type:** task

**Blocked by:** 74

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Anhalten pausiert zuerst den Lauf, speichert den Halt und beendet dann die Session; der Worktree bleibt unverändert.
  - Prüfung: review · Unit-Test · manual
- [ ] Fortsetzen weckt dieselbe Session mit ihren Rechten und einem Auftrag, der zuerst den Stand des Worktrees prüfen lässt. Nie schreiben zwei Prozesse in eine Session.
  - Prüfung: review · Unit-Test, dazu live mit laufendem Subagenten und mitten in einem Merge · manual
- [ ] Der Halt übersteht einen Neustart der App. Von Hand Pausiertes wird nicht geweckt.
  - Prüfung: review · Unit-Test · manual
- [ ] Fristen verschieben sich um die Dauer des Halts.
  - Prüfung: standard · Unit-Test · manual
- [ ] Scheitert Beenden oder Fortsetzen, „braucht dich“ der Lauf und nennt den Grund.
  - Prüfung: standard · Unit-Test · manual

## Comments

24.12.2026 · Aus dem Wunsch nach Fastlane, Stapel und mehreren Rechnern.

24.12.2026 · Gebaut, Prüfung am Ende. Commits `f06f2f09e`, `3a29da5a1`, `0d2759c55`, `8b2114034`, `8c5416567`. Belege: `tests/unit/main/workflows/halts/`, `tests/unit/main/app/workflow-session-halt.test.ts`.

24.12.2026 · Probe mit einer echten Session (Claude Code, Haiku) in einem Testworktree, von Hand mit genau den Aufrufen, die Minimap baut (`claude stop`, dann `claude --bg --resume <id> -- <Auftrag>`):

- Angehalten mitten in einem Merge mit Konflikt, während ein Subagent einen Befehl ausführte. Der Befehl endete mit, `MERGE_HEAD` und die Konfliktmarken blieben.
- Geweckt wurde dieselbe Session mit ihren gespeicherten Rechten. Sie prüfte zuerst `git status`, löste den Konflikt und schloss den Merge ab; der Merge begann nur einmal.
- Schwäche: Sie nahm die Meldung ihres abgebrochenen Subagenten als Ergebnis. Der Auftrag sagt jetzt, dass solche Meldungen nur den Abbruch nennen. Mit dem neuen Text ist nicht erneut geprobt.
- Offen: derselbe Weg durch die App, mit Ticket 88.
