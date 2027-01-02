---
stage: verify
---

# 02: Exit-Code als Ergebnis eines Schritts

**What to build:** Ein Schritt mit Skript oder Befehl kann seinen Exit-Code als Ausgabe liefern, statt bei jedem Wert ungleich 0 mit ungewissem Ausgang anzuhalten.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Status:** ready-for-agent

## Hinweise

- Gilt für alle Workflows, nicht nur für Checks. Teil von [workflows/45](../../workflows/issues/45-befehle-als-vollwertige-schritte.md); dessen Kriterium zu Exit-Codes verweist danach hierher.
- Einstieg: `src/main/workflows/services/local.ts` (`ended`), `src/shared/workflows/service.ts`.
- Nicht als `fail` melden: Das heißt in der Runtime „nie begonnen, sicher wiederholbar“. Ein gescheiterter aufgerufener Lauf lässt außerdem seinen Aufrufer warten (`monitor/children.ts`).

## Abnahmekriterien

- [x] Mit der neuen Einstellung endet der Schritt bei Exit-Code 0 und 1 normal, und eine Bedingung danach kann den Exit-Code lesen.
  - Prüfung: standard · Engine-Test mit Exit 0 und 1 · manual
  - Beleg: test · tests/unit/main/workflows/services.test.ts, tests/unit/shared/workflows/run-report.test.ts
- [x] Ohne die Einstellung verhalten sich vorhandene Workflows wie bisher.
  - Prüfung: critical · vorhandene Tests unverändert grün · manual
  - Beleg: test · tests/unit/main/workflows/services.test.ts, vorhandene Fälle unverändert
- [x] Zeitgrenze, Abbruch und fehlendes `node` sind vom Exit-Code zu unterscheiden.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/workflows/services.test.ts
- [x] Mehr als 64 KB Ausgabe ändern das Ergebnis nicht. Behalten wird das Ende der Ausgabe, mit Hinweis auf die Kürzung.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/workflows/services.test.ts

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
- 2026-12-29 · Gebaut als `exitCode: 'output'` an der Aktion, im Inspektor „Exit-Code als Ergebnis“. Ein Skript prüft vorher mit `node --version`, ob es Node gibt: Die Shell meldet ein fehlendes Programm sonst selbst als Exit-Code. Die Ausgabe `exitCode` ist Pflicht, damit ein Fehlschlag nicht unbemerkt bleibt.
