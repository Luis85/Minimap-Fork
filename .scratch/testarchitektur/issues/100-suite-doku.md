# 100: Suite für reine Doku

**What to build:** Ein PR, der nur Doku ändert, prüft Format, ADR-Nummern und die Tests, die Doku oder Akten lesen, und sonst nichts.

**Type:** task

**Blocked by:** 99

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md)

**Anforderungen:** A3

Heute fährt reine Doku die ganze Schnellprüfung samt Typen und fallow. Mehrere Tests lesen `docs/`, `.scratch/` oder `.claude/`, laufen bei reiner Doku aber nicht. Tote Verweise unter `docs/` fängt der Workflow „Code-Dokumentation“.

## Abnahmekriterien

- [ ] Ein PR nur mit Doku startet weder Typprüfung, fallow, Bau noch E2E
  - Prüfung: standard · `ci-workflows`-Test · manual
- [ ] Die Liste der Tests, die Doku lesen, steht an einer Stelle; ein neuer solcher Test außerhalb der Liste wird rot
  - Prüfung: standard · Test unter `tests/lint/` · manual
- [ ] Eine doppelte ADR-Nummer und eine ungültige PR-Akte machen den Lauf rot
  - Prüfung: standard · je ein Verstoß · manual
- [ ] Ein PR nur mit Doku kostet höchstens drei Runner-Minuten, „Code-Dokumentation“ nicht mitgezählt
  - Prüfung: standard · Lauf-ID · manual

## Comments
