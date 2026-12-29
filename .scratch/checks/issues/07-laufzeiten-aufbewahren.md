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

- [ ] Eine Messung mit 100, 1.000 und 5.000 Läufen nennt Größe und Dauer eines Prüfpunkts.
  - Prüfung: review · Messprotokoll · manual
- [ ] Dauer und Wartezeit sind getrennt; ein Halt zählt nicht als Laufzeit.
  - Prüfung: standard · Unit-Test · manual
- [ ] Gruppe und enthaltene Checks haben je eigene Werte.
  - Prüfung: standard · Unit-Test · manual
- [ ] Die Werte überstehen das Entfernen alter Läufe, liegen nur auf diesem Rechner und enthalten weder Ausgaben noch Namen von Personen.
  - Prüfung: review · Unit-Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
