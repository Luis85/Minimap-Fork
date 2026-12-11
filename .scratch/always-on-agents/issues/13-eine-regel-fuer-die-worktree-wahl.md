# 13: Eine Regel für die Worktree-Wahl

**What to build:** Dialog „Session starten“ und Autopilot wählen den Worktree eines Tickets nach derselben Regel.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q48.

## Abnahmekriterien

- [ ] Eine geteilte reine Funktion: vorhandener Ordner zuerst, dann der neueste.
- [ ] `preselectWorktree` und `ticketWorktreeAmong` nutzen sie.
- [ ] Unit-Tests.

## Comments
