# 36: Neue Vorlagenvariablen: Branch, Feature und weitere

**What to build:** Die in 33 entschiedenen neuen Variablen kommen als Einträge ins Verzeichnis, mit Resolver und Text; `branch` und `base` gelten überall, wo ein Git-Repository ist.

**Type:** task

**Blocked by:** 33, 34

**Status:** needs-triage

## Abnahmekriterien

- [ ] Jede entschiedene Variable ist ein Eintrag mit Resolver und Beschreibung; der Test aus 34 deckt sie ohne Änderung des Tests ab.
  - Prüfung: standard · Test über das Verzeichnis · manual
- [ ] `branch` und `base` außerhalb von Worktrees: der Hauptprozess liest sie über den Git-Port in den `TemplateContext`; ohne Repository leer; im Worktree wie heute.
  - Prüfung: standard · Tests mit Fake-Git: Repository, Worktree, kein Repository · manual
- [ ] Die eingebauten Vorlagen nutzen die neuen Variablen nur, wo der Nutzer es entschieden hat; sonst bleibt ihr Text gleich.
  - Prüfung: review · Unterschied der Vorlagen im Commit · manual
- [ ] Eintrag in `docs/breaking-changes.md`, falls eine Benutzervorlage einen jetzt belegten Namen als Text enthielt.
  - Prüfung: standard · Inhalt verglichen · manual

## Comments
