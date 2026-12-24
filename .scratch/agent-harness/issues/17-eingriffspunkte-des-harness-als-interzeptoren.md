# 17: Eingriffspunkte des Harness als Interzeptoren

**What to build:** Der Harness führt an festen Punkten (vor dem Prompt, bei einer Freigabe, nach einem Turn) eine geordnete Kette von Interzeptoren aus, im Prozess von Minimap.

**Type:** task

**Blocked by:** 10, 16

**Status:** needs-info — wartet auf die Regeln aus dem Ticket für den Nutzer

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 26, 33, 42

**Anforderungen:** A8, A12, A17

## Abnahmekriterien

- [ ] Die Kette läuft in fester Rangfolge: Regeln des Harness, dann der Nutzer, zuletzt das Mini-Brain des eigenen Agenten (E42).
  - Prüfung: standard · Unit-Test der Rangfolge · manual
- [ ] Kein Interzeptor schreibt verdeckt um, was das Modell gesagt hat; jeder Eingriff steht im Journal.
  - Prüfung: critical · Test: Ausgabe des Modells vor und nach der Kette gleich; Eintrag im Journal · manual
- [ ] Grenzen werden nur enger, ein Stopp wird nur vorgeschlagen (H2, M4).
  - Prüfung: standard · Test mit einer Regel, die eine Grenze weiten will · manual
- [ ] Terminal-Sessions durchlaufen keinen Interzeptor (A8).
  - Prüfung: critical · Test: Start einer Terminal-Session ruft die Kette nicht · manual

## Comments
