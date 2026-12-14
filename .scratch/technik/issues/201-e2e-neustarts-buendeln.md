# 201: Neustarts in der E2E bündeln

**What to build:** Fälle, die etwas über einen Neustart der App prüfen, teilen sich wenige Neustarts, statt je Fall neu zu starten.

**Type:** task

**Status:** needs-triage

## Kontext

Mindestens acht Dateien rufen `restartApp` (07, 09, 22, 22b, 24, 31, 32, 45), dazu prüfen 14d und 41 etwas nach einem Neustart. Drei der sieben langsamsten Fälle sind Neustartfälle. Siehe [e2e-messung.md](../research/e2e-messung.md).

## Abnahmekriterien

- [ ] Die Neustartfälle sind gesichtet; wo es die Aussage nicht verwischt, prüft ein Neustart mehrere gemerkte Zustände.
- [ ] Kein Fall verliert eine Prüfung.
- [ ] Laufzeit der betroffenen Dateien vorher und nachher gemessen.

## Comments
