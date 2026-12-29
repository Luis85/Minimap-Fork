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
- [ ] Dauer und Wartezeit sind getrennt; ein Halt zählt nicht als Laufzeit.
  - Prüfung: standard · Unit-Test · manual
- [ ] Gruppe und enthaltene Checks haben je eigene Werte.
  - Prüfung: standard · Unit-Test · manual
- [ ] Die Werte überstehen das Entfernen alter Läufe, liegen nur auf diesem Rechner und enthalten weder Ausgaben noch Namen von Personen.
  - Prüfung: review · Unit-Test · manual

## Messung

2026-12-29, Linux, 7 GB RAM, echtes Journal in einem leeren Ordner. Jeder Lauf ist ein Check mit einem Skript und 4 KB Ausgabe, zwei Prüfpunkte je Lauf. Ohne hinterlegte Geheimnisse; mit ihnen dauert es länger.

| Läufe | Datei   | Liste lesen | ein Prüfpunkt |
| ----- | ------- | ----------- | ------------- |
| 100   | 0,9 MB  | 14 ms       | 35 ms         |
| 1.000 | 9,0 MB  | 105 ms      | 260 ms        |
| 5.000 | 44,9 MB | 430 ms      | 1.220 ms      |

Lesen und Schreiben halten so lange den ganzen Hauptprozess an. Vorschlag: je Projekt die letzten 200 beendeten Läufe behalten, dazu alle offenen, und zusammengehörende Läufe nur gemeinsam entfernen. Entscheidet der Nutzer.

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
- 2026-12-29 · Gemessen. Die Grenze gilt für alle Workflows und wartet auf die Entscheidung des Nutzers.
