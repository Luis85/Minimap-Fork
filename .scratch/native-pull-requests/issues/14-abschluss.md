# 14: Externe Merges erkennen und sicher aufräumen

**What to build:** Merge-Herkunft festhalten und abhängige PRs vor dem Entfernen schützen.

**Type:** task

**Blocked by:** 13

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Arbeitsstand bleibt offen. Der Haupt-Worktree bleibt erhalten. Vor dem Entfernen einer zusätzlichen Arbeitskopie sind laufende Sessions, andere PRs und ungesicherte Records geprüft.
- [ ] Gleiche Spitzen eines neuen Drafts gelten nicht als Merge. Uneindeutiger Squash fordert Bestätigung.
- [ ] Umhängen, nötiger Rebase und Löschen sind getrennte Entscheidungen. Bei Abbruch bleibt die bisherige Basis erhalten.
- [ ] Nach Erfolg bleiben Diskussionen lesbar. Aufräumen beachtet offene Arbeit und bietet die Ticketabnahme separat an.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).
