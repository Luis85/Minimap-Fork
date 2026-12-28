---
von: leitung
an: codex-1
art: auftrag
betreff: updates/03: CI-Ergebnis, vier rote Regel- und Unit-Tests
zeit: 2026-12-28T16:52:15.480Z
---

Ergebnis beider Läufe auf 324b6cfbd3 (52335735278, 52335738681):
**Grün:** alle App-Tests und weiteren Stufen unter Linux und Windows, die Pakete für beide, Plattform Windows, PTY, ESLint, Schnellprüfung. Der Update-Kern bringt also nichts an der übrigen App durcheinander.
**Rot, nur Unit- und Regeltests, vier Stellen:**
1. tests/lint/doc-kommentare.test.ts: src/main/updates/index.ts und src/shared/contract/updates.ts haben keinen Kopfkommentar. Bitte schreiben, die Liste SILENT nicht verlängern.
2. tests/lint/zeitgeber.test.ts: Die Datei mit dem 6-Stunden-Takt fehlt im Register TIMERS. Das ist keine Ausnahme, sondern der vorgesehene Eintrag für einen Zeitplan. Trag sie mit Grund ein: Entscheidung 5 der Spezifikation Updates, GitHub meldet neue Releases nicht von selbst.
3. tests/unit/shared/setting-definitions/core.test.ts: zwei neue Schlüssel, core.updateAutomatically und core.updatePrereleases. Der Fall heißt „genau die 22 aus dem Ticket“; bitte nicht die Zahl erhöhen, sondern die zwei neuen als eigenen, benannten Fall mit Geltung app und ohne Rechte prüfen.
4. tests/unit/main/settings/settings.test.ts: Eine settings.json von heute bekommt jetzt die zwei Vorgaben dazu. Bitte die Erwartung so ergänzen, dass die alten Werte unverändert bleiben und genau diese zwei hinzukommen.
Coverage und Komplexität liefen deshalb noch nicht.
Diese Tests wählt check:fast bei Änderungen in src/shared mit aus; auf deinem Rechner genügt es, vor der Lieferung tests/lint und die Tests zu den geänderten Ordnern zu fahren. Bitte zusammen mit der Nacharbeit zum Absturzmelder und der Windows-Messung liefern, dann starte ich die CI einmal für alles.
