---
stage: build
---

# 14: Externe Merges erkennen und sicher aufräumen

**What to build:** Merge-Herkunft festhalten und abhängige PRs vor dem Entfernen schützen.

**Type:** task

**Blocked by:** 13

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Externer Abschluss verhindert neue Schreibaufträge. Archiv und Reaktivierung bewahren Entscheidungen und Verlauf. Eine fehlende Arbeitskopie ist wiederverknüpfbar.
- [ ] Der Arbeitsstand bleibt offen. Der Haupt-Worktree bleibt erhalten. Vor dem Entfernen einer zusätzlichen Arbeitskopie sind laufende Sessions, andere PRs und ungesicherte Records geprüft.
- [ ] Gleiche Spitzen eines neuen Drafts gelten nicht als Merge. Uneindeutiger Squash fordert Bestätigung.
- [ ] Umhängen, nötiger Rebase und Löschen sind getrennte Entscheidungen. Bei Abbruch bleibt die bisherige Basis erhalten.
- [ ] Nach Erfolg bleiben Diskussionen lesbar. Aufräumen beachtet offene Arbeit und bietet die Ticketabnahme separat an.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).

2026-12-21 · [Interview](../specs/entscheidungen.md), Fragen 87–90, 107–108.

2026-12-21 · Welle 3 · c8a66dc62 · Externe Übernahme und Löschschutz für Hauptkopie, offene PRs und ungesicherte Records. Der Aufräumfall mit einem gemergten Worktree bestand in Electron. Gleiche Commit-Spitzen belegen keinen Merge. [Prüfstand von PR 112](../specs/pruefung.md).
