# 01: ADR: Zeilen-Diff zum Prüfen, nur lesend

**What to build:** Entschieden im Grilling (`verified-delivery/01`, Q2): Ein neues ADR erlaubt `git diff` für den Zweck „Änderungen eines Worktrees zum Prüfen zeigen“, nur lesend, und grenzt den Zugriff von der Git-Leiste ab (ADR 0022).

**Type:** task

**Blocked by:** verified-delivery/01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Das ADR steht unter `docs/adr/` mit der nächsten freien Nummer und nennt Zweck, die erlaubten Befehle mit Optionen (`--no-color --no-ext-diff --no-textconv -M`, `--literal-pathspecs`) und was ausgeschlossen bleibt (Stage, Commit, Hunks verwerfen, Merge, Push).
- [ ] ADR 0016 verweist unter „Folgen“ auf das neue ADR, wie heute auf ADR 0017.
- [ ] `PRODUCT.md`, „Not in version 1“, unterscheidet den lesenden Worktree-Vergleich von den Aktionen im Hauptordner (ADR 0022).
- [ ] Die Entscheidung (Q2, 2026-12-14) ist in der lokalen Wissensbasis als DEC-0006 nachgetragen, falls sie vorliegt.
- [ ] Das ADR hält fest: nur Worktrees (Q11); offene Änderungen im Ordner des Worktrees, committete gegen die Abzweigung.

## Comments
