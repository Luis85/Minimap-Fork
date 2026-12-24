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
