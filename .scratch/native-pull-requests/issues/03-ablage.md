# 03: PR-Records über Worktrees hinweg lesen

**What to build:** Die versionierten Records des Projekts über die Arbeitskopien hinweg zusammenführen.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Beim Verschieben die Auswirkungen vorab zeigen. Frühere Zuordnungen bleiben in der Historie erhalten.
- [ ] Ein nur im zusätzlichen Worktree vorhandener Draft erscheint in der Übersicht. Kopien derselben ID erscheinen einmal.
- [ ] Abweichende konkurrierende Fassungen, fehlerhafte Records und unbekannte Versionen werden sichtbar und nicht ungefragt überschrieben.
- [ ] Eine bestätigte Zuordnung übersteht erneutes Lesen und sync-prs. Bestehende Abschnitte und fremde Felder bleiben erhalten.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).

2026-12-21 · [Interview](../specs/entscheidungen.md), Fragen 23, 109–110.
