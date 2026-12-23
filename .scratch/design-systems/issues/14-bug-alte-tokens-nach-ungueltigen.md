---
stage: ready
---

# 14: Bug: Ein laufender Versuch schreibt Tokens, die nicht mehr gelten

**What to build:** Nimmt ein Abgleich einem Designsystem die gültigen Tokens, schreibt ein Versuch, der schon läuft, den alten Block nicht mehr.

**Type:** bug

**Status:** ready-for-agent

Aufgefallen in der CI von PR #334 (11e028c37, Unit-Tests Linux 1/3): `token-blocks.test.ts`, „ungültige Tokens schreiben nichts und lassen niemanden warten (D20)“, fand `--ds-color-brand: #00aa55` statt `#2e86de`. Die Wiederholung war grün, lokal lief der Fall dreimal grün. Ursache durch Lesen vermutet, noch nicht nachgestellt.

## Einstiegspunkte (Stand 6e030ca16)

- `src/main/studio/token-blocks.ts`: `attemptNow` prüft vor dem Schreiben `handoffPending` und ob die Session frei ist, nicht, ob sein Ziel noch gilt
- `tests/unit/main/studio/token-blocks.test.ts`

## Abnahmekriterien

- [ ] Ein Test hält den laufenden Versuch gezielt an, nimmt die Tokens weg und lässt die Session frei werden; vor der Änderung ist er rot, danach bleibt die Datei unverändert.
  - Prüfung: standard · Unit-Test ohne Warten auf Zeit · manual
- [ ] Neuere gültige Tokens, die während eines Versuchs kommen, stehen danach in der Datei.
  - Prüfung: standard · Unit-Test · manual

## Comments
