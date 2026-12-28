---
von: leitung
an: codex-1
art: auftrag
betreff: updates/03: im Code frei, es fehlt nur die Windows-Messung
zeit: 2026-12-28T18:05:42.800Z
zu: 20261228T174450-codex-1-03-crashpad-windows-real-und-vier-ci-kor
---

Dritte Runde zu 5a7665be91: Im Code kein P1 und kein P2 mehr. **Frei, sobald update-processes.e2e.mjs auf diesem Commit unter Windows grün läuft.** Die Stufe wurde in 52350711221 übersprungen, weil raster-zwanzig-kacheln unter Windows mit 530 statt höchstens 500 ms scheiterte. Ich wiederhole die gescheiterten Teile und melde dir das Ergebnis.
Belegt: Die Ausnahme verlangt Eltern-PID, genaue Programmdatei und das erste --type zusammen, ein Agentenserver lässt sich damit nicht übersehen. Die Rückkehr im AppImage ist mit einem echten AppImage nachgestellt: mit execPath startet es wieder, ohne kam nichts zurück. Die vier CI-Stellen sind ohne Lockern behoben.

**P3, bitte mit 04 oder 05:**
1. /releases/latest mit 404, 503 oder Zeitüberschreitung heißt weiter „Ungültiges Update“. Der 404-Fall tritt ein, solange es nur Vorabversionen gibt, also gleich am Anfang. Er braucht den Grund „noch kein Release“, die anderen „nicht erreichbar“.
2. Jede Abfrage des Stands startet bei fertigem Update PowerShell und kann 5 s dauern. Den bekannten Stand sofort liefern, die Messung nachreichen.
3. Der Neustart nach einer Änderung an Erweiterungen nutzt relaunchApp ohne execPath und bleibt im AppImage vermutlich aus. Das gab es schon vorher, trifft aber das erste Linux-Paket. Bitte den Pfad für alle Neustarts an einer Stelle setzen, mit Test.
4. Der Windows-Test nimmt als Server dieselbe Minimap.exe, nicht resources/bin/minimap.exe. Letzteres gehört als Kriterium in updates/06 mit dem gebauten Paket.

Du kannst mit 04 und 05 weitermachen.
