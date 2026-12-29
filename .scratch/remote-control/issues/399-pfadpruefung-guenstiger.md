# 399: Die Prüfung gesperrter Pfade kostet weniger, ohne durchlässiger zu werden

**What to build:** Minimap prüft beim Lesen für Handy und Agenten jeden Pfad so streng wie heute, fragt die Platte dafür aber nicht immer wieder nach denselben Ordnern.

**Type:** task

**Status:** needs-triage

Verwandt: 363 (Leistungsmessung), 313, 370 (Dateien mit Zugangsdaten)

## Befund

**Gemessen** in 363 am nachgebauten Bestand: `real-places.ts` ist mit rund 1,3 s von 8,7 s Rechenzeit der größte eigene Posten im Hauptthread. Je Pfad fallen viele Dateiabfragen an.

Die Prüfung schützt den Zugriff vom Handy und von Agenten. Darum ein eigenes Ticket: Bau nach dem Merge von #372, mit unabhängiger Prüfung (Projektleitung, 29.12.2026).

## Abnahmekriterien

- [ ] Die Rechenzeit der Prüfung sinkt im Lauf aus 363 um mindestens die Hälfte; Zahlen vorher und nachher stehen hier.
  - Prüfung: standard · Messung wie in 363
- [ ] Jeder heute abgelehnte Pfad bleibt abgelehnt, auch über Verweise, andere Schreibweisen und Laufwerke.
  - Prüfung: critical · vorhandene Tests unverändert grün, Test mit zufälligen Pfaden gegen die heutige Fassung · unabhängige Prüfung
- [ ] Wird ein Ordner nach der Prüfung gegen einen Verweis getauscht, gilt das Ergebnis von vorher nicht weiter.
  - Prüfung: critical · Test mit Tausch zwischen Prüfen und Lesen · unabhängige Prüfung

## Comments

- 29.12.2026, Umsetzung: auf Wunsch der Projektleitung angelegt.
