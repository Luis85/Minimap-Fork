# 01: ADR: Zeilen-Diff zum Prüfen, nur lesend

**What to build:** Ein neues ADR erlaubt `git diff` für den Zweck „Änderungen eines Worktrees zum Prüfen zeigen“, nur lesend, und `PRODUCT.md` nennt die Ausnahme.

**Type:** task

**Blocked by:** verified-delivery/01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Das ADR steht unter `docs/adr/` mit der nächsten freien Nummer und nennt Zweck, die erlaubten Befehle mit Optionen (`--no-color --no-ext-diff --no-textconv -M`, `--literal-pathspecs`) und was ausgeschlossen bleibt (Stage, Commit, Hunks verwerfen, Merge, Push).
- [ ] ADR 0016 verweist unter „Folgen“ auf das neue ADR, wie heute auf ADR 0017.
- [ ] `PRODUCT.md`, „Not in version 1“, nennt den Diff zum Prüfen als Ausnahme von „no Git interface“.
- [ ] Die Entscheidung von 01 (oder ihre Ablehnung) ist in der Wissensbasis als DEC-0006 nachgetragen, falls sie lokal vorliegt.

## Comments
