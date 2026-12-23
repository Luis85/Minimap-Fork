---
stage: build
---

# 34: ADR-Nummern eindeutig halten

**What to build:** Eine Prüfung meldet neue doppelte ADR-Nummern, und eine Regel legt fest, wann ein Zweig seine Nummer bekommt.

**Type:** task

**Status:** ready-for-agent

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). Die ADR des PRs hieß nacheinander 0039, 0045 und 0048.

## Abnahmekriterien

- [ ] Eine neue doppelte Nummer unter `docs/adr/` macht die Prüfung rot; die heute doppelten (0018, 0020 bis 0030) stehen als Ausnahmen
  - Prüfung: standard · Test mit neuer und mit bekannter Dopplung · manual
- [ ] `docs/agents/domain.md` sagt, wann die Nummer vergeben wird, etwa kurz vor dem Merge
  - Prüfung: review · Regel gelesen · manual
- [ ] Verweise auf eine umbenannte ADR werden mitgezogen oder gemeldet
  - Prüfung: standard · Umbenennung mit Verweis in Code und Ticket · manual

## Comments
