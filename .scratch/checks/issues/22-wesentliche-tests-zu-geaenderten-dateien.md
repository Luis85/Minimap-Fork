---
stage: verify
---

# 22: Wesentliche Tests zu geänderten Dateien

**What to build:** Ein Agent sieht zu einem Pull Request, welche Checks die geänderten Dateien abdecken und welche Dateien keinen haben. Lücken schließt er mit eigenen Checks.

Plan: [Lokale Checks](../spec.md), E13, V11

**Type:** task

**Blocked by:** 18, 20

**Status:** ready-for-agent

## Hinweise

- Die geänderten Dateien liest der Pull Request schon.
- Nur ein Hinweis: Es wird nichts übersprungen und nichts gesperrt.

## Abnahmekriterien

- [x] Eine Operation nennt je Pull Request die passenden Checks mit den Dateien, die sie abdecken, und die Quelldateien ohne Check.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`, `tests/unit/shared/checks/coverage.test.ts`
- [x] Passende Checks stehen am Pull Request oben, gekennzeichnet als „betrifft diese Änderung“.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/renderer/src/phone/PullChecks.test.ts`, `tests/unit/main/pull-requests/view.test.ts`
- [x] Ein Agent verknüpft über MCP einen Test mit einer Quelldatei, ohne eine Datei von Hand zu schreiben.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E11 bis E15). V9 bis V12 am selben Tag angenommen.
- 2026-12-30 · Gebaut: `checks.coverage` und `checks.link`. Gelöschte Dateien und alles unter `.minimap/` zählen nicht mit.
