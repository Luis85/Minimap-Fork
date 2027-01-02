---
stage: verify
---

# 516: Ereignisse und Leistung im Menü des Servers

**What to build:** Das Menü im Terminal des Servers zeigt neben dem Protokoll auch mit, was im Server geschieht, und führt auf Wunsch ein Leistungsprotokoll.

**Type:** task

**Status:** ready-for-agent

Verwandt: 482 (Menü), 272 (Eventlog am Handy), 361 (Aufzeichnung der Vorgänge), 512 (Menü an einem laufenden Server)

Quelle: Auftrag des Nutzers vom 31.12.2026: „menü passt, was ich jetzt auch noch gerne dazu hätte ist ein eventlog und die möglichkeit auch ein performance log laufen zu lassen“

## Entscheidungen

- Die Ereignisse kommen aus dem vorhandenen Journal (ADR 0027), kein zweiter Strom. Es nennt nur Kennungen; eine Session steht darum mit dem Anfang ihrer Kennung da, nicht mit ihrem Titel.
- Der Server misst sich selbst und schreibt in eine eigene Datei. So gibt es die Werte auf jedem System, und `main.log` wird nicht verdrängt.
- Das Leistungsprotokoll ist aus, bis es jemand am Terminal einschaltet, und endet mit dem Terminal.
- Beide Ansichten lesen Dateien mit, wie das Protokoll: Ein angehaltenes Terminal hält den Server nicht an.

## Abnahmekriterien

- [x] „Ereignisse live ansehen“ zeigt neue Ereignisse von selbst und in Worten, auch über den Wechsel in eine neue Datei des Journals.
  - Prüfung: standard · `serve-events.test.ts`, `event-journal/tail.test.ts`, Lauf im Pseudo-Terminal · manual
  - Beleg: test · `tests/unit/main/app/serve-events.test.ts`, `tests/unit/main/adapters/event-journal/tail.test.ts`; Lauf im Pseudo-Terminal am 31.12.2026 mit Testprofil
- [x] Dateien, Git und geänderte Tickets sind zuerst ausgeblendet und mit einer Taste da; ein Schub gleichartiger steht in einer Zeile mit seiner Zahl.
  - Prüfung: standard · `serve-events.test.ts` · manual
  - Beleg: test · `tests/unit/main/app/serve-events.test.ts`
- [x] Das Leistungsprotokoll lässt sich im Menü starten und beenden, schreibt alle 5 Sekunden, läuft beim Verlassen der Ansicht weiter und endet mit dem Terminal.
  - Prüfung: standard · `performance-log.test.ts`, `serve-core.performance.test.ts`, `minimap-serve.menu.test.ts` · manual
  - Beleg: test · die drei Dateien; Lauf im Pseudo-Terminal am 31.12.2026 mit Testprofil
- [x] Hohe Last, lange Pausen und knapper Speicher fallen auf und lassen sich allein zeigen.
  - Prüfung: standard · `serve-performance.test.ts` · manual
  - Beleg: test · `tests/unit/main/app/serve-performance.test.ts`
- [x] Weder Ansicht noch Datei der Leistung nennen Inhalte, Titel oder Pfade.
  - Prüfung: critical · `performance-log.test.ts` · manual
  - Beleg: test · `tests/unit/main/diagnostics/performance-log.test.ts` (genau fünf Zahlen je Zeile)
- [ ] Der Nutzer hat beide Ansichten an seinem Server benutzt.
  - Prüfung: standard · Nutzer · manual

## Comments

- 31.12.2026, Umsetzung: Nicht ausprobiert: Terminals unter Windows und macOS.

### 2026-12-31: erster voller CI-Lauf rot (Lauf 52886076128, Commit `f041e6bcd9`)

- `tests/lint/zeitgeber.test.ts` und `tests/lint/bestand.test.ts`: Der Messtakt in `performance-log.ts` und der Ordner `events` in `phases/surface.ts` fehlten in den Listen. Beide sind mit Grund eingetragen, die zwei Dateien laufen lokal grün (76 Tests).
- `tests/e2e/eigenschaften/raster-zwanzig-kacheln.e2e.mjs`, „Zwanzig Sessions: der Hauptprozess hängt nicht“: `mainMaxDelayMs` 615 statt unter 500; einzeln wiederholt 214 (`mainP99Ms` 28), vom Lauf als „Wackelt“ gemeldet. Das Leistungsprotokoll war dabei aus. Ursache nicht belegt, Vermutung: ausgelasteter Runner. Der nächste volle Lauf entscheidet.
