---
stage: verify
---

# 07: Laufzeiten aufbewahren

**What to build:** Zu jedem Lauf eines Checks bleiben Beginn, Dauer, Ergebnis und Commit erhalten, auch wenn das Journal ältere Läufe entfernt.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

## Hinweise

- Die Zahlen kommen aus den Prüfpunkten des Journals. Kein Skript muss etwas melden.
- Zuerst messen, wie das Journal mit vielen Läufen wächst (`src/main/workflows/runs/storage.ts`). Eine Grenze gilt für alle Workflows; was sie entfernt, entscheidet der Nutzer.

## Abnahmekriterien

- [x] Eine Messung mit 100, 1.000 und 5.000 Läufen nennt Größe und Dauer eines Prüfpunkts.
  - Prüfung: review · Messprotokoll · manual
  - Beleg: Messprotokoll · Tabelle unter „Messung“
- [x] Dauer und Wartezeit sind getrennt; ein Halt zählt nicht als Laufzeit.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/shared/workflows/run-report.test.ts, tests/unit/shared/checks/measurements.test.ts
- [x] Gruppe und enthaltene Checks haben je eigene Werte.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/shared/checks/measurements.test.ts, tests/unit/main/app/serve-core.checks.test.ts
- [x] Die Werte überstehen das Entfernen alter Läufe, liegen nur auf diesem Rechner und enthalten weder Ausgaben noch Namen von Personen.
  - Prüfung: review · Unit-Test · manual
  - Beleg: test · tests/unit/main/workflows/runs/retention.test.ts, tests/unit/main/checks/measurements.test.ts
- [x] Beendete Läufe aller Workflows bleiben 90 Tage mit Ablauf und Ausgabe, je Tag eine Datei, und das Journal bleibt dabei klein.
  - Prüfung: review · Unit-Test · manual
  - Beleg: test · tests/unit/main/workflows/runs/retention.test.ts, tests/unit/main/adapters/run-archive/run-archive.test.ts, Tabelle „Mit Tagesdateien“
- [x] Mensch und Agent erreichen diese Historie: im Fenster nach Tagen, über `workflows.list-runs` und `workflows.show-run`.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/app/workflow-run-parity.test.ts, tests/unit/renderer/src/components/workflows/monitor/OlderRuns.test.ts

## Messung

2026-12-29, Linux, 7 GB RAM, echtes Journal in einem leeren Ordner. Jeder Lauf ist ein Check mit einem Skript und 4 KB Ausgabe, zwei Prüfpunkte je Lauf. Ohne hinterlegte Geheimnisse; mit ihnen dauert es länger.

| Läufe | Datei   | Liste lesen | ein Prüfpunkt |
| ----- | ------- | ----------- | ------------- |
| 100   | 0,9 MB  | 14 ms       | 35 ms         |
| 1.000 | 9,0 MB  | 105 ms      | 260 ms        |
| 5.000 | 44,9 MB | 430 ms      | 1.220 ms      |

Lesen und Schreiben halten so lange den ganzen Hauptprozess an. Vorschlag: je Projekt die letzten 200 beendeten Läufe behalten, dazu alle offenen, und zusammengehörende Läufe nur gemeinsam entfernen. Vom Nutzer angenommen, danach durch Tagesdateien ersetzt.

### Mit Tagesdateien

Gleicher Rechner, Läufe mit je 8 KB Werten über 80 Tage verteilt, alle beendet. Median aus fünf Messungen; der erste Start nach dem Öffnen brauchte bei 5.000 Läufen 64 ms.

| Läufe | Journal | Tagesdateien | Liste lesen | ein Prüfpunkt | alten Lauf öffnen |
| ----- | ------- | ------------ | ----------- | ------------- | ----------------- |
| 100   | 0,9 MB  | 0,8 MB       | 6 ms        | 12 ms         | 4 ms              |
| 1.000 | 0,9 MB  | 16 MB        | 2 ms        | 11 ms         | 5 ms              |
| 5.000 | 0,9 MB  | 83 MB        | 2 ms        | 11 ms         | 4 ms              |

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
- 2026-12-29 · Gemessen. Die Grenze gilt für alle Workflows und wartet auf die Entscheidung des Nutzers.
- 2026-12-29 · Der Nutzer hat 200 beendete Läufe je Projekt angenommen. Zusätzlich bleiben Läufe, die eine Entscheidung genutzt haben, und wiederholte Prüfungen von Tickets: Nur das Journal belegt sie. Das Register der Freigaben (`workflow-policy.json`) wächst weiter mit einer kleinen Zeile je Schritt und ist hier nicht begrenzt. Bis ein Worktree vorbereitet ist, zählt zur Dauer des ersten Checks.
- 2026-12-29 · Der Nutzer will statt der Grenze von 200 Läufen Tagesdateien mit 90 Tagen, für alle Workflows. Gebaut. Abweichend von der besprochenen Fassung bleiben die jüngsten beendeten Läufe noch im Journal, mindestens 50, aus den letzten 24 Stunden bis zu 200: Tageslimit und Schleifenschutz suchen dort. Ein abgelegter Lauf lässt sich neu starten und abzweigen und kehrt dafür ins Journal zurück.
