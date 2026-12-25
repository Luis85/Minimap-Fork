---
stage: ready
---

# 64: Echte CLIs und macOS von Hand prüfen

**What to build:** Die Wege, die in PR #334 nur mit Attrappen oder in der CI geprüft sind, laufen einmal mit echten Programmen und echter Anmeldung.

**Type:** task

**Status:** ready-for-human

Übrig aus der Prüfung von 45 bis 56. Ein Fehler wird ein eigenes Bug-Ticket.

## Abnahmekriterien

- [ ] Claude und Codex unter Windows: je ein Chat mit zwei Nachrichten und ein Terminal, mit echter Antwort; im Terminal von Codex stimmen Farben und Links.
  - Prüfung: standard · Lauf von Hand · manual
- [ ] Antigravity mit echtem `agy`: ein Turn, ein Abbruch ohne übrigen Kindprozess, ein Start über `agy.cmd`.
  - Prüfung: standard · Lauf von Hand · manual
- [ ] macOS: Start der App aus dem Finder, Claude nach dem Start der App installiert, Claude als Alias, `agy` mit dem `PATH` der Login-Shell.
  - Prüfung: standard · Lauf von Hand · manual
- [ ] Claude hinter einem Umschalter (Volta, asdf oder mise): Nach dem Wechsel der Version zeigen die Einstellungen nach spätestens 5 Minuten die neue.
  - Prüfung: standard · Lauf von Hand · manual
- [ ] Autopilot: Eine freigegebene Entscheidung, die an einem unbekannten Flag auf `claude.background-answer` scheitert, nennt „Flag unbekannt“ neben „braucht dich“.
  - Prüfung: standard · Lauf von Hand · manual

## Comments

- 2026-12-25 · Fehler aus der Prüfung mit echtem Claude: B in [agent-inbox/62](../../agent-inbox/issues/62-antwort-erreicht-die-echte-session-nicht.md), C in [65](65-grund-beim-anhalten-geht-verloren.md), A in [native-pull-requests/26](../../native-pull-requests/issues/26-persoenliche-kopie-bei-worktree-konfiguration.md).
