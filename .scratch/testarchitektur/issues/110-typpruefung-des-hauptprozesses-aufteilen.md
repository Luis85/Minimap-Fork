# 110: Die Typprüfung des Hauptprozesses braucht weniger Speicher

**What to build:** `tsconfig.node.json` prüft Quellen und Tests nicht mehr in einem Lauf, damit die Typprüfung unter 3 GB je Lauf bleibt und nicht mit jedem Paket an eine Grenze wächst.

**Type:** task

**Blocked by:** –

**Status:** needs-triage

Der Lauf umfasst 8.550 Dateien und brauchte am 27. Dezember 2026 4,6 GB, 8 Prozent mehr als zwei Schnitte davor. In der CI brach er am Limit von 4 GB ab, und danach lief keine weitere Prüfung. Er hat jetzt 6 GB wie `vue-tsc`; das verschiebt die Grenze nur.

## Abnahmekriterien

- [ ] Quellen und Tests des Hauptprozesses haben je ein eigenes Projekt, verbunden über Projektverweise oder getrennte Läufe; jede Datei wird weiter geprüft.
  - Prüfung: standard · Liste der Dateien vorher und nachher gleich · manual
- [ ] Kein Lauf braucht mehr als 3 GB, gemessen mit `--extendedDiagnostics`; die Dauer von `npm run typecheck` wächst nicht.
  - Prüfung: standard · Messung vorher und nachher im Ticket · manual
- [ ] Die Probe „Entfernen“, `check:fast` und die CI nutzen dieselbe Aufteilung (`projectChecks`).
  - Prüfung: standard · Unit-Tests der Skripte · manual

## Comments

- 2026-12-27: Gemessen: `7190728d5b` 8.432 Dateien, 1,53 Mio. Typen, 4,25 GB; `bc3f27ef00` 8.526 Dateien, 1,65 Mio. Typen, 4,49 GB; gemeinsamer Stand mit allen Paketen 8.550 Dateien, 1,66 Mio. Typen, 4,60 GB. Das Wachstum ist gleichmäßig, kein einzelner Typ fällt auf. Rot in den Läufen des Forks auf `bbd39ddff0`.
