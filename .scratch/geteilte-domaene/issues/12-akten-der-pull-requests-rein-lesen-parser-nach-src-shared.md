# 12: Akten der Pull Requests rein lesen: Parser nach `src/shared`

**What to build:** Schema und Parser der Akten ziehen aus `src/main/pull-requests/records.ts` nach `src/shared`, damit das Projekt-Kit sie ohne die App liest.

**Type:** task

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 141

**Anforderungen:** A13

[Erhebung](../../architecture/research/einordnung/g-projekt-kit.md), Folgeticket F1.

## Abnahmekriterien

- [ ] Kein Modul unter `src/main` enthält mehr das Schema der Akte; `src/main/pull-requests/` importiert den Parser aus `src/shared`.
  - Prüfung: standard · die Qualitätsprüfung der Änderung ohne neuen Befund · manual
- [ ] Ein Unit-Test unter `tests/unit/shared/` liest Akten der Fassungen 2 und 3 aus `fixtures/` ohne Port und ohne Temp-Ordner; die Tests unter `tests/unit/main/pull-requests/` laufen.
  - Prüfung: standard · Lauf beider Testordner · manual
- [ ] Ein Test liest dieselben Akten mit `scripts/lib/pr-record.mjs` und mit dem Parser der App und nennt jede Abweichung.
  - Prüfung: review · Test; Abweichungen als Kommentar im Ticket · manual

## Comments
