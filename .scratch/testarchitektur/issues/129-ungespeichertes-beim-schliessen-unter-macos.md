# 129: „Ungespeichertes beim Schließen“ war unter macOS einmal rot

**What to build:** Sicher ist, dass die Rückfrage zu ungespeichertem Text auch auf einem Mac mit Apple Silicon immer kommt.

**Type:** bug

**Status:** needs-triage

## Befund

- `jobs/12-nichts-verlieren/ungespeichertes-beim-schliessen.e2e.mjs:26`, macOS 3/3, Job 164788587033 auf `55f0ecc430`: rot nach 32,8 s. Der Schritt ist unbekannt, weil der Lauf an der Zeitgrenze endete (127).
- Gegenprobe Lauf 53219570406 auf Intel-Macs: je 20 von 20 grün mit und ohne das Hauptprojekt #472, die Rückfrage kam jedes Mal, die Datei blieb unverändert.
- Nachtlauf 53228305525 auf `cf634144f8`: beide Fälle grün, im vollen Teil an derselben Stelle wie im roten Lauf.
- Auf Apple Silicon fand GitHub für die Gegenprobe keinen Rechner.

## Abnahmekriterien

- [ ] Der Fall lief auf Apple Silicon 20-mal allein und in drei vollen Läufen; das Ergebnis steht hier.
  - Prüfung: critical · CI-Lauf
- [ ] War er dabei rot, ist der Schritt benannt. Fehlt die Rückfrage oder geht Text verloren, ist es behoben, mit einem Test, der es zeigt.
  - Prüfung: critical · Test vor der Behebung rot

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Vor den ersten Mac-Nutzertests klären.
