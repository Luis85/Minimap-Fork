# 36: Neue Vorlagenvariablen: Branch, Feature und weitere

**What to build:** Die entschiedenen neuen Variablen (Q12: `branch`, `base`, `feature`, `feature-ordner`, `epic-titel`, `projekt`, `umgebung`, `datum`, `sprache`, `anbieter`, `modell`, `ticket-titel`, `ticket-status`, `ticket-typ`, `spalte`) kommen als Einträge ins Verzeichnis, mit Resolver und Text; `branch` und `base` gelten überall, wo ein Git-Repository ist.

**Type:** task

**Blocked by:** 34

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Jede Variable aus Q12 ist ein Eintrag mit Resolver und Beschreibung; `projekt`/`project` vereint `{{project}}` der Setup-Vorlagen; der Test aus 34 deckt sie ohne Änderung des Tests ab.
  - Prüfung: standard · Test über das Verzeichnis · manual
- [ ] `branch` und `base` außerhalb von Worktrees: der Hauptprozess liest sie über den Git-Port in den `TemplateContext`; ohne Repository leer; im Worktree wie heute.
  - Prüfung: standard · Tests mit Fake-Git: Repository, Worktree, kein Repository · manual
- [ ] Die eingebauten Vorlagen bleiben im Text gleich; die neuen Variablen stehen für Benutzervorlagen und Prompttexte bereit. Kein Eintrag aus Erweiterungen (Q12).
  - Prüfung: review · Unterschied der Vorlagen im Commit · manual
- [ ] Eintrag in `docs/breaking-changes.md`, falls eine Benutzervorlage einen jetzt belegten Namen als Text enthielt.
  - Prüfung: standard · Inhalt verglichen · manual

## Comments
